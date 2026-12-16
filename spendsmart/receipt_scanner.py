import os
import io
from PIL import Image
from google import genai
from google.genai import types
from schemas import ScannedReceipt

client = genai.Client(api_key=os.environ.get("GEMINI_API_KEY"))

def scan_receipt_image(image_bytes: bytes) -> ScannedReceipt:
    image = Image.open(io.BytesIO(image_bytes))
    prompt = (
        "Analyze this receipt/bill image and extract the merchant name, date (YYYY-MM-DD), "
        "total amount, tax amount, primary spending category (Food, Transport, Shopping, Bills, "
        "Entertainment, Health, Other), and itemized list."
    )
    response = client.models.generate_content(
        model="gemini-2.5-flash",
        contents=[image, prompt],
        config=types.GenerateContentConfig(
            response_mime_type="application/json",
            response_schema=ScannedReceipt,
            temperature=0.1,
        ),
    )
    return ScannedReceipt.model_validate_json(response.text)
