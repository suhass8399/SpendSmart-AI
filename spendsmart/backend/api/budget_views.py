from datetime import datetime
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework import status
from bson import ObjectId
import re

from api.db import get_db, serialize_doc, to_object_id

@api_view(["GET", "POST"])
@permission_classes([IsAuthenticated])
def budget_list_create(request):
    db = get_db()
    user_id = request.user.id

    if request.method == "GET":
        month = request.GET.get("month", "").strip() or datetime.utcnow().strftime("%Y-%m")

        # Fetch all budgets for this month
        budget_cursor = db.budgets.find({"user_id": user_id, "month": month}).sort("category", 1)
        budgets = list(budget_cursor)

        # Aggregate actual expenses per category for this month
        # Match user, expense type, and month
        expense_pipeline = [
            {
                "$match": {
                    "user_id": user_id,
                    "type": "expense",
                    "date": {"$regex": f"^{re.escape(month)}"}
                }
            },
            {
                "$group": {
                    "_id": "$category",
                    "total_spent": {"$sum": "$amount"}
                }
            }
        ]

        spent_by_category = {}
        total_spent_all = 0.0

        for record in db.transactions.aggregate(expense_pipeline):
            cat = record["_id"]
            amt = round(record["total_spent"], 2)
            spent_by_category[cat] = amt
            total_spent_all += amt

        total_budget_all = 0.0
        budget_items = []

        for b in budgets:
            cat = b.get("category", "")
            allocated = round(float(b.get("allocated_amount", 0.0)), 2)
            spent = round(spent_by_category.get(cat, 0.0), 2)
            remaining = round(allocated - spent, 2)
            pct = round((spent / allocated * 100.0) if allocated > 0 else 0.0, 1)

            if pct >= 100.0:
                b_status = "exceeded"
            elif pct >= 80.0:
                b_status = "warning"
            else:
                b_status = "safe"

            total_budget_all += allocated

            b_doc = serialize_doc(b)
            b_doc["spent_amount"] = spent
            b_doc["remaining_amount"] = remaining
            b_doc["percentage_used"] = pct
            b_doc["status"] = b_status
            budget_items.append(b_doc)

        total_budget_all = round(total_budget_all, 2)
        total_spent_all = round(total_spent_all, 2)
        total_remaining = round(total_budget_all - total_spent_all, 2)
        overall_pct = round((total_spent_all / total_budget_all * 100.0) if total_budget_all > 0 else 0.0, 1)

        return Response({
            "month": month,
            "budgets": budget_items,
            "summary": {
                "total_budget": total_budget_all,
                "total_spent": total_spent_all,
                "remaining_budget": total_remaining,
                "overall_percentage": overall_pct,
                "status": "exceeded" if overall_pct >= 100.0 else ("warning" if overall_pct >= 80.0 else "safe"),
            }
        })

    elif request.method == "POST":
        data = request.data
        category = data.get("category", "").strip()
        amount_raw = data.get("allocated_amount")
        month = data.get("month", "").strip() or datetime.utcnow().strftime("%Y-%m")

        if not category:
            return Response({"error": "Category is required."}, status=status.HTTP_400_BAD_REQUEST)

        try:
            allocated = float(amount_raw)
            if allocated <= 0:
                return Response({"error": "Budget amount must be greater than 0."}, status=status.HTTP_400_BAD_REQUEST)
        except (ValueError, TypeError):
            return Response({"error": "A valid numeric amount is required."}, status=status.HTTP_400_BAD_REQUEST)

        doc = {
            "user_id": user_id,
            "category": category,
            "month": month,
            "allocated_amount": round(allocated, 2),
            "updated_at": datetime.utcnow(),
        }

        db.budgets.update_one(
            {"user_id": user_id, "category": category, "month": month},
            {"$set": doc, "$setOnInsert": {"created_at": datetime.utcnow()}},
            upsert=True
        )

        saved = db.budgets.find_one({"user_id": user_id, "category": category, "month": month})
        return Response({
            "message": "Budget set successfully",
            "budget": serialize_doc(saved),
        }, status=status.HTTP_201_CREATED)


@api_view(["PUT", "DELETE"])
@permission_classes([IsAuthenticated])
def budget_detail(request, pk):
    db = get_db()
    user_id = request.user.id
    obj_id = to_object_id(pk)

    if not obj_id:
        return Response({"error": "Invalid budget ID."}, status=status.HTTP_400_BAD_REQUEST)

    existing = db.budgets.find_one({"_id": obj_id, "user_id": user_id})
    if not existing:
        return Response({"error": "Budget not found."}, status=status.HTTP_404_NOT_FOUND)

    if request.method == "PUT":
        data = request.data
        updates = {"updated_at": datetime.utcnow()}

        if "allocated_amount" in data:
            try:
                amt = float(data["allocated_amount"])
                if amt <= 0:
                    return Response({"error": "Allocated amount must be > 0."}, status=status.HTTP_400_BAD_REQUEST)
                updates["allocated_amount"] = round(amt, 2)
            except (ValueError, TypeError):
                return Response({"error": "Valid numeric amount required."}, status=status.HTTP_400_BAD_REQUEST)

        if "category" in data and data["category"].strip():
            updates["category"] = data["category"].strip()

        db.budgets.update_one({"_id": obj_id}, {"$set": updates})
        updated_doc = db.budgets.find_one({"_id": obj_id})
        return Response({
            "message": "Budget updated successfully",
            "budget": serialize_doc(updated_doc),
        })

    elif request.method == "DELETE":
        db.budgets.delete_one({"_id": obj_id, "user_id": user_id})
        return Response({"message": "Budget deleted successfully."}, status=status.HTTP_200_OK)


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def budget_history(request):
    """
    Returns monthly budget vs actual spent history for the past 6 months.
    """
    db = get_db()
    user_id = request.user.id

    # Find distinct months from budgets
    budget_months = db.budgets.distinct("month", {"user_id": user_id})
    if not budget_months:
        return Response({"history": []})

    budget_months = sorted(budget_months, reverse=True)[:6]
    history = []

    for m in budget_months:
        # Sum budgets
        budgets = list(db.budgets.find({"user_id": user_id, "month": m}))
        total_budget = sum(float(b.get("allocated_amount", 0.0)) for b in budgets)

        # Sum spent
        txs = list(db.transactions.find({
            "user_id": user_id,
            "type": "expense",
            "date": {"$regex": f"^{re.escape(m)}"}
        }))
        total_spent = sum(float(t.get("amount", 0.0)) for t in txs)

        pct = round((total_spent / total_budget * 100.0) if total_budget > 0 else 0.0, 1)
        history.append({
            "month": m,
            "total_budget": round(total_budget, 2),
            "total_spent": round(total_spent, 2),
            "remaining": round(total_budget - total_spent, 2),
            "utilization": pct,
            "status": "exceeded" if pct >= 100.0 else ("warning" if pct >= 80.0 else "safe"),
        })

    return Response({"history": history})
