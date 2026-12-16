# SpendSmart — AI features

All ten features live in the main React app (`src/`) and run **in the browser** on your own
transactions (stored in localStorage like the rest of the app). No API key or backend is needed.

| # | Feature | Page / route | Code |
|---|---------|--------------|------|
| 1 | Personal AI Financial Advisor | `/advisor` (+ the floating "Ask AI" bot and inline assistants) | `lib/advisor.js` |
| 2 | Future Expense Predictor | `/forecast` | `forecast()` in `lib/finance.js` |
| 3 | Unusual Spending Detector | `/unusual` | `anomalies()` |
| 4 | What-If Simulator | `/simulator` | `simulateSaving()`, `emi()` |
| 5 | Smart Saving Recommendations | `/savings` | `recommendations()` |
| 6 | Financial Health Score | `/health` | `healthScore()` |
| 7 | Subscription Leak Detector | `/subscriptions` | `detectSubscriptions()` |
| 8 | Goal-Based Saving | `/goals` | `goalPlan()` |
| 9 | No-Spend Challenge | `/challenges` | `challengeState()`, `badges()` |
| 10 | Smart Receipt Scanner | `/scan` (also a button on Transactions) | `lib/receipt.js` |

## How each one works
- **Advisor** – parses the question (amount, "next month", durations like "for a year"), then reasons over average income,
  the forecast, scheduled bills, planned goal savings and your savings cushion. Handles affordability, forecasts, unusual
  spending, subscriptions, goals, health score, savings tips, simulations and challenges. It is a rule-based reasoner, not an LLM.
- **Forecast** – per category: 50% linear-regression trend + 50% recency-weighted average over up to 6 completed months;
  adds scheduled bills not yet seen in history; shows a range and Low/Medium/High confidence.
- **Unusual spending** – this month vs the *same days* of last month per category (flags ≥30% and ≥₹400 up), unusually large
  single purchases (>3× category median), possible duplicate charges.
- **Health score** – 4 × 25 points: saving rate (20% = full), budget pace, spending stability/discretionary share/alerts,
  debt-to-income (EMI/loan payments detected by name).
- **Subscriptions** – same merchant, steady amount (±10%), weekly/monthly/yearly gaps, plus a list of well-known services.
  Flags overlaps, price rises, stale charges. Keep / Cancel choices are saved.
- **Goals** – monthly amount = remaining ÷ months to deadline; ETA from your chosen plan (or 30% of surplus if no deadline).
- **Challenges** – 7 or 30 days; "Essentials only" (Rent/Bills/Health allowed) or "Strict". Progress is derived from the
  transactions you log, so there is nothing extra to tick off. Points, streaks and badges are computed from that.
- **Receipt scanner** – photo → grayscale/contrast → `tesseract.js` OCR in the browser → parser extracts total, date
  (day-first), merchant, tax, category and line items. You review and edit before saving. A "Paste text" tab uses the same parser.
  Optional: set `VITE_AI_API_URL` to your FastAPI server (`main.py`, `/ai/scan-receipt`, Gemini vision) and it is tried first.

## Run
```bash
npm install
npm run dev
```
Every AI page shows a **Load sample data** button when you have no transactions yet.

Other changes: new sidebar sections, `Store.jsx` now persists goals / challenges / subscription choices (and Reset clears them),
and date-key helpers no longer use `toISOString()` (it shifted dates/months by a day for IST users).
The `frontend/` + `backend/` Django/Mongo code and the FastAPI files were left untouched.

## New look
The UI now uses a glass-frame design: deep-blue background with glowing orbs, top pill navigation (AI tools in a dropdown), Montserrat font, gradient buttons and a new Home page at `/` (the dashboard moved to `/dashboard`). Styling lives in `tailwind.config.js`, `src/index.css`, `src/components/TopNav.jsx` and `src/pages/Home.jsx`.
