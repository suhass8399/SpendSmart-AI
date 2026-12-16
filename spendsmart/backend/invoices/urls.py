from django.urls import path
from . import views

urlpatterns = [
    path("", views.invoice_list_create, name="invoice-list-create"),
    path("next-number/", views.next_invoice_number, name="invoice-next-number"),
    path("<str:invoice_id>/", views.invoice_detail, name="invoice-detail"),
    path("<str:invoice_id>/pdf/", views.invoice_pdf_download, name="invoice-pdf-download"),
]
