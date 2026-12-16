# SpendSmart 2.0 — Bill Generation & Invoice Management Module

Complete full-stack **Bill Generation & Invoice Management Module** built for **SpendSmart** (React + Django REST Framework + MongoDB).

## Architecture Overview
- **Backend (Django + DRF + PyMongo / MongoDB):**
  - `backend/invoices/db.py`: MongoDB connection manager (`pymongo`) with unique index enforcement on `(user_id, invoice_number)`.
  - `backend/invoices/serializers.py`: Input validation, line-item & GST calculation verification, and payment status normalization (`Paid`, `Partially Paid`, `Pending`).
  - `backend/invoices/views.py`: User-scoped REST endpoints for CRUD (`GET/POST /api/invoices/`, `GET/PUT/DELETE /api/invoices/<id>/`), auto-incrementing unique invoice numbers (`GET /api/invoices/next-number/`), and server-side ReportLab PDF generation (`GET /api/invoices/<id>/pdf/`).
  - `backend/invoices/urls.py`: URL routing ready to mount in your project's `urls.py`.
  - `backend/invoices/tests.py`: Automated test suite verifying calculations, GST/discount edge cases, uniqueness, user isolation, and PDF output.
- **Frontend (React + Tailwind CSS):**
  - `frontend/src/api/invoiceApi.js`: Axios/Fetch API client with JWT/Token auth header support and binary PDF blob downloader.
  - `frontend/src/utils/invoiceCalculations.js`: Real-time INR (`₹`) calculation engine for item totals, subtotal, GST breakdown, discount, grand total, amount paid, remaining balance, and status detection.
  - `frontend/src/components/invoices/InvoicePreview.jsx`: Print-ready (`@media print`) SpendSmart invoice sheet with GST breakdown and payment status badge.
  - `frontend/src/components/invoices/InvoiceHistory.jsx`: Searchable, filterable invoice table with View, Edit, Delete, and Download PDF actions.
  - `frontend/src/pages/BillGeneration.jsx`: Full dark fintech workspace combining the Bill Generator form, Dynamic Line Items table, Live Invoice Preview modal/drawer, Print/PDF export, and Invoice History tabs.
  - `frontend/src/integration_snippets/Sidebar_and_App_Patch.jsx`: Drop-in snippets to add the **Bill Generation** sidebar item and route without altering existing SpendSmart modules.

## Quick Setup
1. **Backend dependencies:**
   ```bash
   pip install -r backend/requirements.txt
   ```
2. **Add `'invoices'` to `INSTALLED_APPS` in `settings.py`** and set `MONGO_URI` & `MONGO_DB_NAME` (defaults to `mongodb://localhost:27017` and `spendsmart`).
3. **Include URLs in your root `urls.py`:**
   ```python
   path("api/invoices/", include("invoices.urls")),
   ```
4. **Frontend:** Copy `frontend/src/*` into your React `src/` folder and add the route/sidebar link shown in `Sidebar_and_App_Patch.jsx`.


## AI features (new)
Advisor, expense forecast, unusual-spending alerts, what-if simulator, smart savings, health score, subscription detector, goals, no-spend challenges and a receipt scanner are built into the main React app. See **AI_FEATURES.md**.
