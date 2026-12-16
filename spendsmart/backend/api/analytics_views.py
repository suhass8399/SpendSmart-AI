from datetime import datetime, timedelta
import re
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from api.db import get_db
from api.dashboard_views import CATEGORY_COLORS

@api_view(["GET"])
@permission_classes([IsAuthenticated])
def analytics_overview(request):
    db = get_db()
    user_id = request.user.id
    now = datetime.utcnow()
    current_year = now.strftime("%Y")
    current_month = now.strftime("%Y-%m")

    all_txs = list(db.transactions.find({"user_id": user_id}))

    # Filter year txs
    year_txs = [t for t in all_txs if str(t.get("date", "")).startswith(current_year)]

    # 1. 12-Month Yearly Trend
    monthly_data = []
    month_names = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
    for m_idx in range(1, 13):
        m_str = f"{current_year}-{m_idx:02d}"
        m_txs = [t for t in year_txs if str(t.get("date", "")).startswith(m_str)]
        inc = sum(t["amount"] for t in m_txs if t.get("type") == "income")
        exp = sum(t["amount"] for t in m_txs if t.get("type") == "expense")
        monthly_data.append({
            "month": month_names[m_idx - 1],
            "month_code": m_str,
            "income": round(inc, 2),
            "expenses": round(exp, 2),
            "net": round(inc - exp, 2),
        })

    # 2. Category-wise Spending (All time & this month)
    category_map = {}
    for t in all_txs:
        if t.get("type") == "expense":
            cat = t.get("category", "Other Expense")
            category_map[cat] = category_map.get(cat, 0.0) + float(t.get("amount", 0.0))

    total_expense_sum = sum(category_map.values()) or 1.0
    category_breakdown = []
    for cat, val in sorted(category_map.items(), key=lambda x: x[1], reverse=True):
        category_breakdown.append({
            "category": cat,
            "amount": round(val, 2),
            "percentage": round(val / total_expense_sum * 100.0, 1),
            "color": CATEGORY_COLORS.get(cat, "#64748B"),
        })

    # 3. Payment Method breakdown
    payment_map = {}
    for t in all_txs:
        if t.get("type") == "expense":
            pm = t.get("payment_method", "Other")
            payment_map[pm] = payment_map.get(pm, 0.0) + float(t.get("amount", 0.0))

    payment_breakdown = [
        {"method": k, "amount": round(v, 2), "percentage": round(v / total_expense_sum * 100.0, 1)}
        for k, v in sorted(payment_map.items(), key=lambda x: x[1], reverse=True)
    ]

    # 4. Key Metrics
    total_spent_year = sum(m["expenses"] for m in monthly_data)
    total_income_year = sum(m["income"] for m in monthly_data)
    highest_expense_cat = category_breakdown[0] if category_breakdown else {"category": "None", "amount": 0}

    # Daily average this month
    this_month_txs = [t for t in year_txs if str(t.get("date", "")).startswith(current_month)]
    this_month_expenses = sum(t["amount"] for t in this_month_txs if t.get("type") == "expense")
    days_passed = max(1, now.day)
    avg_daily_spend = round(this_month_expenses / days_passed, 2)

    return Response({
        "yearly_trend": monthly_data,
        "category_breakdown": category_breakdown,
        "payment_breakdown": payment_breakdown,
        "highest_spending_category": highest_expense_cat,
        "avg_daily_spend": avg_daily_spend,
        "total_spent_year": round(total_spent_year, 2),
        "total_income_year": round(total_income_year, 2),
        "net_savings_year": round(total_income_year - total_spent_year, 2),
    })
