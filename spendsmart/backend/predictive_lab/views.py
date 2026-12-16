import json
from django.http import JsonResponse
from django.views.decorators.http import require_GET, require_POST
from .services import data, forecast, simulator, patterns, insights

def _load(request):
    # Replace str(request.user.id) with however your app identifies the user in Mongo
    df = data.load_transactions(str(request.user.id))
    if df.empty:
        return df, None, None
    return df, data.monthly_expenses(df), data.monthly_income(df)

@require_GET
def forecast_view(request):
    df, me, mi = _load(request)
    if df.empty:
        return JsonResponse({"status": "no_data"})
    return JsonResponse(forecast.forecast_all(me, mi))

@require_POST
def simulate_view(request):
    body = json.loads(request.body or "{}")
    df, me, mi = _load(request)
    if df.empty:
        return JsonResponse({"status": "no_data"}, status=400)
    base = forecast.forecast_all(me, mi)
    baseline = {
        "income": body.get("income", base["income"]["predicted"] if base["income"] and base["income"].get("status") == "ok" else 0),
        "categories": {c: r["predicted"] for c, r in base["categories"].items() if r.get("status") == "ok"},
    }
    result = simulator.compare_scenarios(baseline, body.get("scenarios", {}), body.get("goal"))
    return JsonResponse(result)

@require_GET
def patterns_view(request):
    df, me, _ = _load(request)
    if df.empty:
        return JsonResponse({"status": "no_data"})
    return JsonResponse(patterns.discover_patterns(df, me))

@require_POST
def insights_view(request):
    body = json.loads(request.body or "{}")
    df, me, mi = _load(request)
    if df.empty:
        return JsonResponse({"status": "no_data"}, status=400)
    facts = {
        "forecast": forecast.forecast_all(me, mi),
        "patterns": patterns.discover_patterns(df, me),
        "scenarios": body.get("scenario_results", {}),
    }
    return JsonResponse(insights.generate_insights(facts))
