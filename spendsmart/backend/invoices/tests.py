from unittest.mock import patch
from django.contrib.auth import get_user_model
from django.test import TestCase
from rest_framework.test import APIClient
from .serializers import InvoiceSerializer
from .pdf_generator import build_invoice_pdf


class InvoiceCalculationAndPDFTests(TestCase):
    def setUp(self):
        User = get_user_model()
        self.user = User.objects.create_user(username="suhas", password="password123")
        self.client = APIClient()
        self.client.force_authenticate(user=self.user)

    def test_gst_discount_and_partial_payment_math(self):
        payload = {
            "invoice_number": "INV-2026-0001",
            "invoice_date": "2026-12-11",
            "due_date": "2026-12-25",
            "customer_name": "Acme Tech Pvt Ltd",
            "customer_email": "accounts@acmetech.in",
            "items": [
                {"name": "AI Consulting", "description": "Phase 1", "quantity": 2, "unit_price": 5000, "gst_rate": 18},
                {"name": "Cloud Setup", "description": "", "quantity": 1, "unit_price": 2000, "gst_rate": 12},
            ],
            "discount": 500,
            "amount_paid": 6000,
        }
        serializer = InvoiceSerializer(data=payload)
        self.assertTrue(serializer.is_valid(), serializer.errors)
        data = serializer.validated_data

        # Subtotal = (2*5000) + (1*2000) = 12000
        self.assertEqual(data["subtotal"], 12000.00)
        # GST = 1800 + 240 = 2040
        self.assertEqual(data["gst_amount"], 2040.00)
        # Grand Total = 12000 + 2040 - 500 = 13540
        self.assertEqual(data["grand_total"], 13540.00)
        # Remaining = 13540 - 6000 = 7540
        self.assertEqual(data["remaining_balance"], 7540.00)
        self.assertEqual(data["payment_status"], "Partially Paid")

    def test_pdf_generation_bytes(self):
        sample_invoice = {
            "invoice_number": "INV-2026-0002",
            "invoice_date": "2026-12-11",
            "due_date": "2026-12-20",
            "customer_name": "Kiran Rao",
            "customer_email": "kiran@example.com",
            "customer_phone": "+91 9876543210",
            "billing_address": "Yelahanka, Bengaluru",
            "items": [
                {"name": "Web Dashboard", "description": "UI + API", "quantity": 1, "unit_price": 10000, "gst_rate": 18, "total_amount": 11800}
            ],
            "subtotal": 10000.00,
            "gst_amount": 1800.00,
            "discount": 0.00,
            "grand_total": 11800.00,
            "amount_paid": 11800.00,
            "remaining_balance": 0.00,
            "payment_status": "Paid",
        }
        pdf_bytes = build_invoice_pdf(sample_invoice)
        self.assertTrue(pdf_bytes.startswith(b"%PDF"))
        self.assertGreater(len(pdf_bytes), 1000)
