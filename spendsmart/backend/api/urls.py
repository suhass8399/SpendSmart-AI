from django.urls import path
from api import auth_views, transaction_views, budget_views, dashboard_views, analytics_views, ai_views, ml_views

urlpatterns = [
    # Auth
    path('auth/register/', auth_views.register_user, name='auth_register'),
    path('auth/login/', auth_views.login_user, name='auth_login'),
    path('auth/refresh/', auth_views.refresh_access_token, name='auth_refresh'),
    path('auth/me/', auth_views.get_user_profile, name='auth_me'),
    path('auth/profile/', auth_views.update_user_profile, name='auth_profile_update'),

    # Dashboard
    path('dashboard/summary/', dashboard_views.dashboard_summary, name='dashboard_summary'),

    # Transactions
    path('transactions/categories/', transaction_views.get_categories, name='transaction_categories'),
    path('transactions/', transaction_views.transaction_list_create, name='transaction_list_create'),
    path('transactions/<str:pk>/', transaction_views.transaction_detail, name='transaction_detail'),

    # Budgets
    path('budgets/', budget_views.budget_list_create, name='budget_list_create'),
    path('budgets/<str:pk>/', budget_views.budget_detail, name='budget_detail'),
    path('budgets/history/', budget_views.budget_history, name='budget_history'),

    # Analytics
    path('analytics/', analytics_views.analytics_overview, name='analytics_overview'),

    # AI Assistant
    path('ai/chat/', ai_views.ask_ai_assistant, name='ai_chat'),
    path('ai/history/', ai_views.get_ai_history, name='ai_history'),

    # Machine Learning & Deep Learning Predictions
    path('ml/predict/', ml_views.predict_expenses, name='ml_predict'),
]
