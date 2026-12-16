"""Pure-Python checks for the simulator (no Mongo or Gemini needed).
Run inside a Django shell or with pytest after adding the project to PYTHONPATH."""
from predictive_lab.services.simulator import run_scenario

BASE = {"income": 50000, "categories": {"food": 10000, "shopping": 5000}}

def test_category_cut_raises_savings():
    # food 10000 -> 8000, shopping unchanged: expenses 13000, savings 37000
    res = run_scenario(BASE, {"category_pct": {"food": -0.2}})
    assert res["expenses"] == 13000
    assert res["monthly_savings"] == 37000
    assert res["annual_savings"] == 37000 * 12

def test_income_increase_flows_to_savings():
    res = run_scenario(BASE, {"income_delta": 5000})
    assert res["income"] == 55000
    assert res["monthly_savings"] == 40000   # 55000 income - 15000 spend

def test_target_savings_forces_cuts():
    # baseline savings 35000; target 40000 requires a 5000 cut across 15000 of spend
    res = run_scenario(BASE, {"target_savings": 40000})
    assert res["monthly_savings"] == 40000
    assert res["expenses"] == 10000

def test_goal_months():
    res = run_scenario(BASE, {}, {"target_amount": 100000, "saved_so_far": 0})
    assert res["goal_months"] == 3   # ceil(100000 / 35000)

if __name__ == "__main__":
    for name, fn in list(globals().items()):
        if name.startswith("test_"):
            fn()
            print("ok", name)
