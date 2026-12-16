import math

def run_scenario(baseline: dict, changes: dict | None = None, goal: dict | None = None) -> dict:
    """
    baseline: {"income": float, "categories": {name: monthly_amount}}
    changes:  {"income_delta": float,
               "category_pct": {name: -0.2},   # -20%
               "target_savings": float}        # save this much per month
    """
    changes = changes or {}
    income = baseline["income"] + changes.get("income_delta", 0.0)
    cats = dict(baseline["categories"])

    for cat, pct in changes.get("category_pct", {}).items():
        if cat in cats:
            cats[cat] *= (1 + pct)

    savings = income - sum(cats.values())
    target = changes.get("target_savings")
    if target is not None and savings < target:
        gap = target - savings
        total = sum(cats.values())
        if total > 0:   # spread the required cut pro rata across categories
            for c in cats:
                cats[c] -= gap * cats[c] / total
        savings = income - sum(cats.values())

    result = {
        "income": round(income, 2),
        "expenses": round(sum(cats.values()), 2),
        "monthly_savings": round(savings, 2),
        "annual_savings": round(savings * 12, 2),
        "categories": {k: round(v, 2) for k, v in cats.items()},
    }
    if goal:
        remaining = goal["target_amount"] - goal.get("saved_so_far", 0.0)
        if remaining <= 0:
            result["goal_months"] = 0
        elif savings > 0:
            result["goal_months"] = math.ceil(remaining / savings)
        else:
            result["goal_months"] = None   # savings are not positive, so the goal is not reachable
    return result

def compare_scenarios(baseline: dict, scenarios: dict[str, dict], goal: dict | None = None) -> dict:
    out = {"original": run_scenario(baseline, {}, goal)}
    for name, changes in scenarios.items():
        out[name] = run_scenario(baseline, changes, goal)
    return out
