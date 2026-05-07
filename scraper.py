"""
KisanMandi — Agmarknet Scraper
================================
Scrapes daily mandi price data from agmarknet.gov.in
Stores results in SQLite and exports JSON for the frontend.

Usage:
    python scraper.py                  # scrape today's data
    python scraper.py --date 2024-05-10  # scrape specific date
    python scraper.py --schedule       # run daily at 6 AM via scheduler
    python scraper.py --export         # export latest data to JSON

Requirements:
    pip install requests beautifulsoup4 lxml schedule pandas
"""

import requests
from bs4 import BeautifulSoup
import sqlite3
import json
import time
import schedule
import logging
import argparse
import re
from datetime import datetime, date, timedelta
from pathlib import Path

# ── Config ──────────────────────────────────────────────────────────────────
BASE_URL    = "https://agmarknet.gov.in"
SEARCH_URL  = f"{BASE_URL}/SearchCmmMkt.aspx"
DB_PATH     = Path("kisanmandi.db")
JSON_EXPORT = Path("mandi_prices.json")

HEADERS = {
    "User-Agent":      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
                       "(KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
    "Accept":          "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
    "Accept-Language": "en-IN,en;q=0.9,hi;q=0.8",
    "Referer":         BASE_URL,
    "Connection":      "keep-alive",
}

# States to scrape (Agmarknet state codes)
STATES = {
    "Maharashtra":    "MH",
    "Punjab":         "PB",
    "Uttar Pradesh":  "UP",
    "Karnataka":      "KA",
    "Madhya Pradesh": "MP",
    "Rajasthan":      "RJ",
    "Gujarat":        "GJ",
    "Andhra Pradesh": "AP",
    "Tamil Nadu":     "TN",
    "Haryana":        "HR",
    "West Bengal":    "WB",
    "Telangana":      "TG",
}

# Commodity codes on Agmarknet
COMMODITIES = {
    # Vegetables
    "Tomato":       "78",
    "Onion":        "23",
    "Potato":       "24",
    "Brinjal":      "8",
    "Cabbage":      "11",
    "Cauliflower":  "13",
    "Chilli":       "14",
    "Cucumber":     "18",
    "Bitter Gourd": "9",
    "Spinach":      "29",
    # Fruits
    "Banana":       "3",
    "Mango":        "16",
    "Grapes":       "7",
    "Pomegranate":  "26",
    "Apple":        "1",
    "Orange":       "22",
    "Papaya":       "25",
    "Watermelon":   "32",
    "Guava":        "19",
    # Grains
    "Wheat":        "83",
    "Rice":         "71",
    "Soybean":      "74",
    "Cumin":        "47",
    "Ragi":         "69",
    "Groundnut":    "57",
    "Maize":        "63",
    "Barley":       "41",
}

RETRY_DELAY   = 3     # seconds between retries
MAX_RETRIES   = 3
REQUEST_DELAY = 1.5   # polite delay between requests

# ── Logging ──────────────────────────────────────────────────────────────────
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s  %(levelname)-8s  %(message)s",
    handlers=[
        logging.FileHandler("scraper.log"),
        logging.StreamHandler()
    ]
)
log = logging.getLogger("KisanMandi")


# ── Database ──────────────────────────────────────────────────────────────────
def init_db():
    """Create tables if they don't exist."""
    conn = sqlite3.connect(DB_PATH)
    cur  = conn.cursor()
    cur.execute("""
        CREATE TABLE IF NOT EXISTS mandi_prices (
            id          INTEGER PRIMARY KEY AUTOINCREMENT,
            scraped_at  TEXT    NOT NULL,
            price_date  TEXT    NOT NULL,
            state       TEXT    NOT NULL,
            district    TEXT    NOT NULL,
            mandi       TEXT    NOT NULL,
            commodity   TEXT    NOT NULL,
            category    TEXT    NOT NULL,
            variety     TEXT,
            min_price   REAL,
            max_price   REAL,
            modal_price REAL,
            unit        TEXT    DEFAULT 'Quintal',
            UNIQUE(price_date, mandi, commodity, variety)
        )
    """)
    cur.execute("""
        CREATE TABLE IF NOT EXISTS scrape_log (
            id          INTEGER PRIMARY KEY AUTOINCREMENT,
            run_at      TEXT NOT NULL,
            price_date  TEXT NOT NULL,
            records_new INTEGER DEFAULT 0,
            records_dup INTEGER DEFAULT 0,
            errors      INTEGER DEFAULT 0,
            status      TEXT
        )
    """)
    conn.commit()
    conn.close()
    log.info("Database initialised at %s", DB_PATH)


def save_records(records: list[dict], price_date: str) -> tuple[int, int]:
    """Insert records; skip duplicates. Returns (new, dup) counts."""
    conn = sqlite3.connect(DB_PATH)
    cur  = conn.cursor()
    new = dup = 0
    now = datetime.now().isoformat(timespec="seconds")
    for r in records:
        try:
            cur.execute("""
                INSERT INTO mandi_prices
                    (scraped_at, price_date, state, district, mandi,
                     commodity, category, variety,
                     min_price, max_price, modal_price, unit)
                VALUES (?,?,?,?,?,?,?,?,?,?,?,?)
            """, (
                now, price_date, r["state"], r["district"], r["mandi"],
                r["commodity"], r["category"], r.get("variety",""),
                r["min_price"], r["max_price"], r["modal_price"],
                r.get("unit","Quintal")
            ))
            new += 1
        except sqlite3.IntegrityError:
            dup += 1
    conn.commit()
    conn.close()
    return new, dup


# ── Scraper ───────────────────────────────────────────────────────────────────
class AgmarknetScraper:
    def __init__(self):
        self.session = requests.Session()
        self.session.headers.update(HEADERS)
        self._viewstate      = ""
        self._viewstategenerator = ""
        self._eventvalidation = ""

    def _get_asp_tokens(self):
        """Fetch the home page to grab ASP.NET viewstate tokens."""
        try:
            resp = self.session.get(SEARCH_URL, timeout=20)
            resp.raise_for_status()
            soup = BeautifulSoup(resp.text, "lxml")
            self._viewstate           = soup.find("input", {"id":"__VIEWSTATE"})["value"]        if soup.find("input",{"id":"__VIEWSTATE"}) else ""
            self._viewstategenerator  = soup.find("input", {"id":"__VIEWSTATEGENERATOR"})["value"] if soup.find("input",{"id":"__VIEWSTATEGENERATOR"}) else ""
            self._eventvalidation     = soup.find("input", {"id":"__EVENTVALIDATION"})["value"]   if soup.find("input",{"id":"__EVENTVALIDATION"}) else ""
            log.debug("ASP.NET tokens refreshed.")
            return True
        except Exception as exc:
            log.error("Failed to get ASP tokens: %s", exc)
            return False

    def _post_search(self, commodity_code: str, state_code: str, price_date: str) -> str | None:
        """POST the search form and return raw HTML."""
        # Agmarknet date format: dd-MMM-yyyy  e.g. 10-May-2024
        d = datetime.strptime(price_date, "%Y-%m-%d")
        fmt_date = d.strftime("%d-%b-%Y")

        payload = {
            "__VIEWSTATE":           self._viewstate,
            "__VIEWSTATEGENERATOR":  self._viewstategenerator,
            "__EVENTVALIDATION":     self._eventvalidation,
            "ddlCommodity":          commodity_code,
            "ddlState":              state_code,
            "txtDate":               fmt_date,
            "btnGo":                 "Submit",
        }
        for attempt in range(1, MAX_RETRIES + 1):
            try:
                resp = self.session.post(SEARCH_URL, data=payload, timeout=25)
                resp.raise_for_status()
                return resp.text
            except requests.RequestException as exc:
                log.warning("Attempt %d/%d failed for %s/%s: %s",
                            attempt, MAX_RETRIES, commodity_code, state_code, exc)
                if attempt < MAX_RETRIES:
                    time.sleep(RETRY_DELAY * attempt)
        return None

    @staticmethod
    def _parse_html(html: str, commodity: str, category: str, state: str) -> list[dict]:
        """Parse the results table from Agmarknet response HTML."""
        soup = BeautifulSoup(html, "lxml")
        records = []

        # Agmarknet result table has id="cphBody_GridPriceData" or similar
        table = (
            soup.find("table", {"id": re.compile(r"GridPriceData", re.I)}) or
            soup.find("table", {"class": re.compile(r"tableagmark", re.I)})
        )
        if not table:
            return records

        rows = table.find_all("tr")
        for row in rows[1:]:  # skip header
            cols = [c.get_text(strip=True) for c in row.find_all("td")]
            if len(cols) < 8:
                continue
            try:
                # Typical column order:
                # State | District | Market | Commodity | Variety | Grade | Min | Max | Modal | Unit
                record = {
                    "state":       cols[0] or state,
                    "district":    cols[1],
                    "mandi":       cols[2],
                    "commodity":   commodity,
                    "category":    category,
                    "variety":     cols[4] if len(cols) > 4 else "",
                    "min_price":   _to_float(cols[6] if len(cols) > 6 else cols[5]),
                    "max_price":   _to_float(cols[7] if len(cols) > 7 else cols[6]),
                    "modal_price": _to_float(cols[8] if len(cols) > 8 else cols[7]),
                    "unit":        cols[9] if len(cols) > 9 else "Quintal",
                }
                # Convert Quintal price → per kg
                if record["unit"].lower() in ("quintal", "100 kg"):
                    for key in ("min_price","max_price","modal_price"):
                        if record[key] is not None:
                            record[key] = round(record[key] / 100, 2)
                    record["unit"] = "kg"
                if record["mandi"] and record["modal_price"] is not None:
                    records.append(record)
            except (IndexError, ValueError):
                continue

        return records

    def scrape_date(self, price_date: str) -> dict:
        """Scrape all commodities × states for a given date (YYYY-MM-DD)."""
        log.info("=== Scraping date: %s ===", price_date)
        if not self._get_asp_tokens():
            return {"status": "error", "message": "Could not load Agmarknet homepage"}

        total_new = total_dup = total_err = 0

        for commodity, code in COMMODITIES.items():
            category = _get_category(commodity)
            for state, state_code in STATES.items():
                log.info("  Fetching: %-18s | %-18s", commodity, state)
                html = self._post_search(code, state_code, price_date)
                if html is None:
                    total_err += 1
                    continue
                records = self._parse_html(html, commodity, category, state)
                if records:
                    new, dup = save_records(records, price_date)
                    total_new += new
                    total_dup += dup
                    log.info("    → %d new, %d dup", new, dup)
                else:
                    log.debug("    → No data")
                time.sleep(REQUEST_DELAY)

        # Log run
        conn = sqlite3.connect(DB_PATH)
        conn.execute(
            "INSERT INTO scrape_log (run_at,price_date,records_new,records_dup,errors,status) VALUES (?,?,?,?,?,?)",
            (datetime.now().isoformat(), price_date, total_new, total_dup, total_err, "ok")
        )
        conn.commit()
        conn.close()

        log.info("Done — new: %d  dup: %d  errors: %d", total_new, total_dup, total_err)
        return {"status":"ok","date":price_date,"new":total_new,"dup":total_dup,"errors":total_err}


# ── JSON Export ───────────────────────────────────────────────────────────────
def export_json(price_date: str | None = None):
    """
    Export latest mandi prices to mandi_prices.json
    Used by the frontend HTML app to load real data.
    """
    conn = sqlite3.connect(DB_PATH)
    cur  = conn.cursor()

    if not price_date:
        cur.execute("SELECT MAX(price_date) FROM mandi_prices")
        row = cur.fetchone()
        price_date = row[0] if row and row[0] else date.today().isoformat()

    cur.execute("""
        SELECT state, district, mandi, commodity, category,
               MIN(min_price) as min_p, MAX(max_price) as max_p,
               AVG(modal_price) as modal_p
        FROM mandi_prices
        WHERE price_date = ?
        GROUP BY state, district, mandi, commodity, category
        ORDER BY state, commodity, modal_price DESC
    """, (price_date,))

    rows = cur.fetchall()
    conn.close()

    data = []
    for r in rows:
        data.append({
            "state":       r[0],
            "district":    r[1],
            "mandi":       r[2],
            "commodity":   r[3],
            "category":    r[4],
            "min":         round(r[5], 2) if r[5] else None,
            "max":         round(r[6], 2) if r[6] else None,
            "modal":       round(r[7], 2) if r[7] else None,
        })

    output = {
        "generated_at": datetime.now().isoformat(timespec="seconds"),
        "price_date":   price_date,
        "total_records": len(data),
        "data":         data
    }
    JSON_EXPORT.write_text(json.dumps(output, ensure_ascii=False, indent=2), encoding="utf-8")
    log.info("Exported %d records → %s", len(data), JSON_EXPORT)
    return len(data)


# ── Scheduler ─────────────────────────────────────────────────────────────────
def run_daily():
    """Scrape today + export JSON. Called by scheduler."""
    scraper = AgmarknetScraper()
    today   = date.today().isoformat()
    scraper.scrape_date(today)
    export_json(today)


def start_scheduler():
    log.info("Scheduler started — will scrape daily at 06:00 AM")
    schedule.every().day.at("06:00").do(run_daily)
    # Also run immediately on start if no data for today
    conn = sqlite3.connect(DB_PATH)
    cur  = conn.cursor()
    cur.execute("SELECT COUNT(*) FROM mandi_prices WHERE price_date=?", (date.today().isoformat(),))
    count = cur.fetchone()[0]
    conn.close()
    if count == 0:
        log.info("No data for today — running initial scrape now...")
        run_daily()
    while True:
        schedule.run_pending()
        time.sleep(60)


# ── Helpers ───────────────────────────────────────────────────────────────────
def _to_float(val: str) -> float | None:
    try:
        return float(re.sub(r"[^\d.]", "", val))
    except (ValueError, TypeError):
        return None


def _get_category(commodity: str) -> str:
    veg    = {"Tomato","Onion","Potato","Brinjal","Cabbage","Cauliflower","Chilli","Cucumber","Bitter Gourd","Spinach"}
    fruits = {"Banana","Mango","Grapes","Pomegranate","Apple","Orange","Papaya","Watermelon","Guava"}
    if commodity in veg:    return "Vegetables"
    if commodity in fruits: return "Fruits"
    return "Grains"


# ── CLI ───────────────────────────────────────────────────────────────────────
def main():
    parser = argparse.ArgumentParser(description="KisanMandi Agmarknet Scraper")
    parser.add_argument("--date",     help="Scrape specific date YYYY-MM-DD (default: today)")
    parser.add_argument("--schedule", action="store_true", help="Run as daily scheduler")
    parser.add_argument("--export",   action="store_true", help="Export DB data to JSON only")
    args = parser.parse_args()

    init_db()

    if args.export:
        n = export_json(args.date)
        print(f"Exported {n} records to {JSON_EXPORT}")
        return

    if args.schedule:
        start_scheduler()
        return

    # Default: scrape once
    target_date = args.date or date.today().isoformat()
    scraper = AgmarknetScraper()
    result  = scraper.scrape_date(target_date)
    export_json(target_date)
    print(json.dumps(result, indent=2))


if __name__ == "__main__":
    main()
