"""CLI example for querying Aena departures, arrivals, and airports."""

from __future__ import annotations

import argparse
import json
from dataclasses import asdict

from api_client import AenaFlightsClient
from models import Flight


def _format_flight_line(flight: Flight) -> str:
    """Format a Flight into a concise single-line summary."""
    arrow = "->" if flight.is_departure else "<-"
    remote = f"{flight.remote_airport_iata or '???'} ({flight.remote_city or 'N/A'})"
    est = flight.estimated_time or "-"
    gate_or_belt = (
        f"Puerta {flight.gate_primary or '-'}"
        if flight.is_departure
        else f"Cinta {flight.baggage_belt_primary or '-'}"
    )
    return (
        f"{flight.scheduled_date or '-'} {flight.scheduled_time or '-'} (est {est}) | "
        f"{flight.full_flight_code:<8} | {flight.airport_iata} {arrow} {remote:<34} | "
        f"T:{flight.terminal or '-'} {gate_or_belt:<10} | "
        f"{flight.status_label or flight.status_code or '-'} | {flight.airline_name or '-'}"
    )


def _print_flights(title: str, flights: list[Flight]) -> None:
    print(f"\n=== {title} ({len(flights)} vuelos) ===")
    for flight in flights:
        print(_format_flight_line(flight))


def main() -> None:
    parser = argparse.ArgumentParser(description="Consultar vuelos de Aena Infovuelos")
    parser.add_argument("--airport", default="MAD", help="Código IATA del aeropuerto (ej. MAD, BCN, BIO)")
    parser.add_argument(
        "--type",
        choices=("salidas", "llegadas", "ambos"),
        default="ambos",
        help="Tipo de vuelos a consultar",
    )
    parser.add_argument("--limit", type=int, default=10, help="Número máximo de vuelos por sección")
    parser.add_argument("--all-days", action="store_true", help="Incluir hasta 14 días en lugar de solo 2-3 días")
    parser.add_argument("--list-airports", action="store_true", help="Listar todos los aeropuertos de la red Aena")
    parser.add_argument("--json", action="store_true", help="Imprimir salida en formato JSON")
    args = parser.parse_args()

    two_days_only = not args.all_days

    with AenaFlightsClient() as client:
        if args.list_airports:
            airports = client.get_airports()
            if args.json:
                print(json.dumps([asdict(a) for a in airports], ensure_ascii=False, indent=2))
            else:
                print(f"Aeropuertos Aena ({len(airports)}):")
                for airport in airports:
                    print(f"  {airport.iata:<4} | {airport.icao or '-':<4} | {airport.name} ({airport.city})")
            return

        payload: dict[str, list[dict]] = {}
        if args.type in ("salidas", "ambos"):
            departures = client.get_departures(
                args.airport,
                two_days_only=two_days_only,
                limit=args.limit,
            )
            if args.json:
                payload["salidas"] = [asdict(f) for f in departures]
            else:
                _print_flights(f"Salidas {args.airport.upper()}", departures)

        if args.type in ("llegadas", "ambos"):
            arrivals = client.get_arrivals(
                args.airport,
                two_days_only=two_days_only,
                limit=args.limit,
            )
            if args.json:
                payload["llegadas"] = [asdict(f) for f in arrivals]
            else:
                _print_flights(f"Llegadas {args.airport.upper()}", arrivals)

        if args.json:
            print(json.dumps(payload, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
