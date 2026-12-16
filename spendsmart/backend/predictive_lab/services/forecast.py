import numpy as np
import pandas as pd
from sklearn.linear_model import LinearRegression
from sklearn.metrics import mean_absolute_error

MIN_MONTHS = 6     # below this, no forecast is shown
HOLDOUT = 3        # last N months held out to choose a model
Z80 = 1.2816       # z-value for an 80% interval

def _moving_avg_residuals(y, window=3):
    preds = np.array([y[i - window:i].mean() for i in range(window, len(y))])
    return y[window:] - preds

def _select_model(y):
    train, test = y[:-HOLDOUT], y[-HOLDOUT:]
    lr = LinearRegression().fit(np.arange(len(train)).reshape(-1, 1), train)
    lr_pred = lr.predict(np.arange(len(train), len(y)).reshape(-1, 1))
    ma_pred = np.full(HOLDOUT, train[-3:].mean())
    mae_lr = mean_absolute_error(test, lr_pred)
    mae_ma = mean_absolute_error(test, ma_pred)
    if mae_lr <= mae_ma:
        return "linear_regression", mae_lr
    return "moving_average", mae_ma

def forecast_series(series: pd.Series) -> dict:
    y = series.to_numpy(dtype=float)
    if len(y) < MIN_MONTHS:
        return {"status": "insufficient_data", "months_available": len(y), "required": MIN_MONTHS}

    name, mae = _select_model(y)
    if name == "linear_regression":
        X = np.arange(len(y)).reshape(-1, 1)
        model = LinearRegression().fit(X, y)
        pred = float(model.predict([[len(y)]])[0])
        resid = y - model.predict(X)
    else:
        pred = float(y[-3:].mean())
        resid = _moving_avg_residuals(y)

    pred = max(pred, 0.0)
    sigma = float(np.std(resid, ddof=1)) if len(resid) > 1 else 0.0
    rel_err = mae / max(float(y.mean()), 1e-9)
    confidence = "high" if rel_err < 0.10 else "medium" if rel_err < 0.25 else "low"

    return {
        "status": "ok",
        "model": name,
        "predicted": round(pred, 2),
        "lower": round(max(pred - Z80 * sigma, 0.0), 2),
        "upper": round(pred + Z80 * sigma, 2),
        "confidence": confidence,
        "holdout_mae": round(float(mae), 2),
    }

def forecast_all(monthly_exp: pd.DataFrame, monthly_inc: pd.Series) -> dict:
    total = monthly_exp.sum(axis=1)
    result = {
        "history": [{"month": str(m), "expenses": round(float(v), 2)} for m, v in total.items()],
        "total_expenses": forecast_series(total),
        "categories": {c: forecast_series(monthly_exp[c]) for c in monthly_exp.columns},
        "income": None,
        "savings": None,
    }
    if len(monthly_inc):
        result["income"] = forecast_series(monthly_inc)
    inc, exp = result["income"], result["total_expenses"]
    if inc and inc.get("status") == "ok" and exp.get("status") == "ok":
        result["savings"] = {
            "predicted": round(inc["predicted"] - exp["predicted"], 2),
            "status": "ok",
        }
    return result
