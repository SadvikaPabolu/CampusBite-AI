# CampusBite AI – Eat Smart, Spend Smart

**CampusBite AI** is an intelligent food budget management and meal discovery platform designed specifically for college students and hostel residents. It combines a Swiggy-inspired meal discovery UI with persistent expense tracking, Scikit-learn expenditure prediction, multi-factor meal recommendations, simulated student offers, hostel group ordering, and a data-grounded AI Food Assistant.

---

## Core Modules

1. **Student Registration & Profile**: College/hostel profile, monthly budget target, food preference (`Vegetarian`, `Non-Vegetarian`, `Vegan`), dietary tags, daily meal preferences, plus 1-click Demo Login.
2. **Smart Food Budget Dashboard**: Tracks monthly food budget, total spent, remaining balance, daily safe spending limit, weekly spend, utilization progress bar, and category breakdown.
3. **AI-Powered Budget Prediction (`backend/app/ml/spending_predictor.py`)**:
   - Trains a **Scikit-learn Ensemble (`LinearRegression` + `RandomForestRegressor`)** on daily expense features (`day_of_month`, `is_weekend`, `rolling_3d_avg`) when 5+ active spending days exist.
   - Automatically falls back to a clearly labeled **Linear Run-Rate Fallback** when historical data is below 5 days.
   - Outputs month-end spend projection, overspending percentage, remaining runway days, and personalized suggestions.
4. **AI Smart Meal Recommendation (`backend/app/ml/recommender.py`)**:
   - Ranks 34+ campus meals across 10 simulated restaurants using remaining budget, safe daily limit, dietary alignment, protein-per-rupee density, calories, ratings, and simulated offer savings.
   - Interactive filters: `Under ₹50`, `Under ₹80`, `Under ₹100`, `Vegetarian`, `Non-Vegetarian`, `High-protein`, `Low-calorie`, category tabs, and live search.
5. **AI Meal Planner**: Generates a 3-day balanced meal plan (`Breakfast`, `Lunch`, `Snacks`, `Dinner`) aligned with the student's daily limit alongside multi-month `budget_history` comparison charts.
6. **Smart Offer Finder**: Displays 10+ simulated student discounts, restaurant deals, and combo savings calculated against the student's average meal budget.
7. **Group Ordering**: Create a shared hostel cart, generate a shareable group code (e.g. `HOSTEL4B`), join via code, add/remove items, and compute combined totals, per-person split, and delivery fee per person. Simulated checkout logs the student's share into the Expense Tracker.
8. **Expense Tracker**: Manual expense entry, edit/delete, automatic expense logging from prototype/group orders, date & category filters, and weekly/monthly Recharts reports.
9. **AI Student Food Assistant (`backend/app/ml/assistant.py`)**: Interactive chat grounded in the student's live SQLite balance, ML forecast, and meal catalog.

---

## Database Schema (9 Core Tables)

Implemented with SQLAlchemy ORM (`backend/app/models.py`) using SQLite (`campusbite.db`) by default and structured for drop-in MySQL migration via `DATABASE_URL`:

- `students`
- `restaurants`
- `food_items`
- `expenses`
- `orders`
- `group_orders`
- `group_members`
- `offers`
- `budget_history`

### Switching to MySQL
Update `backend/.env`:
```env
DATABASE_URL=mysql+pymysql://username:password@localhost:3306/campusbite
```
(And install `pymysql` in the backend virtual environment.)

---

## Architecture & Future Swiggy Integration

`backend/app/services/swiggy_adapter.py` defines the `FoodPlatformProvider` abstract interface and `SimulatedCampusProvider` implementation. All restaurant listings, menus, delivery fees, offers, and checkouts in this prototype are **locally simulated** — no live Swiggy APIs are connected. Future Swiggy Partner/Discovery APIs can be plugged in via a new `FoodPlatformProvider` implementation.

---

## Local Setup & Run Instructions

### Prerequisites
- Python 3.11+ (tested on Python 3.13.5)
- Node.js 18+ & npm (tested on Node v24.13.1)

### 1. Backend (FastAPI + SQLite + Scikit-learn)
```powershell
cd "d:\CampusBite AI\backend"
# Create venv (if not already created) and install dependencies
python -m venv .venv
.\.venv\Scripts\pip.exe install -r requirements.txt

# Run backend API server on http://127.0.0.1:8000
.\.venv\Scripts\uvicorn.exe app.main:app --reload --port 8000
```

Run backend tests:
```powershell
cd "d:\CampusBite AI\backend"
.\.venv\Scripts\pytest.exe -v
```

### 2. Frontend (React + TypeScript + Tailwind CSS)
```powershell
cd "d:\CampusBite AI\frontend"
npm install
npm run dev
```
Open `http://localhost:5173` in your browser.

---

## Sample Student Demo Credentials

- **Student 1 (Primary Demo)**: `aarav@campus.edu.in` / `demo123` (NIT Surathkal · ₹3,000/month · Non-Vegetarian · 24 seeded expenses)
- **Student 2 (Vegetarian Demo)**: `ananya@campus.edu.in` / `demo123` (IIT Madras · ₹3,600/month · Vegetarian · 8 seeded expenses)
- **Demo Group Order Code**: `HOSTEL4B`
- Or click any **Quick 1-Click Demo Login** button directly on the login screen!
