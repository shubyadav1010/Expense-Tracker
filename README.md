# Ledger — Expense Tracker

React + TypeScript expense tracker with auth, income/expenses, budgets, charts, and cloud-ready sync.

## Features (MVP)

- Sign up / login / logout / forgot password (Firebase) + Google Sign-In when configured
- Dashboard: balance, month/week/today spend, budget remaining, charts, insights
- Transactions: add / edit / delete income & expenses with category, payment method, notes
- Search & filters: date range, category, amount, payment method, type
- Categories: defaults (Food, Transport, Rent, …) + custom CRUD
- Budgets: monthly + category-wise with 80% / 90% / 100% alerts
- Reports: daily / weekly / monthly / yearly + category & payment breakdowns
- Profile: name, currency, monthly budget
- **Local demo mode** out of the box (browser storage)
- **Firebase cloud mode** when `.env.local` is set (Auth + Firestore)

## Quick start

```bash
npm install
npm run dev
```

Open the URL Vite prints, create an account, and start tracking.

## Enable Firebase cloud sync

1. Create a Firebase project
2. Enable **Email/Password** and (optional) **Google** auth
3. Create a Firestore database
4. Copy `.env.example` → `.env.local` and fill in your web app config:

```env
VITE_FIREBASE_API_KEY=...
VITE_FIREBASE_AUTH_DOMAIN=...
VITE_FIREBASE_PROJECT_ID=...
VITE_FIREBASE_STORAGE_BUCKET=...
VITE_FIREBASE_MESSAGING_SENDER_ID=...
VITE_FIREBASE_APP_ID=...
```

5. Suggested Firestore rules (dev / locked to owner):

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    function isOwner(uid) {
      return request.auth != null && request.auth.uid == uid;
    }
    match /users/{userId} {
      allow read, write: if isOwner(userId);
    }
    match /categories/{id} {
      allow read, write: if request.auth != null && request.resource.data.userId == request.auth.uid
        || (resource != null && resource.data.userId == request.auth.uid);
    }
    match /transactions/{id} {
      allow read, write: if request.auth != null && request.resource.data.userId == request.auth.uid
        || (resource != null && resource.data.userId == request.auth.uid);
    }
    match /budgets/{id} {
      allow read, write: if request.auth != null && request.resource.data.userId == request.auth.uid
        || (resource != null && resource.data.userId == request.auth.uid);
    }
  }
}
```

Create a composite index on `transactions` for `userId` + `date` if Firestore prompts you.

## Stack

- Vite + React 19 + TypeScript
- Tailwind CSS v4
- React Router
- Recharts
- Firebase Auth / Firestore (optional)
- date-fns + lucide-react

## Scripts

| Command        | Description              |
|----------------|--------------------------|
| `npm run dev`  | Start development server |
| `npm run build`| Production build         |
| `npm run preview` | Preview production build |

## Next (advanced)

- Receipt OCR / AI insights
- Shared expenses & splits
- Recurring auto-post
- CSV / Excel / PDF export
- Firebase Storage for receipt images
