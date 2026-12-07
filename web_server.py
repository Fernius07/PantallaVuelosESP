"""Starlette web server for the real-time Aena FIDS departures & arrivals board."""

from __future__ import annotations

import argparse
from collections import OrderedDict
from datetime import datetime, timedelta, timezone, tzinfo
from pathlib import Path
import re
import threading
import time
from typing import Any
import unicodedata
from urllib.parse import parse_qs, urlparse
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError

import requests
from starlette.applications import Starlette
from starlette.responses import FileResponse, JSONResponse, Response
from starlette.routing import Mount, Route
from starlette.staticfiles import StaticFiles
import uvicorn

from api_client import (
    AenaAPIError,
    AenaFlightsClient,
    AenaValidationError,
    BASE_URL,
    DEFAULT_USER_AGENT,
    normalize_airport_code,
    normalize_direction,
)
from models import Airport, Flight, FlightTypeCode

PROJECT_DIR = Path(__file__).resolve().parent
PUBLIC_DIR = PROJECT_DIR / "public"
STATIC_DIR = PUBLIC_DIR / "static"

AIRPORTS_CACHE_TTL_SECONDS = 3600.0
FLIGHTS_CACHE_TTL_SECONDS = 10.0
LOGO_CACHE_MAX_ITEMS = 256
MAX_UPCOMING_FLIGHTS = 120
PAST_WINDOW_MINUTES = 30
FINISHED_GRACE_MINUTES = 10


def _resolve_madrid_tz() -> tzinfo:
    """Resolve Europe/Madrid timezone, falling back to local OS tz if tzdata is absent."""
    try:
        return ZoneInfo("Europe/Madrid")
    except ZoneInfoNotFoundError:
        return datetime.now().astimezone().tzinfo or timezone(timedelta(hours=1))


MADRID_TZ: tzinfo = _resolve_madrid_tz()

_BLOB_ID_RE = re.compile(r"^[0-9]{1,20}$")
_HHMM_RE = re.compile(r"^([01]\d|2[0-3]):([0-5]\d)$")
_RANGE_NUMS_RE = re.compile(r"\d+")


def _parse_flight_datetime(date_str: str | None, time_str: str | None) -> datetime | None:
    """Parse Aena DD/MM/YYYY + HH:MM[:SS] strings into a timezone-aware Madrid datetime."""
    if not date_str or not time_str:
        return None
    for fmt in ("%d/%m/%Y %H:%M:%S", "%d/%m/%Y %H:%M"):
        try:
            naive = datetime.strptime(f"{date_str.strip()} {time_str.strip()}", fmt)
            return naive.replace(tzinfo=MADRID_TZ)
        except ValueError:
            continue
    return None


def _short_time(time_str: str | None) -> str | None:
    """Format 'HH:MM:SS' as 'HH:MM'."""
    if not time_str:
        return None
    parts = time_str.strip().split(":")
    if len(parts) >= 2:
        return f"{parts[0].zfill(2)}:{parts[1].zfill(2)}"
    return time_str.strip()


def _extract_logo_blob_id(flight: Flight) -> str | None:
    """Extract numeric MungoBlobs ID from Aena's airline logo URL if present."""
    for key in (
        "urlLogoCompaniaDesktopMin1600",
        "urlLogoCompaniaDesktopMax1600",
        "urlLogoCompaniaTablet",
        "urlLogoCompaniaMobile",
    ):
        raw_url = flight.raw.get(key)
        if not raw_url or str(raw_url).strip().lower() == "null":
            continue
        query = parse_qs(urlparse(str(raw_url)).query)
        blob_vals = query.get("blobwhere")
        if blob_vals and _BLOB_ID_RE.match(blob_vals[0]):
            return blob_vals[0]
    return None


def _format_flight_code(flight: Flight) -> str:
    """Format display flight code like 'IBE 5432' or 'VLG 2116'."""
    prefix = (flight.airline_icao or flight.airline_iata or "").strip().upper()
    num = flight.flight_number.strip().upper()
    return f"{prefix} {num}".strip() if prefix else num


def _format_checkin_desks(flight: Flight) -> str | None:
    """Format check-in desk range (e.g. '812 a 819' or '01')."""
    start = flight.checkin_desk_from
    end = flight.checkin_desk_to
    if start and end and start != end:
        return f"{start} a {end}"
    return start or end


def _compute_is_delayed(flight: Flight) -> bool:
    """Return True if estimated time is strictly later than scheduled time or status is RET."""
    if flight.status_code == "RET":
        return True
    sched_dt = _parse_flight_datetime(flight.scheduled_date, flight.scheduled_time)
    est_dt = _parse_flight_datetime(flight.estimated_date or flight.scheduled_date, flight.estimated_time)
    if sched_dt and est_dt:
        return est_dt > sched_dt
    return False


def serialize_flight(flight: Flight, *, codeshares: tuple[str, ...] = ()) -> dict[str, Any]:
    """Convert a Flight domain object into a FIDS JSON dictionary."""
    blob_id = _extract_logo_blob_id(flight)
    sched_short = _short_time(flight.scheduled_time)
    est_short = _short_time(flight.estimated_time)
    return {
        "flight_code": _format_flight_code(flight),
        "flight_number": flight.flight_number,
        "airline_name": flight.airline_name,
        "airline_iata": flight.airline_iata,
        "airline_icao": flight.airline_icao,
        "logo_url": f"/api/logo?id={blob_id}" if blob_id else None,
        "airport_iata": flight.airport_iata,
        "remote_iata": flight.remote_airport_iata,
        "remote_city": flight.remote_city,
        "flight_type": flight.flight_type,
        "scheduled_date": flight.scheduled_date,
        "scheduled_time": sched_short,
        "estimated_date": flight.estimated_date,
        "estimated_time": est_short,
        "is_delayed": _compute_is_delayed(flight),
        "terminal": flight.terminal,
        "gate": flight.gate_primary,
        "gate_secondary": flight.gate_secondary,
        "checkin_desks": _format_checkin_desks(flight),
        "baggage_belt": flight.baggage_belt_primary,
        "baggage_belt_secondary": flight.baggage_belt_secondary,
        "baggage_hall": flight.baggage_hall_primary,
        "status_code": flight.status_code,
        "status_label": flight.status_label,
        "codeshares": list(codeshares),
    }


_DAY_ALIASES: dict[str, str] = {
    "today": "today",
    "hoy": "today",
    "1": "today",
    "today_tomorrow": "today_tomorrow",
    "hoy_manana": "today_tomorrow",
    "2": "today_tomorrow",
}


def normalize_days_filter(days: str) -> str:
    """Validate and normalize the day-range filter ('today' or 'today_tomorrow')."""
    if not isinstance(days, str):
        raise AenaValidationError("days must be a string.")
    normalized = _DAY_ALIASES.get(days.strip().lower())
    if normalized is None:
        raise AenaValidationError("Invalid days parameter. Use 'today' or 'today_tomorrow'.")
    return normalized


def normalize_hhmm(value: str | None) -> str | None:
    """Validate an optional HH:MM time string (00:00-23:59)."""
    if value is None:
        return None
    text = value.strip()
    if not text:
        return None
    if not _HHMM_RE.match(text):
        raise AenaValidationError(f"Invalid time '{value}'. Expected HH:MM (00:00-23:59).")
    return text


def _fold_text(value: str | None) -> str:
    """Lowercase and strip accents/diacritics for accent-insensitive matching."""
    if not value:
        return ""
    decomposed = unicodedata.normalize("NFKD", value)
    return "".join(ch for ch in decomposed if not unicodedata.combining(ch)).lower().strip()


def _split_tokens(raw: str | None) -> tuple[str, ...]:
    """Split a comma-separated filter string into trimmed non-empty tokens."""
    if not raw:
        return ()
    return tuple(part.strip() for part in raw.split(",") if part.strip())


def _matches_gate(item: dict[str, Any], gate_tokens: tuple[str, ...]) -> bool:
    if not gate_tokens:
        return True
    item_gates: set[str] = set()
    for field in (item.get("gate"), item.get("gate_secondary")):
        if field:
            item_gates.update(part.strip().upper() for part in str(field).split(",") if part.strip())
    return any(tok.upper() in item_gates for tok in gate_tokens)


def _matches_belt(item: dict[str, Any], belt_tokens: tuple[str, ...]) -> bool:
    if not belt_tokens:
        return True
    item_belts: set[str] = set()
    for field in (item.get("baggage_belt"), item.get("baggage_belt_secondary")):
        if field:
            item_belts.update(part.strip().upper() for part in str(field).split(",") if part.strip())
    return any(tok.upper() in item_belts for tok in belt_tokens)


def _matches_hall(item: dict[str, Any], hall_tokens: tuple[str, ...]) -> bool:
    if not hall_tokens:
        return True
    hall = (item.get("baggage_hall") or "").strip().upper()
    if not hall:
        return False
    return any(tok.upper() == hall for tok in hall_tokens)


def _extract_numeric_bounds(text: str) -> tuple[int, int] | None:
    nums = [int(n) for n in _RANGE_NUMS_RE.findall(text)]
    if not nums:
        return None
    return (min(nums), max(nums))


def _matches_checkin(item: dict[str, Any], checkin_tokens: tuple[str, ...]) -> bool:
    if not checkin_tokens:
        return True
    desks_raw = item.get("checkin_desks")
    if not desks_raw:
        return False
    desks_folded = _fold_text(str(desks_raw))
    desk_bounds = _extract_numeric_bounds(str(desks_raw))
    for tok in checkin_tokens:
        cleaned = tok.replace("-", "").replace("a", "").replace(" ", "")
        tok_bounds = _extract_numeric_bounds(tok) if cleaned.isdigit() else None
        if desk_bounds and tok_bounds:
            # Overlap check handles single numbers (815 inside 812..819) and ranges (810-813)
            if tok_bounds[0] <= desk_bounds[1] and tok_bounds[1] >= desk_bounds[0]:
                return True
        if _fold_text(tok) in desks_folded:
            return True
    return False


def _matches_terminal(item: dict[str, Any], terminal_tokens: tuple[str, ...]) -> bool:
    if not terminal_tokens:
        return True
    term = (item.get("terminal") or "").strip().upper()
    if not term:
        return False
    for tok in terminal_tokens:
        up = tok.upper()
        if term == up or (up.isdigit() and term == f"T{up}"):
            return True
    return False


def _matches_time_window(item: dict[str, Any], time_from: str | None, time_to: str | None) -> bool:
    if not time_from and not time_to:
        return True
    sched = item.get("scheduled_time")
    if not sched:
        return False
    if time_from and time_to:
        if time_from <= time_to:
            return time_from <= sched <= time_to
        return sched >= time_from or sched <= time_to
    if time_from:
        return sched >= time_from
    return sched <= time_to  # type: ignore[operator]


def _matches_airline(item: dict[str, Any], airline_tokens: tuple[str, ...]) -> bool:
    if not airline_tokens:
        return True
    haystack = " ".join(
        part
        for part in (
            item.get("airline_name"),
            item.get("airline_iata"),
            item.get("airline_icao"),
            item.get("flight_code"),
            " ".join(item.get("codeshares") or ()),
        )
        if part
    )
    folded = _fold_text(haystack)
    return any(_fold_text(tok) in folded for tok in airline_tokens)


def _matches_destination(item: dict[str, Any], dest_tokens: tuple[str, ...]) -> bool:
    if not dest_tokens:
        return True
    folded = _fold_text(f"{item.get('remote_iata') or ''} {item.get('remote_city') or ''}")
    return any(_fold_text(tok) in folded for tok in dest_tokens)


def _matches_fids_filters(
    item: dict[str, Any],
    *,
    gate: str | None,
    belt: str | None,
    hall: str | None,
    checkin: str | None,
    terminal: str | None,
    time_from: str | None,
    time_to: str | None,
    airline: str | None,
    destination: str | None,
) -> bool:
    """Return True if a serialized FIDS flight matches all active optional filters."""
    return (
        _matches_gate(item, _split_tokens(gate))
        and _matches_belt(item, _split_tokens(belt))
        and _matches_hall(item, _split_tokens(hall))
        and _matches_checkin(item, _split_tokens(checkin))
        and _matches_terminal(item, _split_tokens(terminal))
        and _matches_time_window(item, time_from, time_to)
        and _matches_airline(item, _split_tokens(airline))
        and _matches_destination(item, _split_tokens(destination))
    )


def prepare_fids_flights(
    flights: list[Flight],
    *,
    now: datetime | None = None,
    group_codeshares: bool = False,
    days: str = "today_tomorrow",
    gate: str | None = None,
    belt: str | None = None,
    hall: str | None = None,
    checkin: str | None = None,
    terminal: str | None = None,
    time_from: str | None = None,
    time_to: str | None = None,
    airline: str | None = None,
    destination: str | None = None,
    limit: int = MAX_UPCOMING_FLIGHTS,
) -> list[dict[str, Any]]:
    """Filter to relevant upcoming/recent flights, sort chronologically, and optionally group codeshares."""
    ref_now = now or datetime.now(MADRID_TZ)
    normalized_days = normalize_days_filter(days)
    norm_from = normalize_hhmm(time_from)
    norm_to = normalize_hhmm(time_to)
    max_date = ref_now.date() if normalized_days == "today" else ref_now.date() + timedelta(days=1)
    cutoff = ref_now - timedelta(minutes=PAST_WINDOW_MINUTES)
    finished_cutoff = ref_now - timedelta(minutes=FINISHED_GRACE_MINUTES)

    timed: list[tuple[datetime, int, Flight]] = []
    for idx, flight in enumerate(flights):
        if not (flight.airline_iata or flight.airline_icao or flight.airline_name):
            continue
        sched_dt = _parse_flight_datetime(flight.scheduled_date, flight.scheduled_time)
        if sched_dt is None:
            continue
        if sched_dt.date() > max_date:
            continue
        est_dt = _parse_flight_datetime(flight.estimated_date or flight.scheduled_date, flight.estimated_time)
        effective_dt = max(sched_dt, est_dt) if est_dt else sched_dt
        if effective_dt < cutoff:
            continue
        if flight.status_code == "BOR" and effective_dt < finished_cutoff:
            continue
        timed.append((sched_dt, idx, flight))

    timed.sort(key=lambda item: (item[0], item[1]))
    ordered = [flight for _, _, flight in timed]

    if not group_codeshares:
        serialized = [serialize_flight(f) for f in ordered]
    else:
        grouped: OrderedDict[tuple[Any, ...], list[Flight]] = OrderedDict()
        for flight in ordered:
            key = (
                flight.scheduled_date,
                _short_time(flight.scheduled_time),
                flight.remote_airport_iata,
                flight.terminal,
                flight.gate_primary,
                flight.baggage_belt_primary,
            )
            grouped.setdefault(key, []).append(flight)

        serialized = []
        for group in grouped.values():
            primary = group[0]
            primary_code = _format_flight_code(primary)
            seen_codes: set[str] = {primary_code}
            extra_codes: list[str] = []
            for candidate in group[1:]:
                code = _format_flight_code(candidate)
                if code and code not in seen_codes:
                    seen_codes.add(code)
                    extra_codes.append(code)
            serialized.append(serialize_flight(primary, codeshares=tuple(extra_codes)))

    filtered = [
        item
        for item in serialized
        if _matches_fids_filters(
            item,
            gate=gate,
            belt=belt,
            hall=hall,
            checkin=checkin,
            terminal=terminal,
            time_from=norm_from,
            time_to=norm_to,
            airline=airline,
            destination=destination,
        )
    ]
    return filtered[:limit]


def _natural_sort_key(value: str) -> tuple[Any, ...]:
    """Return a natural alphanumeric sort key (e.g. A2 before A12)."""
    parts = re.split(r"(\d+)", value.upper())
    return tuple((0, int(p)) if p.isdigit() else (1, p) for p in parts if p)


def extract_filter_options(serialized_flights: list[dict[str, Any]]) -> dict[str, list[dict[str, str]]]:
    """Build sorted unique selectable filter options from serialized FIDS flights."""
    gates_set: set[str] = set()
    belts_set: set[str] = set()
    halls_set: set[str] = set()
    checkins_set: set[str] = set()
    terminals_set: set[str] = set()
    airlines_map: dict[str, str | None] = {}
    destinations_map: dict[str, str] = {}

    for item in serialized_flights:
        for field in (item.get("gate"), item.get("gate_secondary")):
            if field:
                for part in str(field).split(","):
                    cleaned = part.strip()
                    if cleaned:
                        gates_set.add(cleaned)

        for field in (item.get("baggage_belt"), item.get("baggage_belt_secondary")):
            if field:
                for part in str(field).split(","):
                    cleaned = part.strip()
                    if cleaned:
                        belts_set.add(cleaned)

        hall = item.get("baggage_hall")
        if hall:
            halls_set.add(str(hall).strip())

        desks = item.get("checkin_desks")
        if desks:
            checkins_set.add(str(desks).strip())

        term = item.get("terminal")
        if term:
            terminals_set.add(str(term).strip())

        code = (item.get("airline_icao") or item.get("airline_iata") or "").strip().upper()
        name = (item.get("airline_name") or "").strip()
        if code:
            if code not in airlines_map or (name and not airlines_map[code]):
                airlines_map[code] = name or None
        elif name:
            airlines_map.setdefault(name, name)

        for cs in item.get("codeshares") or ():
            cs_prefix = str(cs).strip().split(" ")[0].upper()
            if cs_prefix and cs_prefix not in airlines_map:
                airlines_map[cs_prefix] = None

        remote_iata = (item.get("remote_iata") or "").strip().upper()
        remote_city = (item.get("remote_city") or "").strip()
        if remote_iata:
            if remote_iata not in destinations_map or remote_city:
                destinations_map[remote_iata] = f"{remote_iata} — {remote_city}" if remote_city else remote_iata
        elif remote_city:
            destinations_map.setdefault(remote_city, remote_city)

    gates = [{"value": g, "label": g} for g in sorted(gates_set, key=_natural_sort_key)]
    belts = [{"value": b, "label": b} for b in sorted(belts_set, key=_natural_sort_key)]
    halls = [{"value": h, "label": h} for h in sorted(halls_set, key=_natural_sort_key)]
    checkins = [{"value": c, "label": c} for c in sorted(checkins_set, key=_natural_sort_key)]
    terminals = [{"value": t, "label": t} for t in sorted(terminals_set, key=_natural_sort_key)]
    airlines = sorted(
        [
            {
                "value": code,
                "label": f"{name} ({code})" if name and name.upper() != code else code,
            }
            for code, name in airlines_map.items()
        ],
        key=lambda x: x["label"].lower(),
    )
    destinations = sorted(
        [{"value": key, "label": label} for key, label in destinations_map.items()],
        key=lambda x: x["label"].lower(),
    )
    return {
        "gates": gates,
        "belts": belts,
        "halls": halls,
        "checkins": checkins,
        "terminals": terminals,
        "airlines": airlines,
        "destinations": destinations,
    }


class AenaDataCache:
    """Thread-safe TTL cache wrapping AenaFlightsClient and airline logo fetches."""

    def __init__(self, client: AenaFlightsClient | None = None) -> None:
        self._client = client or AenaFlightsClient()
        self._lock = threading.Lock()
        self._airports_cache: tuple[float, list[Airport]] | None = None
        self._flights_cache: dict[tuple[str, FlightTypeCode], tuple[float, list[Flight]]] = {}
        self._logo_cache: OrderedDict[str, tuple[bytes, str]] = OrderedDict()

    def get_airports(self) -> list[Airport]:
        """Return cached Aena airport list sorted by city/name."""
        now_mono = time.monotonic()
        with self._lock:
            if self._airports_cache and (now_mono - self._airports_cache[0]) < AIRPORTS_CACHE_TTL_SECONDS:
                return self._airports_cache[1]

        airports = sorted(
            self._client.get_airports(locale="es_ES"),
            key=lambda a: (a.name.lower(), a.iata),
        )
        with self._lock:
            self._airports_cache = (time.monotonic(), airports)
        return airports

    def get_flights(self, airport_code: str, direction: FlightTypeCode) -> list[Flight]:
        """Return cached flights for an airport and direction with short TTL."""
        key = (airport_code, direction)
        now_mono = time.monotonic()
        with self._lock:
            entry = self._flights_cache.get(key)
            if entry and (now_mono - entry[0]) < FLIGHTS_CACHE_TTL_SECONDS:
                return entry[1]

        flights = self._client.get_flights(airport_code, direction, two_days_only=True, locale="es_ES")
        with self._lock:
            self._flights_cache[key] = (time.monotonic(), flights)
        return flights

    def get_logo(self, blob_id: str) -> tuple[bytes, str] | None:
        """Fetch and cache an airline logo binary by numeric MungoBlobs ID."""
        if not _BLOB_ID_RE.match(blob_id):
            raise AenaValidationError("Invalid logo id.")

        with self._lock:
            cached = self._logo_cache.get(blob_id)
            if cached is not None:
                self._logo_cache.move_to_end(blob_id)
                return cached

        url = f"{BASE_URL}/sites/Satellite"
        params = {
            "blobcol": "urldata",
            "blobkey": "id",
            "blobtable": "MungoBlobs",
            "blobwhere": blob_id,
            "ssbinary": "true",
        }
        try:
            resp = requests.get(
                url,
                params=params,
                headers={"User-Agent": DEFAULT_USER_AGENT},
                timeout=15.0,
            )
            if resp.status_code != 200 or not resp.content:
                return None
            content_type = resp.headers.get("content-type", "image/png").split(";")[0].strip()
            item = (resp.content, content_type)
        except requests.RequestException:
            return None

        with self._lock:
            self._logo_cache[blob_id] = item
            if len(self._logo_cache) > LOGO_CACHE_MAX_ITEMS:
                self._logo_cache.popitem(last=False)
        return item


def create_app(cache: AenaDataCache | None = None) -> Starlette:
    """Create the Starlette ASGI application."""
    data_cache = cache or AenaDataCache()

    async def index(_request: Any) -> Response:
        index_file = PUBLIC_DIR / "index.html"
        if not index_file.exists():
            return Response(status_code=404)
        return FileResponse(index_file)

    async def api_airports(_request: Any) -> JSONResponse:
        try:
            airports = data_cache.get_airports()
        except AenaAPIError as exc:
            return JSONResponse({"error": str(exc)}, status_code=502)

        payload = [
            {
                "iata": a.iata,
                "icao": a.icao,
                "name": a.name,
                "city": a.city,
            }
            for a in airports
        ]
        return JSONResponse(
            {"airports": payload},
            headers={"Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400"},
        )

    async def api_flights(request: Any) -> JSONResponse:
        raw_airport = request.query_params.get("airport", "MAD")
        raw_type = request.query_params.get("type", "S")
        raw_days = request.query_params.get("days", "today_tomorrow")
        raw_gate = request.query_params.get("gate")
        raw_belt = request.query_params.get("belt")
        raw_hall = request.query_params.get("hall")
        raw_checkin = request.query_params.get("checkin")
        raw_terminal = request.query_params.get("terminal")
        raw_time_from = request.query_params.get("time_from")
        raw_time_to = request.query_params.get("time_to")
        raw_airline = request.query_params.get("airline")
        raw_destination = request.query_params.get("destination")
        group_raw = request.query_params.get("group_codeshares", "true").strip().lower()
        group_codeshares = group_raw in ("1", "true", "yes", "si")

        try:
            airport_code = normalize_airport_code(raw_airport)
            flight_type = normalize_direction(raw_type)
            normalized_days = normalize_days_filter(raw_days)
            time_from = normalize_hhmm(raw_time_from)
            time_to = normalize_hhmm(raw_time_to)
        except AenaValidationError as exc:
            return JSONResponse({"error": str(exc)}, status_code=400)

        try:
            airports = data_cache.get_airports()
            flights = data_cache.get_flights(airport_code, flight_type)
        except AenaAPIError as exc:
            return JSONResponse({"error": str(exc)}, status_code=502)

        airport_obj = next((a for a in airports if a.iata == airport_code), None)
        airport_info = {
            "iata": airport_code,
            "name": airport_obj.name if airport_obj else airport_code,
            "city": airport_obj.city if airport_obj else airport_code,
        }

        now_madrid = datetime.now(MADRID_TZ)
        formatted = prepare_fids_flights(
            flights,
            now=now_madrid,
            group_codeshares=group_codeshares,
            days=normalized_days,
            gate=raw_gate,
            belt=raw_belt,
            hall=raw_hall,
            checkin=raw_checkin,
            terminal=raw_terminal,
            time_from=time_from,
            time_to=time_to,
            airline=raw_airline,
            destination=raw_destination,
        )
        return JSONResponse(
            {
                "airport": airport_info,
                "type": flight_type,
                "days": normalized_days,
                "updated_at": now_madrid.isoformat(),
                "total": len(formatted),
                "flights": formatted,
            },
            headers={"Cache-Control": "public, s-maxage=10, stale-while-revalidate=20"},
        )

    async def api_logo(request: Any) -> Response:
        blob_id = request.query_params.get("id", "").strip()
        if not _BLOB_ID_RE.match(blob_id):
            return JSONResponse({"error": "Invalid logo id."}, status_code=400)

        result = data_cache.get_logo(blob_id)
        if result is None:
            return Response(status_code=404)

        content, content_type = result
        return Response(
            content=content,
            media_type=content_type,
            headers={"Cache-Control": "public, max-age=86400, s-maxage=86400"},
        )

    async def api_filter_options(request: Any) -> JSONResponse:
        raw_airport = request.query_params.get("airport", "MAD")
        raw_types = request.query_params.get("types", "S")
        raw_days = request.query_params.get("days", "today_tomorrow")

        try:
            airport_code = normalize_airport_code(raw_airport)
            normalized_days = normalize_days_filter(raw_days)
            type_tokens = _split_tokens(raw_types)
            if not type_tokens:
                raise AenaValidationError("types parameter cannot be empty.")
            directions: list[FlightTypeCode] = []
            for tok in type_tokens:
                norm_dir = normalize_direction(tok)
                if norm_dir not in directions:
                    directions.append(norm_dir)
        except AenaValidationError as exc:
            return JSONResponse({"error": str(exc)}, status_code=400)

        now_madrid = datetime.now(MADRID_TZ)
        combined: list[dict[str, Any]] = []
        try:
            for direction in directions:
                raw_flights = data_cache.get_flights(airport_code, direction)
                combined.extend(
                    prepare_fids_flights(
                        raw_flights,
                        now=now_madrid,
                        group_codeshares=True,
                        days=normalized_days,
                        limit=500,
                    )
                )
        except AenaAPIError as exc:
            return JSONResponse({"error": str(exc)}, status_code=502)

        options = extract_filter_options(combined)
        return JSONResponse(
            {
                "airport": airport_code,
                "types": directions,
                "days": normalized_days,
                **options,
            },
            headers={"Cache-Control": "public, s-maxage=15, stale-while-revalidate=30"},
        )

    routes: list[Any] = [
        Route("/", index),
        Route("/api/airports", api_airports),
        Route("/api/filter-options", api_filter_options),
        Route("/api/flights", api_flights),
        Route("/api/logo", api_logo),
    ]
    if STATIC_DIR.exists():
        routes.append(Mount("/static", app=StaticFiles(directory=str(STATIC_DIR)), name="static"))
    return Starlette(routes=routes)


app = create_app()


def main() -> None:
    parser = argparse.ArgumentParser(description="Aena FIDS Web Server")
    parser.add_argument("--host", default="127.0.0.1", help="Bind host (default: 127.0.0.1)")
    parser.add_argument("--port", type=int, default=8765, help="Bind port (default: 8765)")
    args = parser.parse_args()
    uvicorn.run(app, host=args.host, port=args.port, log_level="info")


if __name__ == "__main__":
    main()
