from django.urls import path
from . import views

urlpatterns = [
    path("forecast/", views.forecast_view),
    path("simulate/", views.simulate_view),
    path("patterns/", views.patterns_view),
    path("insights/", views.insights_view),
]
