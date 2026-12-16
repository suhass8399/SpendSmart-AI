from datetime import datetime, timedelta
import re
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from api.db import get_db, serialize_doc

CATEGORY_COLORS = {
    "Housing & Rent": "#8B5CF6",    # Purple
    "Food & Dining": "#06B6D4",     # Cyan
    "Shopping": "#EC4899",          # Pink
    "Transportation": "#3B82F6",    # Blue
    "Utilities": "#10B981",         # Emerald
    "Entertainment": "#F59E0B",     # Amber
    "Healthcare": "#EF4444",        # Red
    "Education": "#6366F1",         # Indigo
    "Travel": "#14B8A6",            # Teal
    "Personal Care": "#84CC16",     # Lime
    "Salary": "#10B981",            # Green
    "Freelance": "#3B82F6",         # Blue
    "Investment": "#8B5CF6",        # Purple
    "Other Expense": "#94A3B8",     # Slate
    "Other Income": "#22C55E",      # Green
}

@api_view(["GET"])
@permission_classes([IsAuthenticated])
def dashboard_summary(request):
    db = get_db()
    user_id = request.user.id
    now = datetime.utcnow()
    current_month = now.strftime("%Y-%m")

    # 1. Total all-time income and expense
    all_txs = list(db.transactions.find({"user_id": user_id}))
    total_income_all = sum(t["amount"] for t in all_txs if t.get("type") == "income")
    total_expenses_all = sum(t["amount"] for t in all_txs if t.get("type") == "expense")
    total_balance = round(total_income_all - total_expenses_all, 2)

    # 2. Current month income and expense
    current_month_txs = [t for t in all_txs if str(t.get("date", "")).startswith(current_month)]
    current_income = sum(t["amount"] for t in current_month_txs if t.get("type") == "income")
    current_expenses = sum(t["amount"] for t in current_month_txs if t.get("type") == "expense")
    net_savings = round(current_income - current_expenses, 2)
    savings_rate = round((net_savings / current_income * 100.0) if current_income > 0 else 0.0, 1)

    # 3. Current month budget
    current_budgets = list(db.budgets.find({"user_id": user_id, "month": current_month}))
    total_budget_allocated = sum(float(b.get("allocated_amount", 0.0)) for b in current_budgets)
    remaining_budget = round(total_budget_allocated - current_expenses, 2)
    budget_utilization = round((current_expenses / total_budget_allocated * 100.0) if total_budget_allocated > 0 else 0.0, 1)

    # 4. Recent transactions (latest 8)
    recent_cursor = db.transactions.find({"user_id": user_id}).sort([("date", -1), ("created_at", -1)]).limit(8)
    recent_transactions = serialize_doc(list(recent_cursor))

    # 5. Category-wise expense breakdown for current month (or all-time if current month is sparse)
    target_expenses = [t for t in current_month_txs if t.get("type") == "expense"]
    if len(target_expenses) < 3:
        target_expenses = [t for t in all_txs if t.get("type") == "expense"]

    category_totals = {}
    for t in target_expenses:
        cat = t.get("category", "Other Expense")
        category_totals[cat] = category_totals.get(cat, 0.0) + float(t.get("amount", 0.0))

    sorted_categories = sorted(category_totals.items(), key=lambda x: x[1], reverse=True)
    total_cat_sum = sum(category_totals.values()) or 1.0

    category_breakdown = []
    for cat, val in sorted_categories:
        category_breakdown.append({
            "name": cat,
            "value": round(val, 2),
            "percentage": round(val / total_cat_sum * 100.0, 1),
            "color": CATEGORY_COLORS.get(cat, "#64748B"),
        })

    # 6. Monthly Spending & Income Trend (last 6 months)
    monthly_trends = []
    for i in range(5, -1, -1):
        # Calculate target month
        # Approximate 30 days jump per month
        m_date = now - timedelta(days=i * 30.5)
        m_str = m_date.strftime("%Y-%m")
        m_label = m_date.strftime("%b")

        m_txs = [t for t in all_txs if str(t.get("date", "")).startswith(m_str)]
        m_inc = sum(t["amount"] for t in m_txs if t.get("type") == "income")
        m_exp = sum(t["amount"] for t in m_txs if t.get("type") == "expense")

        monthly_trends.append({
            "month": m_label,
            "full_month": m_str,
            "income": round(m_inc, 2),
            "expenses": round(m_exp, 2),
            "savings": round(m_inc - m_exp, 2),
        })

    # 7. Day-to-Day Recent Expenses (last 7 days)
    day_to_day = []
    for i in range(6, -1, -1):
        d_date = now - timedelta(days=i)
        d_str = d_date.strftime("%Y-%m-%d")
        d_label = d_date.strftime("%a")

        d_txs = [t for t in all_txs if t.get("date") == d_str and t.get("type") == "expense"]
        d_exp = sum(t["amount"] for t in d_txs)
        day_to_day.append({
            "day": d_label,
            "date": d_str,
            "amount": round(d_exp, 2),
        })

    # 8. Pending tasks / alerts
    alerts = []
    if budget_utilization >= 100.0:
        alerts.append({
            "title": "Monthly Budget Exceeded",
            "message": f"You have reached {budget_utilization}% of your monthly limit.",
            "type": "danger"
        })
    elif budget_utilization >= 80.0:
        alerts.append({
            "title": "Budget Utilization High",
            "message": f"You are at {budget_utilization}% of your total budget.",
            "type": "warning"
        })

    # Check category overages
    for b in current_budgets:
        cat = b.get("category", "")
        alloc = float(b.get("allocated_amount", 0.0))
        cat_spent = category_totals.get(cat, 0.0)
        if alloc > 0 and cat_spent > alloc:
            alerts.append({
                "title": f"Over budget in {cat}",
                "message": f"Spent ${round(cat_spent, 2)} of ${round(alloc, 2)}",
                "type": "warning"
            })

    days_in_month = max(1, now.day)
    avg_daily_spend = round(current_expenses / days_in_month, 2)

    return Response({
        "metrics": {
            "total_balance": total_balance,
            "total_income": round(current_income, 2),
            "total_expenses": round(current_expenses, 2),
            "all_time_income": round(total_income_all, 2),
            "all_time_expenses": round(total_expenses_all, 2),
            "net_savings": net_savings,
            "savings_rate": savings_rate,
            "total_budget": round(total_budget_allocated, 2),
            "remaining_budget": remaining_budget,
            "budget_utilization": budget_utilization,
            "avg_daily_spend": avg_daily_spend,
            "currency": request.user.currency,
        },
        "monthly_spending_chart": monthly_trends,
        "category_expenses": category_breakdown,
        "day_to_day": day_to_day,
        "recent_transactions": recent_transactions,
        "alerts": alerts,
    })
