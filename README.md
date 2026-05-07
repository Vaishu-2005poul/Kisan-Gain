# 🌾 KisanMandi — Farmer Profit Portal

A web application that helps Indian farmers find the **nearest mandi with the highest price** for their produce, calculate profit, and view live daily mandi prices.

![Firebase](https://img.shields.io/badge/Firebase-Hosting%20%2B%20Auth%20%2B%20Firestore-orange?logo=firebase)
![Python](https://img.shields.io/badge/Python-3.10+-blue?logo=python)
![Node.js](https://img.shields.io/badge/Node.js-Express%20API-green?logo=node.js)

---

## ✨ Features

- 🔐 **User Login / Register** — Firebase Authentication (email + password)
- 🧮 **Profit Calculator** — Enter commodity, quantity, location → get best mandi + profit estimate
- 📊 **Live Mandi Prices** — Daily prices from Agmarknet format stored in Firestore
- 🏆 **Best Mandi Finder** — Finds nearest mandi with highest modal price for your item
- 🔍 **Filter & Search** — Browse all mandis by category or search by name
- 📡 **Agmarknet Scraper** — Python script that fetches daily prices automatically

---

## 📁 Project Structure

```
kisanmandi/
│
├── public/
│   └── index.html                ← API-connected frontend (served by server.js)
│
├── firebase-app/
│   └── index.html                ← Firebase-connected frontend (deployed via firebase deploy)
│
├── farmer-profit-app.html        ← Standalone demo (open directly in browser, no server needed)
├── firebase-index.html           ← Source file for the Firebase version
├── server.js                     ← Node.js / Express REST API
├── package.json                  ← Node dependencies
├── scraper.py                    ← Agmarknet price scraper (Python)
├── test_scraper.py               ← Unit tests for scraper
├── test_api.js                   ← API endpoint tests (node test_api.js)
├── requirements.txt              ← Python dependencies
├── firebase.json                 ← Firebase Hosting config
├── .gitignore
├── README.md
├── FIREBASE_DEPLOY.md            ← Step-by-step Firebase deployment guide
├── QUICKSTART.md                 ← Node.js API quick start
└── scraper_README.md             ← Scraper setup and usage
```

---

## 🚀 Quick Start

### Option A — Firebase (Recommended, free hosting)

1. Create a Firebase project at https://console.firebase.google.com
2. Enable **Authentication → Email/Password**
3. Create a **Firestore Database** (test mode)
4. Copy your Firebase config into `frontend/index.html`:
   ```javascript
   const firebaseConfig = {
     apiKey: "YOUR_API_KEY",
     authDomain: "YOUR_PROJECT.firebaseapp.com",
     projectId: "YOUR_PROJECT",
     ...
   };
   ```
5. Deploy:
   ```bash
   npm install -g firebase-tools
   firebase login
   firebase deploy --only hosting
   ```
6. Live at `https://your-project-id.web.app`

See full guide → [`docs/FIREBASE_DEPLOY.md`](docs/FIREBASE_DEPLOY.md)

---

### Option B — Node.js API + SQLite (Local / VPS)

```bash
cd backend
npm install
node server.js
# Open http://localhost:3000
```

See full guide → [`docs/QUICKSTART.md`](docs/QUICKSTART.md)

---

### Option C — Standalone (No backend at all)

Open `frontend/farmer-profit-app-standalone.html` directly in your browser.  
Uses demo data — no server or Firebase needed.

---

## 🐍 Agmarknet Scraper

Fetches daily mandi prices from [agmarknet.gov.in](https://agmarknet.gov.in):

```bash
cd backend
pip install -r requirements.txt

python scraper.py                    # scrape today's data
python scraper.py --date 2024-05-10  # specific date
python scraper.py --schedule         # run daily at 6 AM
python scraper.py --export           # export JSON for frontend
```

See full guide → [`docs/SCRAPER_README.md`](docs/SCRAPER_README.md)

---

## 🏗️ Architecture

```
agmarknet.gov.in
      ↓  (scraper.py — daily at 6 AM)
Firestore Database ◄──────────────── Firebase Auth
      ↓  (real-time)                  (login / register)
Firebase Hosting
https://your-app.web.app
      ↓
Farmer's Browser
```

---

## 🛠️ Tech Stack

| Layer | Technology |
|---|---|
| Frontend | HTML, CSS, Vanilla JS |
| Authentication | Firebase Auth |
| Database | Firebase Firestore |
| Hosting | Firebase Hosting |
| Scraper | Python (requests, BeautifulSoup) |
| Alt API | Node.js + Express + SQLite |
| Data Source | Agmarknet (agmarknet.gov.in) |

---

## 📦 States & Data Covered

Maharashtra, Punjab, Uttar Pradesh, Karnataka, Madhya Pradesh, Rajasthan, Gujarat, Andhra Pradesh

**Commodities:** Tomato, Onion, Potato, Chilli, Brinjal, Banana, Mango, Grapes, Pomegranate, Wheat, Rice, Soybean, Cumin, Groundnut, and more.

---

## ⚠️ Note on Agmarknet Data

Agmarknet does not provide a public API. The scraper uses HTTP POST requests to fetch HTML data. For production use, consider:
- Using the [Data.gov.in API](https://data.gov.in) (commodity prices dataset)
- Running the scraper daily via cron job or cloud scheduler

---

## 📄 License

MIT License — free to use, modify, and distribute.

---

## 🙏 Built for Indian Farmers

Made with ❤️ to help farmers get fair prices for their produce.
