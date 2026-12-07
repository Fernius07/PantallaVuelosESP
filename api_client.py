"""Client for Aena Infovuelos departures, arrivals, and airport catalog."""

from __future__ import annotations

import re
from typing import Any

import requests

from models import Airport, Flight, FlightTypeCode

BASE_URL = "https://www.aena.es"
SATELLITE_ENDPOINT = f"{BASE_URL}/sites/Satellite"
INFOVUELOS_REFERER = f"{BASE_URL}/es/infovuelos.html"
DEFAULT_TIMEOUT_SECONDS = 30.0
DEFAULT_USER_AGENT = (
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
    "AppleWebKit/537.36 (KHTML, like Gecko) "
    "Chrome/131.0.0.0 Safari/537.36"
)

_IATA_PATTERN = re.compile(r"^[A-Z0-9]{3}$")
_DIRECTION_ALIASES: dict[str, FlightTypeCode] = {
    "S": "S",
    "SALIDA": "S",
    "SALIDAS": "S",
    "DEPARTURE": "S",
    "DEPARTURES": "S",
    "L": "L",
    "LLEGADA": "L",
    "LLEGADAS": "L",
    "ARRIVAL": "L",
    "ARRIVALS": "L",
}


class AenaAPIError(RuntimeError):
    """Raised when an Aena HTTP request fails or returns an invalid payload."""


class AenaValidationError(ValueError):
    """Raised when caller arguments fail validation."""


def normalize_airport_code(airport_code: str) -> str:
    """Validate and normalize an airport IATA code (e.g. 'mad' -> 'MAD')."""
    if not isinstance(airport_code, str):
        raise AenaValidationError("airport_code must be a string.")
    code = airport_code.strip().upper()
    if not _IATA_PATTERN.match(code):
        raise AenaValidationError(
            f"Invalid airport IATA code '{airport_code}'. Expected 3 alphanumeric characters (e.g. 'MAD', 'BCN', 'BIO')."
        )
    return code


def normalize_direction(direction: str) -> FlightTypeCode:
    """Normalize direction aliases ('S', 'salidas', 'departures', 'L', 'llegadas', 'arrivals')."""
    if not isinstance(direction, str):
        raise AenaValidationError("direction must be a string.")
    normalized = _DIRECTION_ALIASES.get(direction.strip().upper())
    if normalized is None:
        raise AenaValidationError(
            f"Invalid flight direction '{direction}'. Use 'S'/'salidas'/'departures' or 'L'/'llegadas'/'arrivals'."
        )
    return normalized


def _matches_flight_filters(
    flight: Flight,
    *,
    date: str | None,
    flight_number: str | None,
    airline_query: str | None,
    remote_airport: str | None,
) -> bool:
    """Apply optional client-side filters to a parsed Flight."""
    if date and flight.scheduled_date != date.strip():
        return False
    if flight_number:
        needle = flight_number.strip().upper()
        if needle not in flight.flight_number.upper() and needle not in flight.full_flight_code.upper():
            return False
    if airline_query:
        needle = airline_query.strip().lower()
        haystack = " ".join(
            part for part in (flight.airline_name, flight.airline_iata, flight.airline_icao) if part
        ).lower()
        if needle not in haystack:
            return False
    if remote_airport:
        if (flight.remote_airport_iata or "").upper() != remote_airport.strip().upper():
            return False
    return True


class AenaFlightsClient:
    """Typed Python client for Aena's Infovuelos public JSON endpoints."""

    def __init__(
        self,
        *,
        timeout: float = DEFAULT_TIMEOUT_SECONDS,
        session: requests.Session | None = None,
    ) -> None:
        if timeout <= 0:
            raise AenaValidationError("timeout must be positive.")
        self.timeout = timeout
        self._owns_session = session is None
        self._session = session or requests.Session()
        self._session.headers.update(
            {
                "Accept": "application/json, text/plain, */*",
                "Referer": INFOVUELOS_REFERER,
                "User-Agent": DEFAULT_USER_AGENT,
            }
        )

    def __enter__(self) -> AenaFlightsClient:
        return self

    def __exit__(self, exc_type: Any, exc_val: Any, exc_tb: Any) -> None:
        self.close()

    def close(self) -> None:
        """Close the underlying HTTP session if owned by this client."""
        if self._owns_session:
            self._session.close()

    def _post_satellite_json(self, params: dict[str, Any]) -> list[dict[str, Any]]:
        """Execute a POST request against Aena's Satellite endpoint and parse a JSON list."""
        try:
            response = self._session.post(
                SATELLITE_ENDPOINT,
                params=params,
                timeout=self.timeout,
            )
            response.raise_for_status()
        except requests.RequestException as exc:
            raise AenaAPIError(f"Request to Aena failed: {exc}") from exc

        try:
            data = response.json()
        except ValueError as exc:
            raise AenaAPIError(
                f"Expected JSON response from Aena, received {response.headers.get('content-type', 'unknown')}"
            ) from exc

        if not isinstance(data, list):
            raise AenaAPIError(f"Unexpected Aena payload type: {type(data).__name__} (expected list).")
        return data

    def get_airports(self, *, locale: str = "es_ES") -> list[Airport]:
        """Return all airports managed in the Aena Infovuelos catalog."""
        items = self._post_satellite_json(
            {
                "pagename": "AENA_InfoAeropuertos",
                "l": locale,
            }
        )
        return [Airport.from_api(item) for item in items]

    def search_airports(self, query: str, *, locale: str = "es_ES") -> list[Airport]:
        """Search Aena airports by IATA code, ICAO code, name, or city (case-insensitive)."""
        if not isinstance(query, str) or not query.strip():
            raise AenaValidationError("query must be a non-empty string.")
        needle = query.strip().lower()
        return [
            airport
            for airport in self.get_airports(locale=locale)
            if (
                needle in airport.iata.lower()
                or needle in (airport.icao or "").lower()
                or needle in airport.name.lower()
                or needle in airport.city.lower()
            )
        ]

    def get_flights(
        self,
        airport_code: str,
        direction: str,
        *,
        two_days_only: bool = True,
        limit: int | None = None,
        locale: str = "es_ES",
        date: str | None = None,
        flight_number: str | None = None,
        airline_query: str | None = None,
        remote_airport: str | None = None,
    ) -> list[Flight]:
        """Fetch departures ('S') or arrivals ('L') for any Aena airport IATA code."""
        code = normalize_airport_code(airport_code)
        flight_type = normalize_direction(direction)

        if limit is not None and limit <= 0:
            raise AenaValidationError("limit must be a positive integer.")

        params: dict[str, Any] = {
            "pagename": "AENA_ConsultarVuelos",
            "airport": code,
            "flightType": flight_type,
            "l": locale,
        }
        if two_days_only:
            params["dosDias"] = "si"
        # Only push limit server-side when no client-side filters are active.
        has_client_filters = any((date, flight_number, airline_query, remote_airport))
        if limit is not None and not has_client_filters:
            params["limit"] = limit

        items = self._post_satellite_json(params)
        flights = [Flight.from_api(item, locale=locale) for item in items]

        if has_client_filters:
            flights = [
                f
                for f in flights
                if _matches_flight_filters(
                    f,
                    date=date,
                    flight_number=flight_number,
                    airline_query=airline_query,
                    remote_airport=remote_airport,
                )
            ]
            if limit is not None:
                flights = flights[:limit]

        return flights

    def get_departures(
        self,
        airport_code: str,
        *,
        two_days_only: bool = True,
        limit: int | None = None,
        locale: str = "es_ES",
        date: str | None = None,
        flight_number: str | None = None,
        airline_query: str | None = None,
        remote_airport: str | None = None,
    ) -> list[Flight]:
        """Fetch departing flights ('S') for any Aena airport IATA code."""
        return self.get_flights(
            airport_code,
            "S",
            two_days_only=two_days_only,
            limit=limit,
            locale=locale,
            date=date,
            flight_number=flight_number,
            airline_query=airline_query,
            remote_airport=remote_airport,
        )

    def get_arrivals(
        self,
        airport_code: str,
        *,
        two_days_only: bool = True,
        limit: int | None = None,
        locale: str = "es_ES",
        date: str | None = None,
        flight_number: str | None = None,
        airline_query: str | None = None,
        remote_airport: str | None = None,
    ) -> list[Flight]:
        """Fetch arriving flights ('L') for any Aena airport IATA code."""
        return self.get_flights(
            airport_code,
            "L",
            two_days_only=two_days_only,
            limit=limit,
            locale=locale,
            date=date,
            flight_number=flight_number,
            airline_query=airline_query,
            remote_airport=remote_airport,
        )
