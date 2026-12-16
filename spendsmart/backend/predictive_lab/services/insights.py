import json
import re
from django.conf import settings
from langchain_google_genai import ChatGoogleGenerativeAI

SYSTEM_PROMPT = (
    "You explain personal finance facts to the user. Use ONLY the numbers present in the JSON facts. "
    "Do not compute new numbers, do not predict beyond the facts, and do not invent transactions. "
    "If a value is missing or null, say the data is insufficient. "
    "Return 3 to 5 short insights, one sentence each, one per line, no headings."
)

NUM = re.compile(r"\d[\d,]*(?:\.\d+)?")

def _numbers_in(obj, acc: set):
    if isinstance(obj, dict):
        for v in obj.values():
            _numbers_in(v, acc)
    elif isinstance(obj, list):
        for v in obj:
            _numbers_in(v, acc)
    elif isinstance(obj, (int, float)) and not isinstance(obj, bool):
        acc.add(round(abs(float(obj))))
    elif isinstance(obj, str):
        for m in NUM.findall(obj):
            acc.add(round(float(m.replace(",", ""))))
    return acc

def _grounded(text: str, facts: dict) -> bool:
    allowed = _numbers_in(facts, set()) | set(range(0, 13))   # small counts like "3 months" are fine
    for m in NUM.findall(text):
        if round(float(m.replace(",", ""))) not in allowed:
            return False
    return True

def template_insights(facts: dict) -> list[str]:
    lines = []
    f = facts["forecast"]["total_expenses"]
    if f.get("status") == "ok":
        lines.append(f"Projected spending next month is {f['predicted']}, with an 80% range of {f['lower']} to {f['upper']}.")
    for c in facts["patterns"]["top_categories"][:2]:
        lines.append(f"{c['category']} is {c['share_pct']}% of your recorded spending.")
    if facts["patterns"]["recurring_small_expenses"]:
        r = facts["patterns"]["recurring_small_expenses"][0]
        lines.append(f"Recurring spend at '{r['key']}' adds up to about {round(r['annual_estimate'])} a year.")
    return lines or ["Not enough data yet for insights."]

def generate_insights(facts: dict) -> dict:
    try:
        llm = ChatGoogleGenerativeAI(
            model=settings.GEMINI_MODEL,
            google_api_key=settings.GEMINI_API_KEY,
            temperature=0.2,
        )
        reply = llm.invoke([
            ("system", SYSTEM_PROMPT),
            ("human", "Facts:\n" + json.dumps(facts, default=str)),
        ]).content
    except Exception:
        return {"source": "template", "insights": template_insights(facts)}

    if not isinstance(reply, str) or not _grounded(reply, facts):
        return {"source": "template", "insights": template_insights(facts)}

    lines = [l.strip("-•* ").strip() for l in reply.splitlines() if l.strip()]
    return {"source": "gemini", "insights": lines[:5]}
