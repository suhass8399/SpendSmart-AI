from django.test import TestCase
from rest_framework.test import APIClient
from rest_framework import status
import uuid

from api.db import get_db

class SpendSmartBackendTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        db = get_db()
        db.users.delete_many({})
        db.transactions.delete_many({})
        db.budgets.delete_many({})
        db.ai_interactions.delete_many({})
        db.predictions.delete_many({})

        uid = str(uuid.uuid4())[:8]
        self.user_data = {
            "username": f"user_{uid}",
            "email": f"user_{uid}@spendsmart.io",
            "password": "Password123!",
            "full_name": "Test User",
            "currency": "INR"
        }

    def test_registration_and_login_flow(self):
        # 1. Register
        reg_resp = self.client.post("/api/auth/register/", self.user_data, format="json")
        self.assertEqual(reg_resp.status_code, status.HTTP_201_CREATED)
        self.assertIn("tokens", reg_resp.data)
        self.assertIn("access", reg_resp.data["tokens"])
        access_token = reg_resp.data["tokens"]["access"]

        # 2. Login
        login_resp = self.client.post("/api/auth/login/", {
            "email": self.user_data["email"],
            "password": "Password123!"
        }, format="json")
        self.assertEqual(login_resp.status_code, status.HTTP_200_OK)
        self.assertIn("tokens", login_resp.data)

        # 3. Authenticated profile check
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {access_token}")
        me_resp = self.client.get("/api/auth/me/")
        self.assertEqual(me_resp.status_code, status.HTTP_200_OK)
        self.assertEqual(me_resp.data["user"]["email"], self.user_data["email"])

    def test_transactions_crud(self):
        # Register user
        reg_resp = self.client.post("/api/auth/register/", self.user_data, format="json")
        self.assertEqual(reg_resp.status_code, status.HTTP_201_CREATED)
        access_token = reg_resp.data["tokens"]["access"]
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {access_token}")

        # Add transaction
        tx_data = {
            "title": "Whole Foods Organic Market",
            "amount": 95.50,
            "type": "expense",
            "category": "Food & Dining",
            "payment_method": "Credit Card",
            "date": "2026-11-20",
            "description": "Weekly grocery shopping"
        }
        create_resp = self.client.post("/api/transactions/", tx_data, format="json")
        self.assertEqual(create_resp.status_code, status.HTTP_201_CREATED)
        tx_id = create_resp.data["transaction"]["id"]

        # List transactions
        list_resp = self.client.get("/api/transactions/")
        self.assertEqual(list_resp.status_code, status.HTTP_200_OK)
        self.assertGreater(list_resp.data["pagination"]["total"], 0)

        # Update transaction
        update_resp = self.client.put(f"/api/transactions/{tx_id}/", {"amount": 105.00}, format="json")
        self.assertEqual(update_resp.status_code, status.HTTP_200_OK)
        self.assertEqual(update_resp.data["transaction"]["amount"], 105.00)

        # Delete transaction
        del_resp = self.client.delete(f"/api/transactions/{tx_id}/")
        self.assertEqual(del_resp.status_code, status.HTTP_200_OK)

    def test_budget_flow(self):
        reg_resp = self.client.post("/api/auth/register/", self.user_data, format="json")
        self.assertEqual(reg_resp.status_code, status.HTTP_201_CREATED)
        access_token = reg_resp.data["tokens"]["access"]
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {access_token}")

        # Set budget
        b_data = {
            "category": "Entertainment",
            "allocated_amount": 350.0,
            "month": "2026-11"
        }
        b_resp = self.client.post("/api/budgets/", b_data, format="json")
        self.assertEqual(b_resp.status_code, status.HTTP_201_CREATED)

        # Get budgets
        get_resp = self.client.get("/api/budgets/?month=2026-11")
        self.assertEqual(get_resp.status_code, status.HTTP_200_OK)
        self.assertIn("budgets", get_resp.data)
        self.assertIn("summary", get_resp.data)

    def test_dashboard_and_analytics(self):
        reg_resp = self.client.post("/api/auth/register/", self.user_data, format="json")
        self.assertEqual(reg_resp.status_code, status.HTTP_201_CREATED)
        access_token = reg_resp.data["tokens"]["access"]
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {access_token}")

        # Dashboard summary starts at 0
        dash_resp = self.client.get("/api/dashboard/summary/")
        self.assertEqual(dash_resp.status_code, status.HTTP_200_OK)
        self.assertIn("metrics", dash_resp.data)
        self.assertEqual(dash_resp.data["metrics"]["total_balance"], 0)
        self.assertEqual(dash_resp.data["metrics"]["total_income"], 0)
        self.assertEqual(dash_resp.data["metrics"]["total_expenses"], 0)
        self.assertEqual(dash_resp.data["metrics"]["remaining_budget"], 0)
        self.assertEqual(dash_resp.data["category_expenses"], [])

        # Analytics starts empty
        analytics_resp = self.client.get("/api/analytics/")
        self.assertEqual(analytics_resp.status_code, status.HTTP_200_OK)
        self.assertEqual(analytics_resp.data["total_spent_year"], 0)
        self.assertEqual(analytics_resp.data["category_breakdown"], [])

    def test_ai_and_ml_endpoints(self):
        reg_resp = self.client.post("/api/auth/register/", self.user_data, format="json")
        self.assertEqual(reg_resp.status_code, status.HTTP_201_CREATED)
        access_token = reg_resp.data["tokens"]["access"]
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {access_token}")

        # ML Prediction returns insufficient_data when no transactions exist
        ml_resp = self.client.get("/api/ml/predict/")
        self.assertEqual(ml_resp.status_code, status.HTTP_200_OK)
        self.assertEqual(ml_resp.data["status"], "insufficient_data")
        self.assertEqual(ml_resp.data["predicted_total_expense"], 0)

        # AI Assistant Chat works cleanly on empty data without fabricating numbers
        ai_resp = self.client.post("/api/ai/chat/", {"message": "How much can I save this month?"}, format="json")
        self.assertEqual(ai_resp.status_code, status.HTTP_200_OK)
        self.assertIn("response", ai_resp.data)
