# KisanMandi — Agmarknet Scraper

Scrapes daily mandi prices from [agmarknet.gov.in](https://agmarknet.gov.in),
stores them in a local SQLite database, and exports JSON for the KisanMandi
frontend app.

---

## Quick Start

### 1. Install dependencies
```bash
pip install -r requirements.txt
```

### 2. Scrape today's data
```bash
python scraper.py
```

### 3. Scrape a specific date
```bash
python scraper.py --date 2024-05-10
```

### 4. Export JSON for frontend
```bash
python scraper.py --export
```
Outputs `mandi_prices.json` — place this in the same folder as your HTML file.

### 5. Run as daily scheduler (keeps running, scrapes at 06:00 AM)
```bash
python scraper.py --schedule
```

---

## How It Works

```
agmarknet.gov.in
       │
       │  POST form (commodity + state + date)
       ▼
  AgmarknetScraper
       │  parse HTML table → list of records
       ▼
  SQLite DB (kisanmandi.db)
       │  export on each run
       ▼
  mandi_prices.json  ◄── loaded by farmer-profit-app.html
```

### Data Flow
1. Scraper visits `agmarknet.gov.in/SearchCmmMkt.aspx`
2. Grabs ASP.NET `__VIEWSTATE` tokens (required for POST)
3. POSTs a search for each commodity × state combination
4. Parses the HTML results table
5. Converts Quintal prices → per kg
6. Inserts into SQLite (with duplicate prevention)
7. Exports `mandi_prices.json`

---

## Connecting JSON to the Frontend

In `farmer-profit-app.html`, replace the static `mandiData` array with a
fetch call:

```javascript
// At the top of your <script> block, replace the static array with:
let mandiData = [];

async function loadMandiData() {
  const resp = await fetch('mandi_prices.json');
  const json = await resp.json();
  mandiData = json.data;
  renderMandiTable();
}

// Call on app launch:
loadMandiData();
```

---

## Database Schema

**mandi_prices**
| Column | Type | Description |
|---|---|---|
| price_date | TEXT | YYYY-MM-DD |
| state | TEXT | State name |
| district | TEXT | District name |
| mandi | TEXT | Market / APMC name |
| commodity | TEXT | e.g. Tomato, Wheat |
| category | TEXT | Vegetables / Fruits / Grains |
| variety | TEXT | e.g. Local, Hybrid |
| min_price | REAL | ₹ per kg |
| max_price | REAL | ₹ per kg |
| modal_price | REAL | ₹ per kg (most traded price) |

**scrape_log** — tracks every run (date, records saved, errors).

---

## Useful SQL Queries

```sql
-- Today's best prices for Tomato
SELECT mandi, district, state, modal_price
FROM mandi_prices
WHERE commodity='Tomato' AND price_date=date('now')
ORDER BY modal_price DESC LIMIT 10;

-- Compare prices across states for Onion
SELECT state, AVG(modal_price) as avg_modal
FROM mandi_prices
WHERE commodity='Onion' AND price_date=date('now')
GROUP BY state ORDER BY avg_modal DESC;

-- Top 5 highest-paying mandis today
SELECT mandi, commodity, modal_price
FROM mandi_prices
WHERE price_date=date('now')
ORDER BY modal_price DESC LIMIT 5;
```

---

## Running on a Server (Linux/Ubuntu)

### Option A: Cron job (recommended)
```bash
# Run at 6:15 AM every day
crontab -e
# Add this line:
15 6 * * * cd /path/to/kisanmandi && python scraper.py >> cron.log 2>&1
```

### Option B: systemd service
```ini
# /etc/systemd/system/kisanmandi.service
[Unit]
Description=KisanMandi Agmarknet Scraper

[Service]
WorkingDirectory=/path/to/kisanmandi
ExecStart=/usr/bin/python3 scraper.py --schedule
Restart=always

[Install]
WantedBy=multi-user.target
```
```bash
sudo systemctl enable kisanmandi
sudo systemctl start kisanmandi
```

---

## Handling Agmarknet Blocks

Agmarknet may block repeated requests. If you see HTTP 403 or empty results:

1. **Add random delay** — change `REQUEST_DELAY = 1.5` to a range:
   ```python
   import random
   time.sleep(random.uniform(1.5, 3.5))
   ```

2. **Use a proxy** — add to session:
   ```python
   self.session.proxies = {"http": "http://your-proxy:port"}
   ```

3. **Rotate User-Agent** — cycle through a list of browser UA strings.

4. **Use the Data.gov.in API** (more reliable):
   - Register at https://data.gov.in
   - Dataset: "Current Daily Price of Various Commodities from Various Markets"
   - API key in `.env` → replace `_post_search()` with API call

---

## Notes

- Agmarknet prices are in **Quintal (100 kg)** — the scraper auto-converts to ₹/kg
- Modal price = the most traded price that day (best indicator for farmers)
- Data is typically available by 7–8 AM for the previous day
- Some mandis don't report every day — gaps are normal
