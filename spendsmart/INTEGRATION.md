# Predictive Finance Lab – integration notes

Status: written against assumed schema and structure. Not executed. Test with sample data first.

## 1. Add the app
Copy `backend/predictive_lab/` into your Django project root.

## 2. Wire the URLs
In your root `urls.py`:
    path("api/predictive-lab/", include("predictive_lab.urls")),

## 3. Settings
Add if missing: GEMINI_API_KEY, GEMINI_MODEL, MONGO_URI, MONGO_DB

## 4. Requirements
    scikit-learn
    pandas
    numpy
    pymongo
    langchain-google-genai

## 5. Adapt to your code
- data.py: replace the Mongo client with your existing access layer; confirm field names (date, amount, category, type, description).
- views.py: replace str(request.user.id) with your user identifier.
- Frontend: ForecastChart.jsx is included. PredictiveLabPage.jsx and ScenarioPanel.jsx are not yet written; they depend on your routing, state, and theme tokens.

## Endpoints
- GET  /api/predictive-lab/forecast/
- POST /api/predictive-lab/simulate/
- GET  /api/predictive-lab/patterns/
- POST /api/predictive-lab/insights/

## Dashboard card
`PredictiveLabCard.jsx` is a self-contained card. Place it beside your Transactions card:

    import PredictiveLabCard from "features/predictive-lab/PredictiveLabCard";
    <PredictiveLabCard onOpenLab={() => navigate("/predictive-lab")} />

It fetches `/api/predictive-lab/forecast/` itself, so it needs no props other than the optional navigation callback. Colors are inline; replace them with your theme tokens.
