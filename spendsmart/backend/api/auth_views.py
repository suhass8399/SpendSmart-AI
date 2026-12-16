import re
from datetime import datetime
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework import status
from django.contrib.auth.hashers import make_password, check_password
from bson import ObjectId

from api.db import get_db, serialize_doc, is_mock_db
from api.auth import generate_tokens, decode_token, MongoUser

EMAIL_REGEX = r"^[\w\.-]+@[\w\.-]+\.\w+$"

@api_view(["POST"])
@permission_classes([AllowAny])
def register_user(request):
    data = request.data
    username = data.get("username", "").strip()
    email = data.get("email", "").strip().lower()
    password = data.get("password", "")
    full_name = data.get("full_name", "").strip()
    currency = data.get("currency", "INR").strip().upper()

    if not username or len(username) < 3:
        return Response({"error": "Username must be at least 3 characters."}, status=status.HTTP_400_BAD_REQUEST)

    if not email or not re.match(EMAIL_REGEX, email):
        return Response({"error": "A valid email address is required."}, status=status.HTTP_400_BAD_REQUEST)

    if not password or len(password) < 6:
        return Response({"error": "Password must be at least 6 characters."}, status=status.HTTP_400_BAD_REQUEST)

    db = get_db()

    # Check for existing user
    if db.users.find_one({"email": email}):
        return Response({"error": "An account with this email already exists."}, status=status.HTTP_400_BAD_REQUEST)

    if db.users.find_one({"username": username}):
        return Response({"error": "This username is already taken."}, status=status.HTTP_400_BAD_REQUEST)

    user_doc = {
        "username": username,
        "email": email,
        "password_hash": make_password(password),
        "full_name": full_name or username.capitalize(),
        "currency": currency or "INR",
        "monthly_income_goal": 0.0,
        "created_at": datetime.utcnow(),
        "updated_at": datetime.utcnow(),
    }

    insert_result = db.users.insert_one(user_doc)
    user_doc["_id"] = insert_result.inserted_id

    tokens = generate_tokens(user_doc)
    user_dict = MongoUser(user_doc).to_dict()

    return Response({
        "message": "User registered successfully",
        "tokens": tokens,
        "user": user_dict,
    }, status=status.HTTP_201_CREATED)


@api_view(["POST"])
@permission_classes([AllowAny])
def login_user(request):
    data = request.data
    login_id = data.get("email", "").strip().lower()
    password = data.get("password", "")

    if not login_id or not password:
        return Response({"error": "Email/username and password are required."}, status=status.HTTP_400_BAD_REQUEST)

    db = get_db()

    # Allow login by email or username
    user_doc = db.users.find_one({"$or": [{"email": login_id}, {"username": login_id}]})
    if not user_doc:
        return Response({"error": "Invalid email or password."}, status=status.HTTP_401_UNAUTHORIZED)

    if not check_password(password, user_doc.get("password_hash", "")):
        return Response({"error": "Invalid email or password."}, status=status.HTTP_401_UNAUTHORIZED)

    tokens = generate_tokens(user_doc)
    user_dict = MongoUser(user_doc).to_dict()

    return Response({
        "message": "Login successful",
        "tokens": tokens,
        "user": user_dict,
    }, status=status.HTTP_200_OK)


@api_view(["POST"])
@permission_classes([AllowAny])
def refresh_access_token(request):
    refresh_token = request.data.get("refresh", "")
    if not refresh_token:
        return Response({"error": "Refresh token is required."}, status=status.HTTP_400_BAD_REQUEST)

    try:
        payload = decode_token(refresh_token, expected_type="refresh")
        user_id = payload.get("user_id")

        db = get_db()
        user_doc = db.users.find_one({"_id": ObjectId(user_id)})
        if not user_doc:
            return Response({"error": "User not found."}, status=status.HTTP_404_NOT_FOUND)

        tokens = generate_tokens(user_doc)
        return Response({
            "access": tokens["access"],
        }, status=status.HTTP_200_OK)
    except Exception as e:
        return Response({"error": str(e)}, status=status.HTTP_401_UNAUTHORIZED)


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def get_user_profile(request):
    return Response({
        "user": request.user.to_dict(),
        "database_mode": "mock" if is_mock_db() else "atlas",
    })


@api_view(["PUT"])
@permission_classes([IsAuthenticated])
def update_user_profile(request):
    user_id = request.user.id
    data = request.data
    db = get_db()

    updates = {}
    if "full_name" in data:
        updates["full_name"] = str(data["full_name"]).strip()
    if "currency" in data:
        updates["currency"] = str(data["currency"]).strip().upper()
    if "monthly_income_goal" in data:
        try:
            updates["monthly_income_goal"] = float(data["monthly_income_goal"])
        except ValueError:
            pass

    if updates:
        updates["updated_at"] = datetime.utcnow()
        db.users.update_one({"_id": ObjectId(user_id)}, {"$set": updates})

    updated_user = db.users.find_one({"_id": ObjectId(user_id)})
    return Response({
        "message": "Profile updated successfully",
        "user": MongoUser(updated_user).to_dict(),
    })
