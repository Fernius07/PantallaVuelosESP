"""Unit tests for the Starlette FIDS web server."""

from __future__ import annotations

from datetime import datetime
import unittest

from starlette.testclient import TestClient

from models import Airport, Flight
from web_server import MADRID_TZ, create_app, prepare_fids_flights


class _FakeCache:
    def get_airports(self) -> list[Airport]:
        return [
            Airport(name="Adolfo Suárez Madrid-Barajas", iata="MAD", icao="LEMD", city="Madrid", has_cartography=True),
            Airport(name="Bilbao", iata="BIO", icao="LEBB", city="Bilbao", has_cartography=True),
        ]

    def get_flights(self, airport_code: str, direction: str) -> list[Flight]:
        now_str = datetime.now(MADRID_TZ).strftime("%d/%m/%Y")
        return [
            Flight.from_api(
                {
                    "numVuelo": "5432",
                    "iataAena": airport_code,
                    "fecha": now_str,
                    "horaProgramada": "23:50:00",
                    "fechaEstimada": now_str,
                    "horaEstimada": "23:50:00",
                    "iataOtro": "BCN",
                    "ciudadIataOtro": "BARCELONA",
                    "estado": "EMB",
                    "tipoVuelo": direction,
                    "terminal": "T4",
                    "puertaPrimera": "D44",
                    "cintaPrimera": "10",
                    "iataCompania": "IB",
                    "oaciCompania": "IBE",
                    "nombreCompania": "Iberia",
                    "urlLogoCompaniaDesktopMin1600": "/sites/Satellite?blobcol=urldata&blobkey=id&blobtable=MungoBlobs&blobwhere=123456&ssbinary=true",
                }
            ),
            Flight.from_api(
                {
                    "numVuelo": "2116",
                    "iataAena": airport_code,
                    "fecha": now_str,
                    "horaProgramada": "23:50:00",
                    "fechaEstimada": now_str,
                    "horaEstimada": "23:55:00",
                    "iataOtro": "BCN",
                    "ciudadIataOtro": "BARCELONA",
                    "estado": "SCH",
                    "tipoVuelo": direction,
                    "terminal": "T4",
                    "puertaPrimera": "D44",
                    "cintaPrimera": "10",
                    "iataCompania": "VY",
                    "oaciCompania": "VLG",
                    "nombreCompania": "Vueling",
                }
            ),
        ]

    def get_logo(self, blob_id: str) -> tuple[bytes, str] | None:
        if blob_id == "123456":
            return (b"\x89PNG\r\n\x1a\n", "image/png")
        return None


class TestWebServer(unittest.TestCase):
    def setUp(self) -> None:
        self.client = TestClient(create_app(_FakeCache()))

    def test_index_serves_html(self) -> None:
        resp = self.client.get("/")
        self.assertEqual(resp.status_code, 200)
        self.assertIn("Aena Infovuelos", resp.text)

    def test_api_airports_returns_list(self) -> None:
        resp = self.client.get("/api/airports")
        self.assertEqual(resp.status_code, 200)
        self.assertIn("s-maxage=3600", resp.headers.get("cache-control", ""))
        data = resp.json()
        self.assertEqual([a["iata"] for a in data["airports"]], ["MAD", "BIO"])

    def test_vercel_entrypoint_exports_app(self) -> None:
        from api.index import app as vercel_app

        self.assertIsNotNone(vercel_app)

    def test_api_flights_validates_inputs(self) -> None:
        resp = self.client.get("/api/flights?airport=INVALID&type=S")
        self.assertEqual(resp.status_code, 400)

        resp2 = self.client.get("/api/flights?airport=MAD&type=X")
        self.assertEqual(resp2.status_code, 400)

        resp3 = self.client.get("/api/flights?airport=MAD&type=S&days=next_week")
        self.assertEqual(resp3.status_code, 400)

    def test_prepare_fids_flights_filters_by_days(self) -> None:
        ref = datetime(2026, 12, 7, 13, 0, tzinfo=MADRID_TZ)
        today_flight = Flight.from_api(
            {
                "numVuelo": "101",
                "iataAena": "MAD",
                "iataCompania": "IB",
                "fecha": "07/12/2026",
                "horaProgramada": "16:00:00",
                "tipoVuelo": "S",
            }
        )
        tomorrow_flight = Flight.from_api(
            {
                "numVuelo": "102",
                "iataAena": "MAD",
                "iataCompania": "IB",
                "fecha": "08/12/2026",
                "horaProgramada": "09:00:00",
                "tipoVuelo": "S",
            }
        )
        day_after_flight = Flight.from_api(
            {
                "numVuelo": "103",
                "iataAena": "MAD",
                "iataCompania": "IB",
                "fecha": "09/12/2026",
                "horaProgramada": "09:00:00",
                "tipoVuelo": "S",
            }
        )
        only_today = prepare_fids_flights(
            [today_flight, tomorrow_flight, day_after_flight],
            now=ref,
            days="today",
        )
        self.assertEqual([f["flight_number"] for f in only_today], ["101"])

        today_and_tomorrow = prepare_fids_flights(
            [today_flight, tomorrow_flight, day_after_flight],
            now=ref,
            days="today_tomorrow",
        )
        self.assertEqual([f["flight_number"] for f in today_and_tomorrow], ["101", "102"])

    def test_api_flights_formats_and_groups_codeshares(self) -> None:
        resp = self.client.get("/api/flights?airport=MAD&type=S&group_codeshares=true")
        self.assertEqual(resp.status_code, 200)
        data = resp.json()
        self.assertEqual(data["airport"]["iata"], "MAD")
        self.assertEqual(data["total"], 1)
        flight = data["flights"][0]
        self.assertEqual(flight["flight_code"], "IBE 5432")
        self.assertEqual(flight["logo_url"], "/api/logo?id=123456")
        self.assertEqual(flight["codeshares"], ["VLG 2116"])

    def test_api_logo_rejects_non_numeric_ids(self) -> None:
        for bad in ("abc", "../etc/passwd", "123;drop", ""):
            resp = self.client.get(f"/api/logo?id={bad}")
            self.assertEqual(resp.status_code, 400)

    def test_api_logo_returns_image_for_valid_id(self) -> None:
        resp = self.client.get("/api/logo?id=123456")
        self.assertEqual(resp.status_code, 200)
        self.assertEqual(resp.headers["content-type"], "image/png")

    def test_prepare_fids_flights_filters_old_flights(self) -> None:
        ref = datetime(2026, 12, 7, 13, 0, tzinfo=MADRID_TZ)
        old_flight = Flight.from_api(
            {
                "numVuelo": "100",
                "iataAena": "MAD",
                "iataCompania": "IB",
                "fecha": "07/12/2026",
                "horaProgramada": "09:00:00",
                "fechaEstimada": "07/12/2026",
                "horaEstimada": "09:00:00",
                "tipoVuelo": "S",
            }
        )
        upcoming = Flight.from_api(
            {
                "numVuelo": "200",
                "iataAena": "MAD",
                "iataCompania": "IB",
                "fecha": "07/12/2026",
                "horaProgramada": "13:30:00",
                "fechaEstimada": "07/12/2026",
                "horaEstimada": "13:45:00",
                "tipoVuelo": "S",
            }
        )
        items = prepare_fids_flights([old_flight, upcoming], now=ref)
        self.assertEqual(len(items), 1)
        self.assertEqual(items[0]["flight_number"], "200")
        self.assertTrue(items[0]["is_delayed"])

    def test_prepare_fids_flights_preserves_operating_flight_before_codeshares(self) -> None:
        ref = datetime(2026, 12, 7, 13, 0, tzinfo=MADRID_TZ)
        # Operating flight IBE 0434 appears first in Aena's list, followed by alphabetically earlier AAL 8767 and fallback ASL 7481
        operating = Flight.from_api(
            {
                "numVuelo": "0434",
                "iataAena": "BIO",
                "fecha": "07/12/2026",
                "horaProgramada": "13:35:00",
                "fechaEstimada": "07/12/2026",
                "horaEstimada": "13:35:00",
                "iataOtro": "MAD",
                "puertaPrimera": "B14",
                "tipoVuelo": "S",
                "iataCompania": "IB",
                "oaciCompania": "IBE",
                "nombreCompania": "Iberia",
            }
        )
        marketing_aal = Flight.from_api(
            {
                "numVuelo": "8767",
                "iataAena": "BIO",
                "fecha": "07/12/2026",
                "horaProgramada": "13:35:00",
                "fechaEstimada": "07/12/2026",
                "horaEstimada": "13:35:00",
                "iataOtro": "MAD",
                "puertaPrimera": "B14",
                "tipoVuelo": "S",
                "iataCompania": "AA",
                "oaciCompania": "AAL",
                "nombreCompania": "American Airlines",
            }
        )
        marketing_asl = Flight.from_api(
            {
                "numVuelo": "7481",
                "iataAena": "BIO",
                "fecha": "07/12/2026",
                "horaProgramada": "13:35:00",
                "fechaEstimada": "07/12/2026",
                "horaEstimada": "13:35:00",
                "iataOtro": "MAD",
                "puertaPrimera": "B14",
                "tipoVuelo": "S",
                "compania": "ASL",
                "codigosCompania": "JU,ASL,JU,ASL,ASL,ASL",
                "iataCompania": "",
                "oaciCompania": "",
                "nombreCompania": "",
            }
        )

        items = prepare_fids_flights([operating, marketing_aal, marketing_asl], now=ref, group_codeshares=True)
        self.assertEqual(len(items), 1)
        self.assertEqual(items[0]["flight_code"], "IBE 0434")
        self.assertEqual(items[0]["codeshares"], ["AAL 8767", "ASL 7481"])
        self.assertNotIn("IBE 0434", items[0]["codeshares"])

    def test_prepare_fids_flights_supports_all_six_filters(self) -> None:
        ref = datetime(2026, 12, 7, 13, 0, tzinfo=MADRID_TZ)
        f1 = Flight.from_api(
            {
                "numVuelo": "0434",
                "iataAena": "BIO",
                "fecha": "07/12/2026",
                "horaProgramada": "14:10:00",
                "iataOtro": "MAD",
                "ciudadIataOtro": "MADRID-BARAJAS",
                "terminal": "1",
                "puertaPrimera": "B14",
                "mostradorDesde": "01",
                "mostradorHasta": "04",
                "tipoVuelo": "S",
                "iataCompania": "IB",
                "oaciCompania": "IBE",
                "nombreCompania": "Iberia",
            }
        )
        f1_code = Flight.from_api(
            {
                "numVuelo": "7086",
                "iataAena": "BIO",
                "fecha": "07/12/2026",
                "horaProgramada": "14:10:00",
                "iataOtro": "MAD",
                "ciudadIataOtro": "MADRID-BARAJAS",
                "terminal": "1",
                "puertaPrimera": "B14",
                "tipoVuelo": "S",
                "iataCompania": "BA",
                "oaciCompania": "BAW",
                "nombreCompania": "British Airways",
            }
        )
        f2 = Flight.from_api(
            {
                "numVuelo": "3358",
                "iataAena": "MAD",
                "fecha": "07/12/2026",
                "horaProgramada": "23:15:00",
                "iataOtro": "AGP",
                "ciudadIataOtro": "MÁLAGA-COSTA DEL SOL",
                "terminal": "T4",
                "puertaPrimera": "J50",
                "mostradorDesde": "812",
                "mostradorHasta": "819",
                "tipoVuelo": "S",
                "iataCompania": "V7",
                "oaciCompania": "VOE",
                "nombreCompania": "Volotea",
            }
        )
        f3 = Flight.from_api(
            {
                "numVuelo": "1001",
                "iataAena": "MAD",
                "fecha": "08/12/2026",
                "horaProgramada": "01:30:00",
                "iataOtro": "LHR",
                "ciudadIataOtro": "LONDRES / HEATHROW",
                "terminal": "T4S",
                "puertaPrimera": "S24",
                "tipoVuelo": "S",
                "iataCompania": "IB",
                "oaciCompania": "IBE",
                "nombreCompania": "Iberia",
            }
        )
        pool = [f1, f1_code, f2, f3]

        # Gate
        self.assertEqual([x["flight_number"] for x in prepare_fids_flights(pool, now=ref, group_codeshares=True, gate="b14")], ["0434"])
        # Check-in range (815 inside 812 a 819)
        self.assertEqual([x["flight_number"] for x in prepare_fids_flights(pool, now=ref, group_codeshares=True, checkin="815")], ["3358"])
        # Terminal ("4" matches "T4" without matching "T4S")
        self.assertEqual([x["flight_number"] for x in prepare_fids_flights(pool, now=ref, group_codeshares=True, terminal="4")], ["3358"])
        self.assertEqual([x["flight_number"] for x in prepare_fids_flights(pool, now=ref, group_codeshares=True, terminal="T4S")], ["1001"])
        # Time window (normal and overnight)
        self.assertEqual([x["flight_number"] for x in prepare_fids_flights(pool, now=ref, group_codeshares=True, time_from="14:00", time_to="16:00")], ["0434"])
        self.assertEqual([x["flight_number"] for x in prepare_fids_flights(pool, now=ref, group_codeshares=True, time_from="22:00", time_to="02:00")], ["3358", "1001"])
        # Airline (matches codeshare BAW on f1)
        self.assertEqual([x["flight_number"] for x in prepare_fids_flights(pool, now=ref, group_codeshares=True, airline="BAW")], ["0434"])
        # Destination (accent-insensitive "Malaga")
        self.assertEqual([x["flight_number"] for x in prepare_fids_flights(pool, now=ref, group_codeshares=True, destination="Malaga")], ["3358"])

    def test_api_flights_rejects_invalid_time_filter(self) -> None:
        resp = self.client.get("/api/flights?airport=MAD&type=S&time_from=25:99")
        self.assertEqual(resp.status_code, 400)

    def test_api_filter_options_extracts_unique_sorted_values(self) -> None:
        resp = self.client.get("/api/filter-options?airport=MAD&types=S,L&days=today_tomorrow")
        self.assertEqual(resp.status_code, 200)
        data = resp.json()
        self.assertEqual(data["airport"], "MAD")
        self.assertEqual(data["types"], ["S", "L"])
        self.assertEqual([g["value"] for g in data["gates"]], ["D44"])
        self.assertEqual([b["value"] for b in data["belts"]], ["10"])
        self.assertEqual([t["value"] for t in data["terminals"]], ["T4"])
        self.assertEqual([a["value"] for a in data["airlines"]], ["IBE", "VLG"])
        self.assertEqual([d["value"] for d in data["destinations"]], ["BCN"])

    def test_api_filter_options_validates_params(self) -> None:
        resp = self.client.get("/api/filter-options?airport=MAD&types=INVALID")
        self.assertEqual(resp.status_code, 400)

    def test_prepare_fids_flights_supports_multi_value_filters(self) -> None:
        ref = datetime(2026, 12, 7, 13, 0, tzinfo=MADRID_TZ)
        f1 = Flight.from_api(
            {
                "numVuelo": "0434",
                "iataAena": "BIO",
                "fecha": "07/12/2026",
                "horaProgramada": "14:10:00",
                "iataOtro": "MAD",
                "ciudadIataOtro": "MADRID",
                "terminal": "1",
                "puertaPrimera": "B14",
                "tipoVuelo": "S",
                "iataCompania": "IB",
                "oaciCompania": "IBE",
                "nombreCompania": "Iberia",
            }
        )
        f2 = Flight.from_api(
            {
                "numVuelo": "3358",
                "iataAena": "BIO",
                "fecha": "07/12/2026",
                "horaProgramada": "15:10:00",
                "iataOtro": "AGP",
                "ciudadIataOtro": "MALAGA",
                "terminal": "2",
                "puertaPrimera": "J50",
                "tipoVuelo": "S",
                "iataCompania": "V7",
                "oaciCompania": "VOE",
                "nombreCompania": "Volotea",
            }
        )
        f3 = Flight.from_api(
            {
                "numVuelo": "1000",
                "iataAena": "BIO",
                "fecha": "07/12/2026",
                "horaProgramada": "16:10:00",
                "iataOtro": "LHR",
                "ciudadIataOtro": "LONDRES",
                "terminal": "T4S",
                "puertaPrimera": "S24",
                "tipoVuelo": "S",
                "iataCompania": "BA",
                "oaciCompania": "BAW",
                "nombreCompania": "British Airways",
            }
        )
        pool = [f1, f2, f3]
        self.assertEqual([x["flight_number"] for x in prepare_fids_flights(pool, now=ref, gate="B14,J50")], ["0434", "3358"])
        self.assertEqual([x["flight_number"] for x in prepare_fids_flights(pool, now=ref, terminal="1,T4S")], ["0434", "1000"])
        self.assertEqual([x["flight_number"] for x in prepare_fids_flights(pool, now=ref, airline="IBE,VOE")], ["0434", "3358"])

    def test_prepare_fids_flights_supports_arrivals_belt_and_hall_filters(self) -> None:
        ref = datetime(2026, 12, 7, 13, 0, tzinfo=MADRID_TZ)
        a1 = Flight.from_api(
            {
                "numVuelo": "1476",
                "iataAena": "BIO",
                "fecha": "07/12/2026",
                "horaProgramada": "14:15:00",
                "iataOtro": "CDG",
                "ciudadIataOtro": "PARIS",
                "terminal": "1",
                "cintaPrimera": "3",
                "salaPrimera": "S",
                "tipoVuelo": "L",
                "iataCompania": "AF",
                "oaciCompania": "AFR",
                "nombreCompania": "Air France",
            }
        )
        a2 = Flight.from_api(
            {
                "numVuelo": "1315",
                "iataAena": "BIO",
                "fecha": "07/12/2026",
                "horaProgramada": "15:20:00",
                "iataOtro": "IST",
                "ciudadIataOtro": "ESTAMBUL",
                "terminal": "1",
                "cintaPrimera": "6",
                "salaPrimera": "I",
                "tipoVuelo": "L",
                "iataCompania": "TK",
                "oaciCompania": "THY",
                "nombreCompania": "Turkish Airlines",
            }
        )
        pool = [a1, a2]
        self.assertEqual([x["flight_number"] for x in prepare_fids_flights(pool, now=ref, belt="3")], ["1476"])
        self.assertEqual([x["flight_number"] for x in prepare_fids_flights(pool, now=ref, belt="3,6")], ["1476", "1315"])
        self.assertEqual([x["flight_number"] for x in prepare_fids_flights(pool, now=ref, hall="I")], ["1315"])
        self.assertEqual([x["flight_number"] for x in prepare_fids_flights(pool, now=ref, hall="S,I")], ["1476", "1315"])


if __name__ == "__main__":
    unittest.main()
