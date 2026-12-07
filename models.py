"""Typed data models and parsing helpers for the Aena Infovuelos API."""

from __future__ import annotations

from dataclasses import dataclass
from typing import Any, Literal, Mapping

FlightTypeCode = Literal["S", "L"]

FLIGHT_STATUS_ES: dict[str, str] = {
    "INI": "Programado",
    "SCH": "Programado",
    "HOR": "En hora",
    "RET": "Retrasado",
    "SCO": "Sin confirmar",
    "CON": "Confirmado",
    "NPT": "Nueva puerta",
    "NPR": "Nueva puerta / Retrasado",
    "NSH": "Nueva sala",
    "NSR": "Nueva sala / Retrasado",
    "BTR": "Próximo embarque",
    "RDY": "Listo",
    "EMB": "Embarcando",
    "ULL": "Última llamada",
    "CER": "Cerrado",
    "FLY": "En vuelo",
    "FNL": "Aproximándose",
    "LND": "En tierra",
    "IBK": "Entrega de equipaje",
    "OPE": "Entrega de equipaje",
    "OPF": "Entrega de equipaje",
    "BOR": "Finalizado",
    "DES": "Desviado",
    "CAN": "Cancelado",
    "INF": "Info nueva",
}

FLIGHT_STATUS_EN: dict[str, str] = {
    "INI": "Scheduled",
    "SCH": "Scheduled",
    "HOR": "On time",
    "RET": "Delayed",
    "SCO": "Unconfirmed",
    "CON": "Confirmed",
    "NPT": "New gate",
    "NPR": "New gate / Delayed",
    "NSH": "New lounge",
    "NSR": "New lounge / Delayed",
    "BTR": "Next boarding",
    "RDY": "Ready",
    "EMB": "Boarding",
    "ULL": "Last call",
    "CER": "Closed",
    "FLY": "In flight",
    "FNL": "Approaching",
    "LND": "On the ground",
    "IBK": "Baggage delivery",
    "OPE": "Baggage delivery",
    "OPF": "Baggage delivery",
    "BOR": "Ended",
    "DES": "Diverted",
    "CAN": "Cancelled",
    "INF": "New info",
}


def clean_optional_str(value: Any) -> str | None:
    """Normalize Aena's literal 'null' and blank strings to None."""
    if value is None:
        return None
    text = str(value).strip()
    if not text or text.lower() == "null":
        return None
    return text


def translate_status(code: str | None, locale: str = "es_ES") -> str | None:
    """Return a human-readable flight status label for an Aena status code."""
    if code is None:
        return None
    mapping = FLIGHT_STATUS_EN if locale.lower().startswith("en") else FLIGHT_STATUS_ES
    return mapping.get(code.upper(), code)


def _parse_codeshares(
    iatas_raw: Any,
    oacis_raw: Any,
) -> tuple[str, ...]:
    """Extract secondary codeshare airline identifiers when present."""
    iatas = clean_optional_str(iatas_raw)
    if iatas:
        return tuple(part.strip() for part in iatas.split(",") if part.strip())
    oacis = clean_optional_str(oacis_raw)
    if oacis:
        return tuple(part.strip() for part in oacis.split(",") if part.strip())
    return ()


def _extract_fallback_iata(payload: Mapping[str, Any]) -> str | None:
    """Return primary IATA airline code from iataCompania or codigosCompania."""
    direct = clean_optional_str(payload.get("iataCompania"))
    if direct:
        return direct.upper()
    raw_codes = clean_optional_str(payload.get("codigosCompania"))
    if raw_codes:
        first_token = next((tok.strip().upper() for tok in raw_codes.split(",") if tok.strip()), None)
        if first_token and len(first_token) == 2:
            return first_token
    return None


@dataclass(frozen=True)
class Airport:
    """Represents an airport in the Aena network."""

    name: str
    iata: str
    icao: str | None
    city: str
    has_cartography: bool

    @classmethod
    def from_api(cls, payload: Mapping[str, Any]) -> Airport:
        """Create an immutable Airport instance from Aena JSON payload."""
        return cls(
            name=clean_optional_str(payload.get("nombre")) or "",
            iata=(clean_optional_str(payload.get("iata")) or "").upper(),
            icao=clean_optional_str(payload.get("oaci")),
            city=clean_optional_str(payload.get("ciudad")) or "",
            has_cartography=str(payload.get("carto", "")).strip().lower() == "true",
        )


@dataclass(frozen=True)
class Flight:
    """Represents a departure or arrival flight from Aena Infovuelos."""

    flight_number: str
    airport_iata: str
    remote_airport_iata: str | None
    remote_city: str | None
    flight_type: FlightTypeCode
    scheduled_date: str | None
    scheduled_time: str | None
    estimated_date: str | None
    estimated_time: str | None
    status_code: str | None
    status_label: str | None
    airline_name: str | None
    airline_iata: str | None
    airline_icao: str | None
    aircraft_type: str | None
    terminal: str | None
    gate_primary: str | None
    gate_secondary: str | None
    checkin_desk_from: str | None
    checkin_desk_to: str | None
    baggage_belt_primary: str | None
    baggage_belt_secondary: str | None
    baggage_hall_primary: str | None
    baggage_hall_secondary: str | None
    codeshare_airlines: tuple[str, ...]
    raw: Mapping[str, Any]

    @property
    def full_flight_code(self) -> str:
        """Return IATA airline code + flight number (e.g. 'IB0411')."""
        prefix = self.airline_iata or self.airline_icao or ""
        return f"{prefix}{self.flight_number}".strip()

    @property
    def is_departure(self) -> bool:
        """Return True if this flight is a departure ('S')."""
        return self.flight_type == "S"

    @property
    def is_arrival(self) -> bool:
        """Return True if this flight is an arrival ('L')."""
        return self.flight_type == "L"

    @classmethod
    def from_api(
        cls,
        payload: Mapping[str, Any],
        *,
        locale: str = "es_ES",
    ) -> Flight:
        """Parse an immutable Flight instance from an Aena_ConsultarVuelos item."""
        raw_type = (clean_optional_str(payload.get("tipoVuelo")) or "S").upper()
        flight_type: FlightTypeCode = "L" if raw_type == "L" else "S"
        status_code = clean_optional_str(payload.get("estado"))
        if status_code is not None:
            status_code = status_code.upper()

        return cls(
            flight_number=clean_optional_str(payload.get("numVuelo")) or "",
            airport_iata=(clean_optional_str(payload.get("iataAena")) or "").upper(),
            remote_airport_iata=clean_optional_str(payload.get("iataOtro")),
            remote_city=clean_optional_str(payload.get("ciudadIataOtro")),
            flight_type=flight_type,
            scheduled_date=clean_optional_str(payload.get("fecha")),
            scheduled_time=clean_optional_str(payload.get("horaProgramada")),
            estimated_date=clean_optional_str(payload.get("fechaEstimada")),
            estimated_time=clean_optional_str(payload.get("horaEstimada")),
            status_code=status_code,
            status_label=translate_status(status_code, locale=locale),
            airline_name=clean_optional_str(payload.get("nombreCompania")),
            airline_iata=_extract_fallback_iata(payload),
            airline_icao=clean_optional_str(payload.get("oaciCompania"))
            or clean_optional_str(payload.get("compania")),
            aircraft_type=clean_optional_str(payload.get("tipoAeronave")),
            terminal=clean_optional_str(payload.get("terminal")),
            gate_primary=clean_optional_str(payload.get("puertaPrimera")),
            gate_secondary=clean_optional_str(payload.get("puertaSegunda")),
            checkin_desk_from=clean_optional_str(payload.get("mostradorDesde")),
            checkin_desk_to=clean_optional_str(payload.get("mostradorHasta")),
            baggage_belt_primary=clean_optional_str(payload.get("cintaPrimera")),
            baggage_belt_secondary=clean_optional_str(payload.get("cintaSegunda")),
            baggage_hall_primary=clean_optional_str(payload.get("salaPrimera")),
            baggage_hall_secondary=clean_optional_str(payload.get("salaSegunda")),
            codeshare_airlines=_parse_codeshares(
                payload.get("iatasCompaniaSecundarios"),
                payload.get("oacisCompaniaSecundarios"),
            ),
            raw=dict(payload),
        )
