import jwt
from datetime import datetime, timedelta
from django.conf import settings
from django.contrib.auth.hashers import make_password, check_password
from rest_framework import authentication, exceptions
from bson import ObjectId
from api.db import get_db, serialize_doc

JWT_SECRET = getattr(settings, "SECRET_KEY", "spendsmart-secret-key")
JWT_ALGORITHM = "HS256"
ACCESS_TOKEN_LIFETIME = timedelta(days=7)
REFRESH_TOKEN_LIFETIME = timedelta(days=30)

class MongoUser:
    """
    Wrapper around a MongoDB user document to make it compatible with DRF request.user
    """
    def __init__(self, doc):
        self.doc = doc
        self.id = str(doc.get("_id"))
        self.mongo_id = doc.get("_id")
        self.username = doc.get("username", "")
        self.email = doc.get("email", "")
        self.full_name = doc.get("full_name", "")
        self.currency = doc.get("currency", "INR")
        self.monthly_income_goal = doc.get("monthly_income_goal", 0.0)
        self.is_authenticated = True
        self.is_anonymous = False
        self.is_active = True

    def __str__(self):
        return f"{self.username} ({self.email})"

    def to_dict(self):
        user_dict = serialize_doc(self.doc)
        if "password_hash" in user_dict:
            del user_dict["password_hash"]
        return user_dict


def generate_tokens(user_dict):
    """
    Generates access and refresh tokens for a user dictionary.
    """
    now = datetime.utcnow()
    user_id = str(user_dict.get("_id") or user_dict.get("id"))

    access_payload = {
        "user_id": user_id,
        "email": user_dict.get("email", ""),
        "username": user_dict.get("username", ""),
        "type": "access",
        "exp": now + ACCESS_TOKEN_LIFETIME,
        "iat": now,
    }

    refresh_payload = {
        "user_id": user_id,
        "type": "refresh",
        "exp": now + REFRESH_TOKEN_LIFETIME,
        "iat": now,
    }

    access_token = jwt.encode(access_payload, JWT_SECRET, algorithm=JWT_ALGORITHM)
    refresh_token = jwt.encode(refresh_payload, JWT_SECRET, algorithm=JWT_ALGORITHM)

    return {
        "access": access_token,
        "refresh": refresh_token,
    }


def decode_token(token, expected_type="access"):
    """
    Decodes and validates a JWT token.
    """
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        if payload.get("type") != expected_type:
            raise exceptions.AuthenticationFailed(f"Invalid token type: expected {expected_type}")
        return payload
    except jwt.ExpiredSignatureError:
        raise exceptions.AuthenticationFailed("Token has expired")
    except jwt.InvalidTokenError as e:
        raise exceptions.AuthenticationFailed(f"Invalid token: {str(e)}")


class MongoJWTAuthentication(authentication.BaseAuthentication):
    """
    DRF Authentication scheme that validates JWT against MongoDB users collection.
    """
    def authenticate(self, request):
        auth_header = request.headers.get("Authorization")
        if not auth_header:
            return None

        parts = auth_header.split()
        if len(parts) != 2 or parts[0].lower() != "bearer":
            return None

        token = parts[1]
        payload = decode_token(token, expected_type="access")
        user_id = payload.get("user_id")

        if not user_id:
            raise exceptions.AuthenticationFailed("Invalid token payload")

        db = get_db()
        try:
            user_doc = db.users.find_one({"_id": ObjectId(user_id)})
        except Exception:
            user_doc = None

        if not user_doc:
            raise exceptions.AuthenticationFailed("User not found")

        return (MongoUser(user_doc), token)
