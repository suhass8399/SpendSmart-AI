import os
import json
from typing import List
from google import genai
from google.genai import types
from schemas import ExpenseRecord, SpendingInsight

client = genai.Client(api_key=os.environ.get("GEMINI_API_KEY"))

def generate_spending_insights(expenses: List[ExpenseRecord]) -> SpendingInsight:
    serialized = json.dumps([e.model_dump() for e in expenses], indent=2)
    prompt = f"""
    Analyze the following user expense history. Identify spending patterns, flag any category
    spikes or unusual transactions (anomalies), and give 3 concrete, actionable saving tips.

    Expense History:
    {serialized}
    """
    response = client.models.generate_content(
        model="gemini-2.5-flash",
        contents=prompt,
        config=types.GenerateContentConfig(
            response_mime_type="application/json",
            response_schema=SpendingInsight,
            temperature=0.3,
        ),
    )
    return SpendingInsight.model_validate_json(response.text)
