from datetime import datetime, timezone
from bson import ObjectId
from bson.errors import InvalidId
from django.http import HttpResponse
from pymongo.errors import DuplicateKeyError
from rest_framework import status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from .db import get_invoices_collection
from .serializers import InvoiceSerializer
from .pdf_generator import build_invoice_pdf


def _generate_next_invoice_number(col, user_id: str) -> str:
    year = datetime.now(timezone.utc).year
    prefix = f"INV-{year}-"
    latest = col.find_one(
        {"user_id": user_id, "invoice_number": {"$regex": f"^{prefix}"}},
        sort=[("invoice_number", -1)],
    )
    next_seq = 1
    if latest and "invoice_number" in latest:
        try:
            next_seq = int(latest["invoice_number"].split("-")[-1]) + 1
        except (ValueError, IndexError):
            next_seq = col.count_documents({"user_id": user_id}) + 1
    return f"{prefix}{next_seq:04d}"


def _serialize_doc(doc: dict) -> dict:
    doc["id"] = str(doc.pop("_id"))
    doc.pop("user_id", None)
    return doc


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def next_invoice_number(request):
    col = get_invoices_collection()
    user_id = str(request.user.id)
    return Response({"invoice_number": _generate_next_invoice_number(col, user_id)})


@api_view(["GET", "POST"])
@permission_classes([IsAuthenticated])
def invoice_list_create(request):
    col = get_invoices_collection()
    user_id = str(request.user.id)

    if request.method == "GET":
        query = {"user_id": user_id}
        status_filter = request.query_params.get("status")
        search = request.query_params.get("search", "").strip()

        if status_filter and status_filter != "All":
            query["payment_status"] = status_filter

        if search:
            query["$or"] = [
                {"invoice_number": {"$regex": search, "$options": "i"}},
                {"customer_name": {"$regex": search, "$options": "i"}},
                {"customer_email": {"$regex": search, "$options": "i"}},
            ]

        docs = list(col.find(query).sort("created_at", -1))
        return Response([_serialize_doc(d) for d in docs], status=status.HTTP_200_OK)

    serializer = InvoiceSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    v = serializer.validated_data

    inv_num = (v.get("invoice_number") or "").strip() or _generate_next_invoice_number(col, user_id)
    now_iso = datetime.now(timezone.utc).isoformat()

    document = {
        "user_id": user_id,
        "invoice_number": inv_num,
        "invoice_date": v["invoice_date"].isoformat(),
        "due_date": v["due_date"].isoformat(),
        "customer_name": v["customer_name"].strip(),
        "customer_email": v.get("customer_email", "").strip(),
        "customer_phone": v.get("customer_phone", "").strip(),
        "billing_address": v.get("billing_address", "").strip(),
        "business_name": v.get("business_name", "SpendSmart Financial Services").strip(),
        "business_gstin": v.get("business_gstin", "").strip(),
        "business_address": v.get("business_address", "Bengaluru, Karnataka, India").strip(),
        "items": v["computed_items"],
        "subtotal": v["subtotal"],
        "gst_amount": v["gst_amount"],
        "discount": v["discount_val"],
        "grand_total": v["grand_total"],
        "amount_paid": v["amount_paid_val"],
        "remaining_balance": v["remaining_balance"],
        "payment_status": v["payment_status"],
        "notes": v.get("notes", "").strip(),
        "created_at": now_iso,
        "updated_at": now_iso,
    }

    try:
        result = col.insert_one(document)
    except DuplicateKeyError:
        return Response(
            {"invoice_number": ["An invoice with this number already exists."]},
            status=status.HTTP_400_BAD_REQUEST,
        )

    document["_id"] = result.inserted_id
    return Response(_serialize_doc(document), status=status.HTTP_201_CREATED)


@api_view(["GET", "PUT", "DELETE"])
@permission_classes([IsAuthenticated])
def invoice_detail(request, invoice_id: str):
    try:
        oid = ObjectId(invoice_id)
    except InvalidId:
        return Response({"detail": "Invalid invoice ID."}, status=status.HTTP_400_BAD_REQUEST)

    col = get_invoices_collection()
    user_id = str(request.user.id)
    existing = col.find_one({"_id": oid, "user_id": user_id})

    if not existing:
        return Response({"detail": "Invoice not found."}, status=status.HTTP_404_NOT_FOUND)

    if request.method == "GET":
        return Response(_serialize_doc(existing), status=status.HTTP_200_OK)

    if request.method == "DELETE":
        col.delete_one({"_id": oid, "user_id": user_id})
        return Response(status=status.HTTP_204_NO_CONTENT)

    serializer = InvoiceSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    v = serializer.validated_data

    inv_num = (v.get("invoice_number") or existing["invoice_number"]).strip()
    update_fields = {
        "invoice_number": inv_num,
        "invoice_date": v["invoice_date"].isoformat(),
        "due_date": v["due_date"].isoformat(),
        "customer_name": v["customer_name"].strip(),
        "customer_email": v.get("customer_email", "").strip(),
        "customer_phone": v.get("customer_phone", "").strip(),
        "billing_address": v.get("billing_address", "").strip(),
        "business_name": v.get("business_name", existing.get("business_name", "SpendSmart Financial Services")).strip(),
        "business_gstin": v.get("business_gstin", existing.get("business_gstin", "")).strip(),
        "business_address": v.get("business_address", existing.get("business_address", "")).strip(),
        "items": v["computed_items"],
        "subtotal": v["subtotal"],
        "gst_amount": v["gst_amount"],
        "discount": v["discount_val"],
        "grand_total": v["grand_total"],
        "amount_paid": v["amount_paid_val"],
        "remaining_balance": v["remaining_balance"],
        "payment_status": v["payment_status"],
        "notes": v.get("notes", "").strip(),
        "updated_at": datetime.now(timezone.utc).isoformat(),
    }

    try:
        col.update_one({"_id": oid, "user_id": user_id}, {"$set": update_fields})
    except DuplicateKeyError:
        return Response(
            {"invoice_number": ["An invoice with this number already exists."]},
            status=status.HTTP_400_BAD_REQUEST,
        )

    updated = col.find_one({"_id": oid, "user_id": user_id})
    return Response(_serialize_doc(updated), status=status.HTTP_200_OK)


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def invoice_pdf_download(request, invoice_id: str):
    try:
        oid = ObjectId(invoice_id)
    except InvalidId:
        return Response({"detail": "Invalid invoice ID."}, status=status.HTTP_400_BAD_REQUEST)

    col = get_invoices_collection()
    user_id = str(request.user.id)
    invoice = col.find_one({"_id": oid, "user_id": user_id})

    if not invoice:
        return Response({"detail": "Invoice not found."}, status=status.HTTP_404_NOT_FOUND)

    pdf_bytes = build_invoice_pdf(invoice)
    filename = f"{invoice.get('invoice_number', 'invoice')}.pdf"
    response = HttpResponse(pdf_bytes, content_type="application/pdf")
    response["Content-Disposition"] = f'attachment; filename="{filename}"'
    return response
