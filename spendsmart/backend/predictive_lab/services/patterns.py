import pandas as pd

def discover_patterns(df: pd.DataFrame, monthly_exp: pd.DataFrame, small_threshold: float = 500.0) -> dict:
    exp = df[df["type"] == "expense"]

    totals = exp.groupby("category")["amount"].sum().sort_values(ascending=False)
    share = (totals / totals.sum() * 100).round(1)
    top_categories = [
        {"category": c, "total": round(float(totals[c]), 2), "share_pct": float(share[c])}
        for c in totals.index[:5]
    ]

    total_m = monthly_exp.sum(axis=1)
    mom = total_m.pct_change().dropna()
    mom_changes = [{"month": str(m), "change_pct": round(float(v) * 100, 1)} for m, v in mom.items()]

    # Robust z-score (median/MAD) flags months that break a category's own pattern
    anomalies = []
    for cat in monthly_exp.columns:
        s = monthly_exp[cat]
        if len(s) < 6:
            continue
        med = s.median()
        mad = (s - med).abs().median()
        if mad == 0:
            continue
        z = 0.6745 * (s - med) / mad
        for m, v in s[z.abs() > 3.5].items():
            anomalies.append({"category": cat, "month": str(m), "amount": round(float(v), 2)})

    # Small expenses repeated across at least 3 months, costed over a year
    small = exp[exp["amount"] <= small_threshold].copy()
    small["key"] = small["description"].fillna("").str.lower().str.strip()
    g = small.groupby("key").agg(
        count=("amount", "size"), months=("month", "nunique"), median=("amount", "median"),
    )
    g = g[g["months"] >= 3].copy()
    g["annual_estimate"] = g["median"] * (g["count"] / g["months"]) * 12
    recurring = (
        g.sort_values("annual_estimate", ascending=False).head(10).reset_index()
        .astype({"count": int, "months": int})
        .round(2)
        .to_dict("records")
    )

    return {
        "top_categories": top_categories,
        "month_over_month": mom_changes,
        "anomalies": anomalies,
        "recurring_small_expenses": recurring,
    }
