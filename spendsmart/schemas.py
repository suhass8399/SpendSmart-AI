from pydantic import BaseModel, Field
from typing import List, Optional

class ParsedExpense(BaseModel):
    amount: float = Field(..., description="Transaction amount")
    currency: str = Field(default="INR", description="3-letter currency code")
    category: str = Field(..., description="Category: Food, Transport, Shopping, Bills, Entertainment, Health, Other")
    merchant: Optional[str] = Field(None, description="Merchant or payee name")
    date: Optional[str] = Field(None, description="YYYY-MM-DD format if mentioned")
    notes: Optional[str] = Field(None, description="Brief description")

class ReceiptItem(BaseModel):
    name: str
    quantity: float = 1.0
    price: float

class ScannedReceipt(BaseModel):
    merchant: str
    date: Optional[str] = None
    total_amount: float
    tax_amount: Optional[float] = 0.0
    category: str
    items: List[ReceiptItem] = []

class ExpenseRecord(BaseModel):
    id: str
    amount: float
    category: str
    merchant: Optional[str] = None
    date: str  # YYYY-MM-DD

class SpendingInsight(BaseModel):
    summary: str
    anomalies: List[str]
    saving_tips: List[str]
