import os
import logging
from datetime import datetime
from bson import ObjectId
from pymongo import MongoClient, ASCENDING, DESCENDING
from pymongo.errors import ConnectionFailure, PyMongoError

logger = logging.getLogger(__name__)

_mongo_client = None
_mongo_db = None
_is_mock = False

def get_db():
    """
    Returns the MongoDB database instance.
    Connects to MongoDB Atlas if MONGODB_URI is provided.
    Falls back to mongomock for development/testing if URI is not configured or fails.
    """
    global _mongo_client, _mongo_db, _is_mock

    if _mongo_db is not None:
        return _mongo_db

    mongo_uri = os.getenv("MONGODB_URI", "").strip()
    db_name = os.getenv("MONGODB_DB_NAME", "spendsmart").strip()

    # If URI is set and not a placeholder, try connecting
    if mongo_uri and "<username>" not in mongo_uri and "your_user" not in mongo_uri:
        try:
            logger.info("Connecting to MongoDB Atlas...")
            _mongo_client = MongoClient(
                mongo_uri,
                serverSelectionTimeoutMS=5000,
                connectTimeoutMS=5000
            )
            # Ping database
            _mongo_client.admin.command('ping')
            _mongo_db = _mongo_client[db_name]
            _is_mock = False
            logger.info("Successfully connected to MongoDB Atlas!")
            init_indexes(_mongo_db)
            return _mongo_db
        except Exception as e:
            logger.warning(f"Could not connect to MongoDB Atlas ({e}). Falling back to local MongoDB mock client.")

    # Fallback to mongomock
    try:
        import mongomock
        _mongo_client = mongomock.MongoClient()
        _mongo_db = _mongo_client[db_name]
        _is_mock = True
        logger.info("Initialized mock MongoDB database for local development and testing.")
        init_indexes(_mongo_db)
        return _mongo_db
    except Exception as e:
        logger.error(f"Failed to initialize database: {e}")
        raise e

def is_mock_db():
    global _is_mock
    return _is_mock

def init_indexes(db):
    """
    Initializes indexes for MongoDB collections.
    """
    try:
        # Users indexes
        db.users.create_index([("email", ASCENDING)], unique=True)
        db.users.create_index([("username", ASCENDING)], unique=True)

        # Transactions indexes
        db.transactions.create_index([("user_id", ASCENDING), ("date", DESCENDING)])
        db.transactions.create_index([("user_id", ASCENDING), ("category", ASCENDING)])
        db.transactions.create_index([("user_id", ASCENDING), ("type", ASCENDING)])

        # Budgets indexes
        db.budgets.create_index(
            [("user_id", ASCENDING), ("category", ASCENDING), ("month", ASCENDING)],
            unique=True
        )

        # Budget history indexes
        db.budget_history.create_index([("user_id", ASCENDING), ("month", DESCENDING)])

        # AI interaction history indexes
        db.ai_interactions.create_index([("user_id", ASCENDING), ("created_at", DESCENDING)])

        # ML Predictions indexes
        db.predictions.create_index([("user_id", ASCENDING), ("month", ASCENDING)])
        logger.info("MongoDB indexes successfully verified.")
    except Exception as e:
        logger.warning(f"Note on initializing indexes: {e}")

def serialize_doc(doc):
    """
    Recursively converts BSON ObjectId and datetime to string for JSON serialization.
    """
    if doc is None:
        return None
    if isinstance(doc, list):
        return [serialize_doc(item) for item in doc]
    if isinstance(doc, dict):
        res = {}
        for k, v in doc.items():
            if k == "_id":
                res["id"] = str(v)
            elif isinstance(v, ObjectId):
                res[k] = str(v)
            elif isinstance(v, datetime):
                res[k] = v.isoformat()
            elif isinstance(v, dict):
                res[k] = serialize_doc(v)
            elif isinstance(v, list):
                res[k] = [serialize_doc(i) for i in v]
            else:
                res[k] = v
        return res
    return doc

def to_object_id(id_str):
    try:
        return ObjectId(id_str)
    except Exception:
        return None
