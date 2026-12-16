import os
from django.conf import settings
from pymongo import MongoClient, ASCENDING, DESCENDING

_client = None


def get_db():
    global _client
    if _client is None:
        mongo_uri = getattr(settings, "MONGO_URI", os.environ.get("MONGO_URI", "mongodb://localhost:27017"))
        _client = MongoClient(mongo_uri)
    db_name = getattr(settings, "MONGO_DB_NAME", os.environ.get("MONGO_DB_NAME", "spendsmart"))
    return _client[db_name]


def get_invoices_collection():
    db = get_db()
    col = db["invoices"]
    # Ensure unique invoice numbers per user and fast sorting by created_at
    col.create_index([("user_id", ASCENDING), ("invoice_number", ASCENDING)], unique=True)
    col.create_index([("user_id", ASCENDING), ("created_at", DESCENDING)])
    return col
