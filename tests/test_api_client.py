"""Unit tests for the Aena Infovuelos Python client."""

from __future__ import annotations

import unittest
from unittest.mock import MagicMock

from api_client import (
    AenaAPIError,
    AenaFlightsClient,
    AenaValidationError,
    normalize_airport_code,
    normalize_direction,
)
from models import Airport, Flight


def _mock_session_with_json(payload: object, *, status_code: int = 200) -> MagicMock:
    response = MagicMock()
    response.status_code = status_code
    response.headers = {"content-type": "application/json"}
    response.json.return_value = payload
    response.raise_for_status.return_value = None
    session = MagicMock()
    session.headers = {}
    session.post.return_value = response
    return session


class TestValidation(unittest.TestCase):
    def test_normalize_airport_code_uppercases_and_strips(self) -> None:
        self.assertEqual(normalize_airport_code(" mad "), "MAD")
        self.assertEqual(normalize_airport_code("rj2"), "RJ2")

    def test_normalize_airport_code_rejects_invalid(self) -> None:
        for bad in ("", "MA", "MADRID", "M@D"):
            with self.assertRaises(AenaValidationError):
                normalize_airport_code(bad)

    def test_normalize_direction_supports_es_en_and_codes(self) -> None:
        self.assertEqual(normalize_direction("S"), "S")
        self.assertEqual(normalize_direction("salidas"), "S")
        self.assertEqual(normalize_direction("departures"), "S")
        self.assertEqual(normalize_direction("L"), "L")
        self.assertEqual(normalize_direction("llegadas"), "L")
        self.assertEqual(normalize_direction("arrivals"), "L")

    def test_normalize_direction_rejects_unknown(self) -> None:
        with self.assertRaises(AenaValidationError):
            normalize_direction("inbound")


class TestModels(unittest.TestCase):
    def test_flight_normalizes_null_strings_and_codeshares(self) -> None:
        raw = {
            "numVuelo": "3358",
            "iataAena": "BIO",
            "fecha": "07/12/2026",
            "horaProgramada": "11:35:00",
            "fechaEstimada": "07/12/2026",
            "horaEstimada": "12:50:00",
            "iataOtro": "AGP",
            "estado": "EMB",
            "tipoVuelo": "S",
            "terminal": "1",
            "tipoAeronave": "A319",
            "puertaPrimera": "C24",
            "puertaSegunda": "null",
            "mostradorDesde": "01",
            "mostradorHasta": "02",
            "ciudadIataOtro": "MALAGA-COSTA DEL SOL",
            "iataCompania": "V7",
            "oaciCompania": "VOE",
            "nombreCompania": "Volotea",
            "iatasCompaniaSecundarios": "IB,BA",
            "oacisCompaniaSecundarios": "null",
        }
        flight = Flight.from_api(raw, locale="es_ES")
        self.assertEqual(flight.full_flight_code, "V73358")
        self.assertTrue(flight.is_departure)
        self.assertFalse(flight.is_arrival)
        self.assertIsNone(flight.gate_secondary)
        self.assertEqual(flight.status_label, "Embarcando")
        self.assertEqual(flight.codeshare_airlines, ("IB", "BA"))

    def test_airport_parses_cartography_boolean(self) -> None:
        airport = Airport.from_api(
            {
                "nombre": "Bilbao",
                "iata": "bio",
                "oaci": "LEBB",
                "ciudad": "Bilbao",
                "carto": "true",
            }
        )
        self.assertEqual(airport.iata, "BIO")
        self.assertTrue(airport.has_cartography)


class TestAenaFlightsClient(unittest.TestCase):
    def test_get_airports_and_search(self) -> None:
        payload = [
            {"nombre": "Adolfo Suárez Madrid-Barajas", "iata": "MAD", "oaci": "LEMD", "ciudad": "Madrid", "carto": "true"},
            {"nombre": "Bilbao", "iata": "BIO", "oaci": "LEBB", "ciudad": "Bilbao", "carto": "true"},
        ]
        session = _mock_session_with_json(payload)
        client = AenaFlightsClient(session=session)

        airports = client.get_airports()
        self.assertEqual(len(airports), 2)
        results = client.search_airports("bilbao")
        self.assertEqual([a.iata for a in results], ["BIO"])

    def test_get_departures_sends_expected_params(self) -> None:
        payload = [
            {"numVuelo": "050", "iataAena": "MAD", "iataOtro": "EWR", "tipoVuelo": "S", "estado": "BOR"}
        ]
        session = _mock_session_with_json(payload)
        client = AenaFlightsClient(session=session)

        flights = client.get_departures("mad", two_days_only=True, limit=5)
        self.assertEqual(len(flights), 1)
        self.assertEqual(flights[0].status_label, "Finalizado")

        _, kwargs = session.post.call_args
        self.assertEqual(
            kwargs["params"],
            {
                "pagename": "AENA_ConsultarVuelos",
                "airport": "MAD",
                "flightType": "S",
                "l": "es_ES",
                "dosDias": "si",
                "limit": 5,
            },
        )

    def test_get_arrivals_with_client_filters_omits_server_limit(self) -> None:
        payload = [
            {
                "numVuelo": "108",
                "iataAena": "MAD",
                "iataOtro": "ATL",
                "tipoVuelo": "L",
                "estado": "FLY",
                "fecha": "07/12/2026",
                "nombreCompania": "Delta",
                "cintaPrimera": "I109",
            },
            {
                "numVuelo": "411",
                "iataAena": "MAD",
                "iataOtro": "BCN",
                "tipoVuelo": "L",
                "estado": "LND",
                "fecha": "07/12/2026",
                "nombreCompania": "Iberia",
                "cintaPrimera": "12",
            },
        ]
        session = _mock_session_with_json(payload)
        client = AenaFlightsClient(session=session)

        flights = client.get_arrivals("MAD", airline_query="iberia", limit=1)
        self.assertEqual(len(flights), 1)
        self.assertEqual(flights[0].flight_number, "411")
        self.assertEqual(flights[0].baggage_belt_primary, "12")
        _, kwargs = session.post.call_args
        self.assertNotIn("limit", kwargs["params"])

    def test_raises_api_error_on_non_list_json(self) -> None:
        session = _mock_session_with_json({"error": "unexpected"})
        client = AenaFlightsClient(session=session)
        with self.assertRaises(AenaAPIError):
            client.get_departures("MAD")


if __name__ == "__main__":
    unittest.main()
