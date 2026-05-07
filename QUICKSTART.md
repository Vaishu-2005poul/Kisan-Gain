# KisanMandi — Node.js API Quick Start

## 1. Install
```bash
npm install
```

## 2. Start the server
```bash
node server.js
```
Server runs at: http://localhost:3000

## 3. Test it works
Open browser → http://localhost:3000/api/health

Expected response:
```json
{
  "status": "ok",
  "db_records": 32,
  "latest_date": "2024-05-10"
}
```

## 4. Try the API endpoints

| What you want | URL |
|---|---|
| All today's prices | GET /api/prices |
| Tomato prices only | GET /api/prices?commodity=Tomato |
| Maharashtra only | GET /api/prices?state=Maharashtra |
| Best mandi for a farmer | GET /api/best?commodity=Onion&state=Maharashtra&district=Pune |
| Calculate profit | POST /api/profit |
| List commodities | GET /api/commodities |
| List states + districts | GET /api/states |
| Price history | GET /api/history?commodity=Tomato&mandi=Pune+APMC |

## 5. Calculate profit (POST example)

```bash
curl -X POST http://localhost:3000/api/profit \
  -H "Content-Type: application/json" \
  -d '{
    "commodity":    "Tomato",
    "quantity_kg":  500,
    "state":        "Maharashtra",
    "district":     "Pune",
    "cost_per_kg":  8
  }'
```

Response:
```json
{
  "commodity": "Tomato",
  "quantity_kg": 500,
  "best_mandi": "Khadki APMC",
  "price_per_kg": 16,
  "total_revenue": 8000,
  "total_cost": 4000,
  "estimated_profit": 4000,
  "profit_margin_pct": "50.0"
}
```

## 6. Connect the scraper
Run the Python scraper (writes to kisanmandi.db) → API reads from same DB:
```bash
# Terminal 1: scraper updates DB daily
python scraper.py --schedule

# Terminal 2: API serves the data
node server.js
```

## Full architecture
```
agmarknet.gov.in
      ↓
scraper.py  ──writes──►  kisanmandi.db  ◄──reads──  server.js (Node API)
                                                           ↓
                                                   public/index.html
                                                   (farmer's browser)
```
