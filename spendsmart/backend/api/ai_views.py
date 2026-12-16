import os
import logging
from datetime import datetime
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework import status
from api.db import get_db, serialize_doc

logger = logging.getLogger(__name__)

def generate_local_financial_insight(query, user_name, currency_symbol, total_income, total_expenses, net_savings, category_summary, budget_status, recent_transactions):
    """
    Fallback intelligent financial advisor that uses the user's actual MongoDB financial records
    when Gemini API key is not configured or offline.
    """
    if total_income == 0 and total_expenses == 0 and len(recent_transactions) == 0:
        return (
            f"Hello {user_name}! You currently have no recorded transactions or budgets "
            f"(**{currency_symbol}0** income, **{currency_symbol}0** expenses).\n\n"
            f"Add your first income or expense transaction so I can analyze your real financial records and provide accurate insights."
        )

    query_lower = query.lower()
    top_cat = category_summary[0] if category_summary else {"category": "None", "amount": 0}

    if "save" in query_lower or "saving" in query_lower or "cut" in query_lower:
        return (
            f"Hello {user_name}! Based on your recorded transactions, your highest spending area is "
            f"**{top_cat.get('category')}** ({currency_symbol}{top_cat.get('amount')}). "
            f"Your current net savings is {currency_symbol}{net_savings}.\n\n"
            f"- **Top Category**: {top_cat.get('category')} ({currency_symbol}{top_cat.get('amount')})\n"
            f"- **Total Income**: {currency_symbol}{round(total_income, 2)} | **Total Expenses**: {currency_symbol}{round(total_expenses, 2)}"
        )
    elif "budget" in query_lower:
        if not budget_status:
            return "You have not set any budgets for this month yet. Visit the **Budgets** page to create category limits."
        exceeded = [b for b in budget_status if b.get("status") == "exceeded"]
        warning = [b for b in budget_status if b.get("status") == "warning"]
        summary_msg = f"You have {len(budget_status)} active budget categories for this month.\n\n"
        if exceeded:
            summary_msg += f"- ⚠️ **Exceeded Categories**: {', '.join([b.get('category') for b in exceeded])}\n"
        if warning:
            summary_msg += f"- ⚡ **Approaching Limit (80%+)**: {', '.join([b.get('category') for b in warning])}\n"
        if not exceeded and not warning:
            summary_msg += "✅ All of your budget categories are currently within their target limits."
        return summary_msg
    elif "summary" in query_lower or "overview" in query_lower or "month" in query_lower:
        return (
            f"📊 **Financial Summary for {user_name}**:\n\n"
            f"- **Total Income**: {currency_symbol}{round(total_income, 2)}\n"
            f"- **Total Expenses**: {currency_symbol}{round(total_expenses, 2)}\n"
            f"- **Net Balance/Savings**: {currency_symbol}{round(net_savings, 2)}\n"
            f"- **Top Spending Category**: {top_cat.get('category')} ({currency_symbol}{top_cat.get('amount')})\n"
            f"- **Recent Transactions Count**: {len(recent_transactions)}"
        )
    else:
        return (
            f"Hello {user_name}! Here is a snapshot of your recorded financial data:\n\n"
            f"- Current Income: **{currency_symbol}{round(total_income, 2)}** | Total Expenses: **{currency_symbol}{round(total_expenses, 2)}** | Net Savings: **{currency_symbol}{round(net_savings, 2)}**\n"
            f"- Top Category: **{top_cat.get('category')}** ({currency_symbol}{top_cat.get('amount')})\n\n"
            f"Ask me specific questions about your recorded transactions, budgets, or monthly summary."
        )


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def ask_ai_assistant(request):
    """
    Chat endpoint for Google Gemini API integration.
    Feeds authentic, authorized user financial data directly into prompt context.
    """
    db = get_db()
    user = request.user
    user_id = user.id
    query = request.data.get("message", "").strip()

    if not query:
        return Response({"error": "Message is required."}, status=status.HTTP_400_BAD_REQUEST)

    # 1. Gather authenticated user's authorized financial context
    now = datetime.utcnow()
    current_month = now.strftime("%Y-%m")

    all_txs = list(db.transactions.find({"user_id": user_id}))
    current_month_txs = [t for t in all_txs if str(t.get("date", "")).startswith(current_month)]

    total_income = sum(t["amount"] for t in current_month_txs if t.get("type") == "income")
    total_expenses = sum(t["amount"] for t in current_month_txs if t.get("type") == "expense")
    net_savings = round(total_income - total_expenses, 2)

    # Category summary
    cat_totals = {}
    for t in current_month_txs:
        if t.get("type") == "expense":
            c = t.get("category", "Other")
            cat_totals[c] = cat_totals.get(c, 0.0) + float(t.get("amount", 0.0))

    cat_summary_list = [{"category": k, "amount": round(v, 2)} for k, v in sorted(cat_totals.items(), key=lambda x: x[1], reverse=True)]

    # Budgets
    budgets = list(db.budgets.find({"user_id": user_id, "month": current_month}))
    budget_status = []
    for b in budgets:
        cat = b.get("category")
        alloc = float(b.get("allocated_amount", 0.0))
        spent = cat_totals.get(cat, 0.0)
        pct = (spent / alloc * 100.0) if alloc > 0 else 0
        budget_status.append({
            "category": cat,
            "allocated": alloc,
            "spent": spent,
            "pct": round(pct, 1),
            "status": "exceeded" if pct >= 100 else ("warning" if pct >= 80 else "safe")
        })

    # Recent transactions
    recent = list(db.transactions.find({"user_id": user_id}).sort("date", -1).limit(6))
    recent_simplified = [{"title": t.get("title"), "amount": t.get("amount"), "category": t.get("category"), "date": t.get("date"), "type": t.get("type")} for t in recent]

    # 2. Call Gemini API if key is present
    gemini_key = os.getenv("GEMINI_API_KEY", "").strip()
    ai_response = ""
    provider = "gemini"

    currency_symbol = {"EUR": "€", "GBP": "£", "INR": "₹"}.get(user.currency, "$")

    if gemini_key and gemini_key != "your_gemini_api_key_here":
        try:
            from google import genai
            client = genai.Client(api_key=gemini_key)

            system_context = f"""
You are SpendSmart 2.0 AI, an elite personal finance management assistant and financial analyst.
You are assisting {user.full_name or user.username}.
Their chosen currency is {user.currency}.

AUTHENTICATED USER'S CURRENT FINANCIAL DATA:
- Current Month ({current_month}):
  * Total Income: {user.currency} {total_income}
  * Total Expenses: {user.currency} {total_expenses}
  * Net Savings: {user.currency} {net_savings}
- Category Expenses: {cat_summary_list}
- Budget Status: {budget_status}
- Recent Transactions: {recent_simplified}

INSTRUCTIONS:
1. Provide accurate, empathetic, and actionable financial advice strictly based on their real financial numbers.
2. If there are no transactions or budgets yet, clearly state that they have ₹0 / 0 recorded transactions and invite them to add their first transaction without fabricating numbers.
3. Keep answers structured, professional, well-formatted in markdown, and concise.
"""
            full_prompt = f"{system_context}\n\nUSER QUESTION: {query}"
            resp = client.models.generate_content(
                model="gemini-2.5-flash",
                contents=full_prompt
            )
            ai_response = resp.text
        except Exception as e:
            logger.warning(f"Gemini API call error: {e}. Falling back to internal financial intelligence engine.")
            ai_response = generate_local_financial_insight(
                query, user.full_name or user.username, currency_symbol, total_income, total_expenses, net_savings,
                cat_summary_list, budget_status, recent_simplified
            )
            provider = "local_intelligence"
    else:
        ai_response = generate_local_financial_insight(
            query, user.full_name or user.username, currency_symbol, total_income, total_expenses, net_savings,
            cat_summary_list, budget_status, recent_simplified
        )
        provider = "local_intelligence"

    # 3. Store AI interaction history in MongoDB
    interaction_doc = {
        "user_id": user_id,
        "query": query,
        "response": ai_response,
        "provider": provider,
        "created_at": datetime.utcnow(),
    }
    db.ai_interactions.insert_one(interaction_doc)

    return Response({
        "response": ai_response,
        "provider": provider,
        "created_at": datetime.utcnow().isoformat(),
    })


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def get_ai_history(request):
    """
    Retrieves previous AI chat interaction history for the user.
    """
    db = get_db()
    user_id = request.user.id
    cursor = db.ai_interactions.find({"user_id": user_id}).sort("created_at", -1).limit(20)
    history = list(cursor)
    history.reverse()  # chronological order for chat view
    return Response({"history": serialize_doc(history)})
