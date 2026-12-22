"""End-to-end API and ML tests for CampusBite AI."""

from datetime import date
import os
import sys

os.environ["DATABASE_URL"] = "sqlite:///./test_campusbite.db"
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from fastapi.testclient import TestClient
from app.database import engine
from app.main import app


def test_full_campusbite_workflows():
    engine.dispose()
    if os.path.exists("test_campusbite.db"):
        os.remove("test_campusbite.db")

    with TestClient(app) as client:
        # 1. Health check & architecture metadata
        health = client.get("/api/health")
        assert health.status_code == 200
        assert health.json()["simulation_mode"] is True

        # 2. Demo login
        login_res = client.post("/api/auth/demo-login?email=aarav@campus.edu.in")
        assert login_res.status_code == 200
        token = login_res.json()["token"]
        headers = {"Authorization": f"Bearer {token}"}

        # 3. Verify seeded demo data counts
        restaurants = client.get("/api/restaurants").json()
        assert len(restaurants) >= 10

        meals = client.get("/api/meals/recommend", headers=headers).json()
        assert len(meals) >= 30

        expenses = client.get("/api/expenses", headers=headers).json()
        assert len(expenses) >= 20

        offers = client.get("/api/offers", headers=headers).json()
        assert len(offers) >= 10
        assert all(o["is_simulated"] is True for o in offers)

        # 4. Dashboard & ML prediction check
        dash = client.get("/api/dashboard", headers=headers).json()
        assert dash["monthly_budget"] == 3000.0
        assert dash["total_spent"] > 0
        assert dash["prediction"]["training_days_count"] >= 1
        assert "headline_insight" in dash["prediction"]

        # 5. Prototype order dynamically updates expenses & remaining balance
        before_remaining = dash["remaining_balance"]
        order_res = client.post(
            "/api/orders",
            headers=headers,
            json={"food_item_id": meals[0]["id"], "quantity": 1, "offer_code": "HOSTEL20"},
        )
        assert order_res.status_code == 201
        order_total = order_res.json()["total_amount"]

        dash_after = client.get("/api/dashboard", headers=headers).json()
        assert round(before_remaining - dash_after["remaining_balance"], 2) == round(order_total, 2)

        # 6. Expense CRUD
        exp_create = client.post(
            "/api/expenses",
            headers=headers,
            json={
                "title": "Evening Filter Coffee",
                "category": "Snacks",
                "amount": 25.0,
                "expense_date": date.today().isoformat(),
                "notes": "Test note",
            },
        )
        assert exp_create.status_code == 201
        exp_id = exp_create.json()["id"]

        exp_edit = client.put(f"/api/expenses/{exp_id}", headers=headers, json={"amount": 30.0})
        assert exp_edit.status_code == 200
        assert exp_edit.json()["amount"] == 30.0

        exp_del = client.delete(f"/api/expenses/{exp_id}", headers=headers)
        assert exp_del.status_code == 204

        # 7. Group ordering workflow
        grp = client.post(
            "/api/group-orders",
            headers=headers,
            json={"title": "Test Hostel Dinner", "hostel_drop_point": "Block 2 Gate"},
        ).json()
        code = grp["code"]

        grp_add = client.post(
            f"/api/group-orders/{code}/items",
            headers=headers,
            json={"member_name": "Aarav Sharma", "food_item_id": meals[0]["id"], "quantity": 1},
        ).json()
        assert grp_add["participant_count"] == 1

        grp_add_2 = client.post(
            f"/api/group-orders/{code}/items",
            headers=headers,
            json={"member_name": "Priya K", "food_item_id": meals[1]["id"], "quantity": 1},
        ).json()
        assert grp_add_2["participant_count"] == 2
        assert grp_add_2["delivery_fee_per_person"] == round(grp_add_2["delivery_fee"] / 2, 2)

        # 8. AI Assistant grounded query
        ai_res = client.post(
            "/api/assistant/ask",
            headers=headers,
            json={"question": "What can I eat today under ₹70?"},
        )
        assert ai_res.status_code == 200
        assert len(ai_res.json()["suggested_meals"]) > 0

        # 9. New student fallback prediction check (< 5 active days)
        reg = client.post(
            "/api/auth/register",
            json={
                "name": "New Student",
                "email": "newstudent@campus.edu.in",
                "password": "pass1234",
                "college_name": "BITS Pilani",
                "hostel_or_location": "Ram Bhawan",
                "monthly_budget": 2500,
                "food_preference": "Vegan",
                "dietary_preferences": "Low Calorie",
                "daily_meal_preferences": "Breakfast, Lunch, Dinner",
            },
        ).json()
        new_headers = {"Authorization": f"Bearer {reg['token']}"}
        new_pred = client.get("/api/predictions", headers=new_headers).json()
        assert new_pred["is_fallback"] is True
        assert "Fallback" in new_pred["model_used"]

    engine.dispose()
    if os.path.exists("test_campusbite.db"):
        os.remove("test_campusbite.db")
