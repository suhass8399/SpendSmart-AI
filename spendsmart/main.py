from fastapi import FastAPI, UploadFile, File, HTTPException
from pydantic import BaseModel
from typing import List
from schemas import ParsedExpense, ScannedReceipt, ExpenseRecord, SpendingInsight
from nl_parser import parse_expense_text
from receipt_scanner import scan_receipt_image
from insights_engine import generate_spending_insights

app = FastAPI(title="SpendSmart AI Qwil Module", version="1.0.0")

class NLRequest(BaseModel):
    text: str
    currency: str = "INR"

@app.post("/ai/parse-expense", response_model=ParsedExpense)
async def api_parse_expense(req: NLRequest):
    try:
        return parse_expense_text(req.text, req.currency)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/ai/scan-receipt", response_model=ScannedReceipt)
async def api_scan_receipt(file: UploadFile = File(...)):
    try:
        contents = await file.read()
        return scan_receipt_image(contents)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/ai/insights", response_model=SpendingInsight)
async def api_insights(expenses: List[ExpenseRecord]):
    try:
        return generate_spending_insights(expenses)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
