from decimal import Decimal, ROUND_HALF_UP
from rest_framework import serializers


def _q2(val: Decimal) -> float:
    return float(val.quantize(Decimal("0.01"), rounding=ROUND_HALF_UP))


class InvoiceItemSerializer(serializers.Serializer):
    name = serializers.CharField(max_length=200, allow_blank=False)
    description = serializers.CharField(max_length=500, required=False, allow_blank=True, default="")
    quantity = serializers.DecimalField(max_digits=12, decimal_places=2, min_value=Decimal("0.01"))
    unit_price = serializers.DecimalField(max_digits=14, decimal_places=2, min_value=Decimal("0.00"))
    gst_rate = serializers.DecimalField(max_digits=5, decimal_places=2, min_value=Decimal("0.00"), max_value=Decimal("100.00"), default=Decimal("18.00"))


class InvoiceSerializer(serializers.Serializer):
    id = serializers.CharField(read_only=True)
    invoice_number = serializers.CharField(max_length=50, required=False, allow_blank=True)
    invoice_date = serializers.DateField()
    due_date = serializers.DateField()

    customer_name = serializers.CharField(max_length=200, allow_blank=False)
    customer_email = serializers.EmailField(required=False, allow_blank=True, default="")
    customer_phone = serializers.CharField(max_length=30, required=False, allow_blank=True, default="")
    billing_address = serializers.CharField(max_length=1000, required=False, allow_blank=True, default="")

    business_name = serializers.CharField(max_length=200, required=False, default="SpendSmart Financial Services")
    business_gstin = serializers.CharField(max_length=30, required=False, allow_blank=True, default="")
    business_address = serializers.CharField(max_length=500, required=False, allow_blank=True, default="Bengaluru, Karnataka, India")

    items = InvoiceItemSerializer(many=True, min_length=1)

    discount = serializers.DecimalField(max_digits=14, decimal_places=2, min_value=Decimal("0.00"), default=Decimal("0.00"))
    amount_paid = serializers.DecimalField(max_digits=14, decimal_places=2, min_value=Decimal("0.00"), default=Decimal("0.00"))
    notes = serializers.CharField(max_length=1000, required=False, allow_blank=True, default="")

    def validate(self, attrs):
        if attrs["due_date"] < attrs["invoice_date"]:
            raise serializers.ValidationError({"due_date": "Due date cannot be earlier than invoice date."})

        subtotal = Decimal("0.00")
        gst_total = Decimal("0.00")
        computed_items = []

        for item in attrs["items"]:
            qty = Decimal(str(item["quantity"]))
            price = Decimal(str(item["unit_price"]))
            gst_pct = Decimal(str(item.get("gst_rate", "0")))

            base_amount = qty * price
            item_gst = (base_amount * gst_pct) / Decimal("100")
            line_total = base_amount + item_gst

            subtotal += base_amount
            gst_total += item_gst

            computed_items.append({
                "name": item["name"].strip(),
                "description": item.get("description", "").strip(),
                "quantity": _q2(qty),
                "unit_price": _q2(price),
                "gst_rate": _q2(gst_pct),
                "base_amount": _q2(base_amount),
                "gst_amount": _q2(item_gst),
                "total_amount": _q2(line_total),
            })

        discount = Decimal(str(attrs.get("discount", "0")))
        pre_discount_total = subtotal + gst_total
        if discount > pre_discount_total:
            raise serializers.ValidationError({"discount": "Discount cannot exceed total amount."})

        grand_total = pre_discount_total - discount
        amount_paid = Decimal(str(attrs.get("amount_paid", "0")))
        if amount_paid > grand_total:
            raise serializers.ValidationError({"amount_paid": "Amount paid cannot exceed grand total."})

        remaining_balance = grand_total - amount_paid

        if remaining_balance <= Decimal("0.00") and grand_total > Decimal("0.00"):
            payment_status = "Paid"
        elif amount_paid > Decimal("0.00"):
            payment_status = "Partially Paid"
        else:
            payment_status = "Pending"

        attrs["computed_items"] = computed_items
        attrs["subtotal"] = _q2(subtotal)
        attrs["gst_amount"] = _q2(gst_total)
        attrs["discount_val"] = _q2(discount)
        attrs["grand_total"] = _q2(grand_total)
        attrs["amount_paid_val"] = _q2(amount_paid)
        attrs["remaining_balance"] = _q2(remaining_balance)
        attrs["payment_status"] = payment_status
        return attrs
