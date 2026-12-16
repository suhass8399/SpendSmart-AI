import pandas as pd
from functools import lru_cache
from pymongo import MongoClient
from django.conf import settings

@lru_cache(maxsize=1)
def _collection():
    # Replace with your existing Mongo access layer
    return MongoClient(settings.MONGO_URI)[settings.MONGO_DB]["transactions"]

def load_transactions(user_id: str) -> pd.DataFrame:
    rows = list(_collection().find(
        {"user_id": user_id},
        {"_id": 0, "date": 1, "amount": 1, "category": 1, "description": 1, "type": 1},
    ))
    df = pd.DataFrame(rows)
    if df.empty:
        return df
    df["date"] = pd.to_datetime(df["date"])
    df["amount"] = df["amount"].astype(float)
    df["month"] = df["date"].dt.to_period("M")
    return df

def monthly_expenses(df: pd.DataFrame) -> pd.DataFrame:
    exp = df[df["type"] == "expense"]
    if exp.empty:
        return pd.DataFrame()
    pivot = exp.pivot_table(index="month", columns="category", values="amount",
                            aggfunc="sum", fill_value=0)
    full = pd.period_range(pivot.index.min(), pivot.index.max(), freq="M")
    return pivot.reindex(full, fill_value=0)   # months with no spend count as zero

def monthly_income(df: pd.DataFrame) -> pd.Series:
    inc = df[df["type"] == "income"].groupby("month")["amount"].sum()
    if inc.empty:
        return inc
    full = pd.period_range(inc.index.min(), inc.index.max(), freq="M")
    return inc.reindex(full, fill_value=0)
