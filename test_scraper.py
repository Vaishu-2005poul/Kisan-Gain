"""
test_scraper.py — Unit tests + offline verification
Run: python test_scraper.py
"""

import json
import sqlite3
import sys
import unittest
from pathlib import Path
from unittest.mock import patch, MagicMock

# Add parent dir to path
sys.path.insert(0, str(Path(__file__).parent))
from scraper import (
    AgmarknetScraper, init_db, save_records, export_json,
    _to_float, _get_category, DB_PATH, JSON_EXPORT
)

# Use a test DB so we don't touch the real one
import scraper
scraper.DB_PATH     = Path("test_kisanmandi.db")
scraper.JSON_EXPORT = Path("test_mandi_prices.json")


SAMPLE_HTML = """
<html><body>
<table id="cphBody_GridPriceData">
  <tr><th>State</th><th>District</th><th>Market</th><th>Commodity</th>
      <th>Variety</th><th>Grade</th><th>Min</th><th>Max</th><th>Modal</th><th>Unit</th></tr>
  <tr><td>Maharashtra</td><td>Pune</td><td>Pune APMC</td><td>Tomato</td>
      <td>Local</td><td>FAQ</td><td>1400</td><td>2000</td><td>1700</td><td>Quintal</td></tr>
  <tr><td>Maharashtra</td><td>Nashik</td><td>Nashik Mandi</td><td>Tomato</td>
      <td>Hybrid</td><td>FAQ</td><td>1200</td><td>1800</td><td>1500</td><td>Quintal</td></tr>
  <tr><td>Maharashtra</td><td>Mumbai</td><td>Vashi APMC</td><td>Tomato</td>
      <td>Local</td><td>FAQ</td><td>1600</td><td>2200</td><td>1900</td><td>Quintal</td></tr>
</table>
</body></html>
"""


class TestHelpers(unittest.TestCase):
    def test_to_float_normal(self):
        self.assertEqual(_to_float("1500"), 1500.0)
        self.assertEqual(_to_float("1,500"), 1500.0)
        self.assertEqual(_to_float("14.50"), 14.5)

    def test_to_float_invalid(self):
        self.assertIsNone(_to_float("N/A"))
        self.assertIsNone(_to_float(""))
        self.assertIsNone(_to_float(None))

    def test_get_category(self):
        self.assertEqual(_get_category("Tomato"),   "Vegetables")
        self.assertEqual(_get_category("Banana"),   "Fruits")
        self.assertEqual(_get_category("Wheat"),    "Grains")
        self.assertEqual(_get_category("Unknown"),  "Grains")


class TestParser(unittest.TestCase):
    def test_parse_sample_html(self):
        records = AgmarknetScraper._parse_html(SAMPLE_HTML, "Tomato", "Vegetables", "Maharashtra")
        self.assertEqual(len(records), 3)

        pune = next(r for r in records if r["district"] == "Pune")
        # Quintal → kg conversion: 1700/100 = 17.0
        self.assertAlmostEqual(pune["modal_price"], 17.0)
        self.assertAlmostEqual(pune["min_price"],   14.0)
        self.assertAlmostEqual(pune["max_price"],   20.0)
        self.assertEqual(pune["unit"], "kg")

    def test_parse_empty_html(self):
        records = AgmarknetScraper._parse_html("<html><body>No data</body></html>", "Onion", "Vegetables", "MH")
        self.assertEqual(records, [])


class TestDatabase(unittest.TestCase):
    def setUp(self):
        scraper.DB_PATH = Path("test_kisanmandi.db")
        init_db()

    def tearDown(self):
        Path("test_kisanmandi.db").unlink(missing_ok=True)
        Path("test_mandi_prices.json").unlink(missing_ok=True)

    def test_save_and_dedup(self):
        records = [
            {"state":"MH","district":"Pune","mandi":"Pune APMC",
             "commodity":"Tomato","category":"Vegetables","variety":"Local",
             "min_price":14.0,"max_price":20.0,"modal_price":17.0,"unit":"kg"},
        ]
        new, dup = save_records(records, "2024-05-10")
        self.assertEqual(new, 1)
        self.assertEqual(dup, 0)

        # Save same record again → should be duplicate
        new2, dup2 = save_records(records, "2024-05-10")
        self.assertEqual(new2, 0)
        self.assertEqual(dup2, 1)

    def test_export_json(self):
        records = [
            {"state":"Maharashtra","district":"Pune","mandi":"Pune APMC",
             "commodity":"Onion","category":"Vegetables","variety":"Red",
             "min_price":5.0,"max_price":12.0,"modal_price":8.0,"unit":"kg"},
            {"state":"Maharashtra","district":"Nashik","mandi":"Nashik Mandi",
             "commodity":"Onion","category":"Vegetables","variety":"White",
             "min_price":6.0,"max_price":14.0,"modal_price":10.0,"unit":"kg"},
        ]
        save_records(records, "2024-05-10")
        scraper.JSON_EXPORT = Path("test_mandi_prices.json")
        n = export_json("2024-05-10")
        self.assertEqual(n, 2)

        data = json.loads(Path("test_mandi_prices.json").read_text())
        self.assertEqual(data["price_date"], "2024-05-10")
        self.assertEqual(len(data["data"]), 2)
        # Should be sorted highest modal first
        self.assertGreaterEqual(data["data"][0]["modal"], data["data"][1]["modal"])


class TestScraperMocked(unittest.TestCase):
    """Test the full scrape flow with mocked HTTP calls."""

    def setUp(self):
        scraper.DB_PATH = Path("test_kisanmandi.db")
        init_db()

    def tearDown(self):
        Path("test_kisanmandi.db").unlink(missing_ok=True)
        Path("test_mandi_prices.json").unlink(missing_ok=True)

    @patch("scraper.requests.Session")
    def test_scrape_with_mock(self, MockSession):
        mock_resp = MagicMock()
        mock_resp.text = SAMPLE_HTML
        mock_resp.raise_for_status = MagicMock()

        mock_session = MagicMock()
        mock_session.get.return_value  = mock_resp
        mock_session.post.return_value = mock_resp
        MockSession.return_value = mock_session

        s = AgmarknetScraper()
        # Manually inject tokens (normally from homepage)
        s._viewstate = "fake"
        s._viewstategenerator = "fake"
        s._eventvalidation = "fake"

        html = s._post_search("78", "MH", "2024-05-10")
        self.assertIsNotNone(html)

        records = AgmarknetScraper._parse_html(html, "Tomato", "Vegetables", "Maharashtra")
        self.assertEqual(len(records), 3)


if __name__ == "__main__":
    print("=" * 55)
    print("  KisanMandi Scraper — Test Suite")
    print("=" * 55)
    loader = unittest.TestLoader()
    suite  = loader.loadTestsFromModule(__import__(__name__))
    runner = unittest.TextTestRunner(verbosity=2)
    result = runner.run(suite)
    print("\n" + ("✅ All tests passed!" if result.wasSuccessful() else "❌ Some tests failed."))
