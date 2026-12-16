import os
from datetime import date
from google import genai
from google.genai import types
from schemas import ParsedExpense

client = genai.Client(api_key=os.environ.get("GEMINI_API_KEY"))

def parse_expense_text(text: str, default_currency: str = "INR") -> ParsedExpense:
    prompt = f"""
    Extract structured expense details from the user's message.
    Today's date is {date.today().isoformat()}.
    Default currency is {default_currency}.
    Message: "{text}"
    """
    response = client.models.generate_content(
        model="gemini-2.5-flash",
        contents=prompt,
        config=types.GenerateContentConfig(
            response_mime_type="application/json",
            response_schema=ParsedExpense,
            temperature=0.1,
        ),
    )
    return ParsedExpense.model_validate_json(response.text)
