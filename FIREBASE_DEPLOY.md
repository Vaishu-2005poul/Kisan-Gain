# KisanMandi — Firebase Deployment Guide
## Step-by-step: From zero to live website

---

## WHAT FIREBASE GIVES YOU (all FREE on Spark plan)
| Service | What it does in KisanMandi |
|---|---|
| **Firebase Auth** | Login / Register with email + password |
| **Firestore** | Stores all mandi prices, user profiles, profit queries |
| **Firebase Hosting** | Serves your website at a live HTTPS URL |

---

## STEP 1 — Create a Firebase Project

1. Go to https://console.firebase.google.com
2. Click **"Add project"**
3. Name it: `kisanmandi` (or anything you like)
4. Disable Google Analytics (not needed) → **Create project**

---

## STEP 2 — Enable Firebase Auth

1. In the Firebase console, click **Authentication** (left sidebar)
2. Click **"Get started"**
3. Click **Email/Password** → Enable it → **Save**

---

## STEP 3 — Create Firestore Database

1. Click **Firestore Database** (left sidebar)
2. Click **"Create database"**
3. Choose **"Start in test mode"** (allows read/write for 30 days)
4. Select a region (e.g., `asia-south1` for India) → **Done**

> After 30 days, update Firestore rules (see Step 7 below).

---

## STEP 4 — Get Your Firebase Config

1. Go to **Project Settings** (gear icon ⚙️ at top left)
2. Scroll down to **"Your apps"**
3. Click the **</>** (Web) icon
4. Register app name: `kisanmandi-web` → click **Register app**
5. Copy the `firebaseConfig` object — it looks like this:

```javascript
const firebaseConfig = {
  apiKey:            "AIzaSyXXXXXXXXXXXXXXXXXXXXX",
  authDomain:        "kisanmandi-xxxxx.firebaseapp.com",
  projectId:         "kisanmandi-xxxxx",
  storageBucket:     "kisanmandi-xxxxx.appspot.com",
  messagingSenderId: "123456789012",
  appId:             "1:123456789012:web:abcdef1234567890"
};
```

---

## STEP 5 — Paste Config Into index.html

Open `index.html` and find this section near the bottom:

```javascript
// STEP 1: Replace with YOUR Firebase project config
const firebaseConfig = {
  apiKey:            "YOUR_API_KEY",          // ← replace this
  authDomain:        "YOUR_PROJECT_ID.firebaseapp.com",
  projectId:         "YOUR_PROJECT_ID",
  storageBucket:     "YOUR_PROJECT_ID.appspot.com",
  messagingSenderId: "YOUR_SENDER_ID",
  appId:             "YOUR_APP_ID"
};
```

**Replace all the `YOUR_*` values with your real config values.**

---

## STEP 6 — Deploy to Firebase Hosting

### Install Firebase CLI (one time only):
```bash
npm install -g firebase-tools
```

### Login to Firebase:
```bash
firebase login
```

### In your project folder, initialize Firebase:
```bash
cd kisanmandi
firebase init hosting
```

When asked:
- **"What do you want to use as your public directory?"** → type `firebase-app`
- **"Configure as single-page app?"** → `Y`
- **"Set up automatic builds with GitHub?"** → `N`
- **"File firebase-app/index.html already exists. Overwrite?"** → `N`

### Deploy:
```bash
firebase deploy --only hosting
```

✅ Your site will be live at:
```
https://YOUR_PROJECT_ID.web.app
```

---

## STEP 7 — Secure Firestore Rules (after testing)

In Firebase Console → Firestore → **Rules**, replace with:

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {

    // Users can only read/write their own profile
    match /users/{userId} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
    }

    // Anyone logged in can read mandi prices
    match /mandi_prices/{doc} {
      allow read: if request.auth != null;
      allow write: if false; // only the scraper (via Admin SDK) can write
    }

    // Users can write their own profit queries
    match /profit_queries/{doc} {
      allow read, write: if request.auth != null;
    }
  }
}
```

---

## STEP 8 — Connect the Python Scraper to Firestore

Install the Firebase Admin SDK:
```bash
pip install firebase-admin
```

Add this to your `scraper.py` to write prices directly to Firestore:

```python
import firebase_admin
from firebase_admin import credentials, firestore

# Download service account key from:
# Firebase Console → Project Settings → Service Accounts → Generate new private key
cred = credentials.Certificate("serviceAccountKey.json")
firebase_admin.initialize_app(cred)
fs = firestore.client()

def save_to_firestore(records, price_date):
    batch = fs.batch()
    col = fs.collection("mandi_prices")
    for r in records:
        doc_id = f"{price_date}_{r['mandi']}_{r['commodity']}".replace(" ", "_")
        ref = col.document(doc_id)
        batch.set(ref, {**r, "price_date": price_date})
    batch.commit()
    print(f"Saved {len(records)} records to Firestore")
```

---

## YOUR LIVE ARCHITECTURE

```
agmarknet.gov.in
      ↓  (scraper.py with firebase-admin)
Firestore Database  ←──────────────────────────┐
      ↓  (real-time sync)                       │
Firebase Hosting                        Firebase Auth
https://your-app.web.app                (login / register)
      ↓
Farmer's Browser (index.html)
```

---

## QUICK COMMANDS REFERENCE

| Action | Command |
|---|---|
| Deploy | `firebase deploy` |
| Deploy hosting only | `firebase deploy --only hosting` |
| View live logs | `firebase hosting:channel:open live` |
| Serve locally | `firebase serve` |
| Open console | `firebase open hosting:site` |

---

## FREE TIER LIMITS (Spark Plan)
| Resource | Free Limit |
|---|---|
| Hosting | 10 GB storage, 360 MB/day transfer |
| Firestore reads | 50,000/day |
| Firestore writes | 20,000/day |
| Auth users | Unlimited |

Plenty for a farming portal with thousands of daily users!
