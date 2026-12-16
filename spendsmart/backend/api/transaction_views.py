from datetime import datetime
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework import status
from bson import ObjectId
import re

from api.db import get_db, serialize_doc, to_object_id

STANDARD_CATEGORIES = {
    "income": [
        "Salary",
        "Freelance",
        "Investment",
        "Business",
        "Bonus",
        "Rental Income",
        "Other Income",
    ],
    "expense": [
        "Food & Dining",
        "Housing & Rent",
        "Shopping",
        "Transportation",
        "Entertainment",
        "Utilities",
        "Healthcare",
        "Education",
        "Travel",
        "Personal Care",
        "Other Expense",
    ]
}

PAYMENT_METHODS = [
    "Credit Card",
    "Debit Card",
    "Cash",
    "Bank Transfer",
    "UPI",
    "Crypto",
    "Other",
]


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def get_categories(request):
    return Response({
        "categories": STANDARD_CATEGORIES,
        "payment_methods": PAYMENT_METHODS,
    })


@api_view(["GET", "POST"])
@permission_classes([IsAuthenticated])
def transaction_list_create(request):
    db = get_db()
    user_id = request.user.id

    if request.method == "GET":
        query = {"user_id": user_id}

        # Search filter
        search = request.GET.get("search", "").strip()
        if search:
            regex = re.compile(re.escape(search), re.IGNORECASE)
            query["$or"] = [
                {"title": regex},
                {"description": regex},
                {"category": regex},
            ]

        # Category filter
        category = request.GET.get("category", "").strip()
        if category and category != "all":
            query["category"] = category

        # Type filter (income / expense)
        t_type = request.GET.get("type", "").strip()
        if t_type and t_type != "all":
            query["type"] = t_type

        # Payment method filter
        payment_method = request.GET.get("payment_method", "").strip()
        if payment_method and payment_method != "all":
            query["payment_method"] = payment_method

        # Date range
        start_date = request.GET.get("start_date", "").strip()
        end_date = request.GET.get("end_date", "").strip()
        if start_date or end_date:
            date_filter = {}
            if start_date:
                date_filter["$gte"] = start_date
            if end_date:
                date_filter["$lte"] = end_date
            query["date"] = date_filter

        # Month filter (e.g. "2026-11")
        month = request.GET.get("month", "").strip()
        if month:
            query["date"] = {"$regex": f"^{re.escape(month)}"}

        # Sorting
        sort_by = request.GET.get("sort_by", "date")
        sort_order = -1 if request.GET.get("sort_order", "desc") == "desc" else 1

        sort_field = "date"
        if sort_by == "amount":
            sort_field = "amount"
        elif sort_by == "title":
            sort_field = "title"

        # Pagination
        try:
            page = max(1, int(request.GET.get("page", 1)))
            limit = max(1, min(100, int(request.GET.get("limit", 20))))
        except ValueError:
            page, limit = 1, 20

        skip = (page - 1) * limit
        total_count = db.transactions.count_documents(query)

        cursor = db.transactions.find(query).sort([(sort_field, sort_order), ("created_at", -1)]).skip(skip).limit(limit)
        transactions = serialize_doc(list(cursor))

        return Response({
            "transactions": transactions,
            "pagination": {
                "total": total_count,
                "page": page,
                "limit": limit,
                "pages": (total_count + limit - 1) // limit if limit else 1,
            }
        })

    elif request.method == "POST":
        data = request.data
        title = data.get("title", "").strip()
        amount_raw = data.get("amount")
        t_type = data.get("type", "expense").lower()
        category = data.get("category", "Other Expense").strip()
        payment_method = data.get("payment_method", "Credit Card").strip()
        date_str = data.get("date", "").strip() or datetime.utcnow().strftime("%Y-%m-%d")
        description = data.get("description", "").strip()

        if not title:
            return Response({"error": "Transaction title is required."}, status=status.HTTP_400_BAD_REQUEST)

        try:
            amount = float(amount_raw)
            if amount <= 0:
                return Response({"error": "Amount must be greater than 0."}, status=status.HTTP_400_BAD_REQUEST)
        except (ValueError, TypeError):
            return Response({"error": "A valid numeric amount is required."}, status=status.HTTP_400_BAD_REQUEST)

        if t_type not in ["income", "expense"]:
            return Response({"error": "Type must be 'income' or 'expense'."}, status=status.HTTP_400_BAD_REQUEST)

        doc = {
            "user_id": user_id,
            "title": title,
            "amount": round(amount, 2),
            "type": t_type,
            "category": category,
            "payment_method": payment_method,
            "date": date_str,
            "description": description or title,
            "created_at": datetime.utcnow(),
            "updated_at": datetime.utcnow(),
        }

        result = db.transactions.insert_one(doc)
        doc["_id"] = result.inserted_id

        return Response({
            "message": "Transaction added successfully",
            "transaction": serialize_doc(doc),
        }, status=status.HTTP_201_CREATED)


@api_view(["GET", "PUT", "DELETE"])
@permission_classes([IsAuthenticated])
def transaction_detail(request, pk):
    db = get_db()
    user_id = request.user.id
    obj_id = to_object_id(pk)

    if not obj_id:
        return Response({"error": "Invalid transaction ID."}, status=status.HTTP_400_BAD_REQUEST)

    existing = db.transactions.find_one({"_id": obj_id, "user_id": user_id})
    if not existing:
        return Response({"error": "Transaction not found."}, status=status.HTTP_404_NOT_FOUND)

    if request.method == "GET":
        return Response({"transaction": serialize_doc(existing)})

    elif request.method == "PUT":
        data = request.data
        updates = {"updated_at": datetime.utcnow()}

        if "title" in data and data["title"].strip():
            updates["title"] = data["title"].strip()
        if "amount" in data:
            try:
                amt = float(data["amount"])
                if amt <= 0:
                    return Response({"error": "Amount must be greater than 0."}, status=status.HTTP_400_BAD_REQUEST)
                updates["amount"] = round(amt, 2)
            except (ValueError, TypeError):
                return Response({"error": "Valid numeric amount required."}, status=status.HTTP_400_BAD_REQUEST)
        if "type" in data and data["type"] in ["income", "expense"]:
            updates["type"] = data["type"]
        if "category" in data and data["category"].strip():
            updates["category"] = data["category"].strip()
        if "payment_method" in data and data["payment_method"].strip():
            updates["payment_method"] = data["payment_method"].strip()
        if "date" in data and data["date"].strip():
            updates["date"] = data["date"].strip()
        if "description" in data:
            updates["description"] = data["description"].strip()

        db.transactions.update_one({"_id": obj_id}, {"$set": updates})
        updated_doc = db.transactions.find_one({"_id": obj_id})
        return Response({
            "message": "Transaction updated successfully",
            "transaction": serialize_doc(updated_doc),
        })

    elif request.method == "DELETE":
        db.transactions.delete_one({"_id": obj_id, "user_id": user_id})
        return Response({"message": "Transaction deleted successfully."}, status=status.HTTP_200_OK)
