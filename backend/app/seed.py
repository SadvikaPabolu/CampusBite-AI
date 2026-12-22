"""Realistic Indian college student demo dataset (10 restaurants, 34 food items, 24 expenses, 10 offers)."""

from datetime import date, timedelta
from sqlalchemy.orm import Session

from app.auth import hash_password
from app.models import (
    BudgetHistory,
    Expense,
    FoodItem,
    GroupMember,
    GroupOrder,
    Offer,
    Order,
    Restaurant,
    Student,
)


def seed_database(db: Session) -> None:
    """Populate initial demo data if database is empty."""
    if db.query(Student).count() > 0:
        return

    today = date.today()
    month_start = today.replace(day=1)

    # 1. Sample Students
    aarav = Student(
        name="Aarav Sharma",
        email="aarav@campus.edu.in",
        password_hash=hash_password("demo123"),
        college_name="NIT Surathkal",
        hostel_or_location="Hostel Block 4, Room 218",
        monthly_budget=3000.0,
        food_preference="Non-Vegetarian",
        dietary_preferences="High Protein, Balanced",
        daily_meal_preferences="Breakfast, Lunch, Snacks, Dinner",
    )
    ananya = Student(
        name="Ananya Nair",
        email="ananya@campus.edu.in",
        password_hash=hash_password("demo123"),
        college_name="IIT Madras",
        hostel_or_location="Sarayu Hostel, Wing B",
        monthly_budget=3600.0,
        food_preference="Vegetarian",
        dietary_preferences="Low Calorie, South Indian",
        daily_meal_preferences="Breakfast, Lunch, Dinner",
    )
    db.add_all([aarav, ananya])
    db.flush()

    # 2. 10 Campus & Student-Friendly Restaurants (Simulated)
    restaurants_data = [
        Restaurant(
            name="Anna's South Kitchen",
            cuisine="South Indian",
            area="Gate 2 Hostel Road",
            rating=4.6,
            delivery_time_mins=18,
            delivery_fee=12.0,
            is_pure_veg=True,
            image_url="https://images.unsplash.com/photo-1630383249896-424e482df921?auto=format&fit=crop&w=800&q=80",
            is_simulated=True,
        ),
        Restaurant(
            name="Hostel Tiffin Hub",
            cuisine="North & South Thalis",
            area="Main Campus Market",
            rating=4.4,
            delivery_time_mins=22,
            delivery_fee=15.0,
            is_pure_veg=True,
            image_url="https://images.unsplash.com/photo-1546833999-b9f581a1996d?auto=format&fit=crop&w=800&q=80",
            is_simulated=True,
        ),
        Restaurant(
            name="Campus Zaika",
            cuisine="North Indian, Rolls",
            area="Engineering Block Lane",
            rating=4.3,
            delivery_time_mins=25,
            delivery_fee=18.0,
            is_pure_veg=False,
            image_url="https://images.unsplash.com/photo-1585937421612-70a008356fbe?auto=format&fit=crop&w=800&q=80",
            is_simulated=True,
        ),
        Restaurant(
            name="Biryani Blues Express",
            cuisine="Biryani & Kebabs",
            area="University Circle",
            rating=4.5,
            delivery_time_mins=28,
            delivery_fee=25.0,
            is_pure_veg=False,
            image_url="https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?auto=format&fit=crop&w=800&q=80",
            is_simulated=True,
        ),
        Restaurant(
            name="FitBite Hostel Bowl",
            cuisine="Healthy, Salads & Protein",
            area="Sports Complex Arcade",
            rating=4.7,
            delivery_time_mins=20,
            delivery_fee=15.0,
            is_pure_veg=False,
            image_url="https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=800&q=80",
            is_simulated=True,
        ),
        Restaurant(
            name="Chai & Chaat Junction",
            cuisine="Snacks, Street Food, Tea",
            area="Night Canteen Plaza",
            rating=4.4,
            delivery_time_mins=15,
            delivery_fee=10.0,
            is_pure_veg=True,
            image_url="https://images.unsplash.com/photo-1601050690597-df0568f70950?auto=format&fit=crop&w=800&q=80",
            is_simulated=True,
        ),
        Restaurant(
            name="Punjabi Rasoi Dhaba",
            cuisine="Parathas & Curries",
            area="Old Hostel Gate",
            rating=4.3,
            delivery_time_mins=26,
            delivery_fee=18.0,
            is_pure_veg=False,
            image_url="https://images.unsplash.com/photo-1565557623262-b51c2513a641?auto=format&fit=crop&w=800&q=80",
            is_simulated=True,
        ),
        Restaurant(
            name="Dosa Plaza Express",
            cuisine="Crispy Dosas & Uttapam",
            area="Library Chowk",
            rating=4.5,
            delivery_time_mins=19,
            delivery_fee=12.0,
            is_pure_veg=True,
            image_url="https://images.unsplash.com/photo-1668236543090-82eba5ee5976?auto=format&fit=crop&w=800&q=80",
            is_simulated=True,
        ),
        Restaurant(
            name="Green Leaf Vegan Mess",
            cuisine="Vegan & Plant-Based",
            area="Eco Campus Corner",
            rating=4.6,
            delivery_time_mins=22,
            delivery_fee=14.0,
            is_pure_veg=True,
            image_url="https://images.unsplash.com/photo-1540420773420-3366772f4999?auto=format&fit=crop&w=800&q=80",
            is_simulated=True,
        ),
        Restaurant(
            name="Midnight Maggi & Wraps",
            cuisine="Quick Bites & Combos",
            area="Boys Hostel Gate 1",
            rating=4.2,
            delivery_time_mins=16,
            delivery_fee=10.0,
            is_pure_veg=False,
            image_url="https://images.unsplash.com/photo-1626700051175-6818013e1d4f?auto=format&fit=crop&w=800&q=80",
            is_simulated=True,
        ),
    ]
    db.add_all(restaurants_data)
    db.flush()
    r = {item.name: item.id for item in restaurants_data}

    # 3. 34 Realistic Indian College Student Food Items
    food_catalog = [
        # Breakfast (9 items)
        ("Steamed Idli Sambar (3 pcs)", "Soft rice cakes served with hot lentil sambar & coconut chutney.", "Breakfast", "Vegan", 35, 290, 9.0, 54.0, 4.0, 4.7, 15, False, True, "South Indian, Light, Hostel Favorite", r["Anna's South Kitchen"], False, "https://images.unsplash.com/photo-1589301760014-d929f3979dbc?auto=format&fit=crop&w=800&q=80"),
        ("Masala Dosa & Chutney", "Golden crispy fermented crepe stuffed with spiced potato masala.", "Breakfast", "Vegan", 55, 420, 10.0, 66.0, 13.0, 4.6, 18, False, False, "South Indian, Crispy, Popular", r["Dosa Plaza Express"], False, "https://images.unsplash.com/photo-1668236543090-82eba5ee5976?auto=format&fit=crop&w=800&q=80"),
        ("Ghee Podi Idli (4 pcs)", "Mini idlis tossed in spicy roasted lentil podi and aromatic ghee.", "Breakfast", "Vegetarian", 48, 360, 10.5, 52.0, 11.0, 4.6, 16, False, True, "South Indian, Quick", r["Anna's South Kitchen"], False, "https://images.unsplash.com/photo-1630383249896-424e482df921?auto=format&fit=crop&w=800&q=80"),
        ("Kanda Poha & Peanuts", "Flattened rice tempered with mustard seeds, curry leaves, lemon & roasted peanuts.", "Breakfast", "Vegan", 30, 270, 7.0, 46.0, 7.0, 4.4, 14, False, True, "Light, Under ₹40, Morning", r["Chai & Chaat Junction"], False, "https://images.unsplash.com/photo-1645177628172-a94c1f96e6db?auto=format&fit=crop&w=800&q=80"),
        ("Aloo Paratha & Curd (2 pcs)", "Whole wheat stuffed potato parathas served with cool dahi & pickle.", "Breakfast", "Vegetarian", 60, 520, 13.0, 72.0, 18.0, 4.5, 22, False, False, "Filling, North Indian", r["Punjabi Rasoi Dhaba"], True, "https://images.unsplash.com/photo-1626132647523-66f5bf380027?auto=format&fit=crop&w=800&q=80"),
        ("Double Egg Bhurji & 2 Pav", "Spiced scrambled eggs cooked with onions and tomatoes with buttered pav.", "Breakfast", "Non-Vegetarian", 65, 430, 22.0, 38.0, 19.0, 4.6, 17, True, False, "High Protein, Budget", r["Campus Zaika"], True, "https://images.unsplash.com/photo-1525351484163-7529414344d8?auto=format&fit=crop&w=800&q=80"),
        ("Medu Vada Sambar (2 pcs)", "Crispy urad dal doughnuts dipped in hot vegetable sambar.", "Breakfast", "Vegan", 40, 330, 9.0, 41.0, 14.0, 4.5, 15, False, True, "South Indian, Under ₹50", r["Anna's South Kitchen"], False, "https://images.unsplash.com/photo-1630383249896-424e482df921?auto=format&fit=crop&w=800&q=80"),
        ("Boiled Egg & Oats Protein Bowl", "Savory masala oats topped with 2 boiled eggs and toasted seeds.", "Breakfast", "Non-Vegetarian", 72, 340, 24.0, 36.0, 10.0, 4.7, 18, True, True, "High Protein, Low Calorie", r["FitBite Hostel Bowl"], False, "https://images.unsplash.com/photo-1517673132405-a56a62b18caf?auto=format&fit=crop&w=800&q=80"),
        ("Rava Uttapam Combo", "Thick semolina pancake topped with onions, tomatoes & sambar.", "Breakfast", "Vegetarian", 50, 370, 9.5, 60.0, 9.0, 4.4, 18, False, True, "South Indian, Balanced", r["Dosa Plaza Express"], True, "https://images.unsplash.com/photo-1668236543090-82eba5ee5976?auto=format&fit=crop&w=800&q=80"),

        # Lunch (9 items)
        ("South Indian Mini Meals Combo", "Steamed rice, sambar, rasam, poriyal, curd & crispy papad.", "Lunch", "Vegetarian", 85, 620, 16.0, 102.0, 14.0, 4.6, 20, False, False, "Value Combo, Filling", r["Anna's South Kitchen"], True, "https://images.unsplash.com/photo-1546833999-b9f581a1996d?auto=format&fit=crop&w=800&q=80"),
        ("Rajma Chawal Student Bowl", "Slow-simmered red kidney bean curry over fragrant jeera rice.", "Lunch", "Vegan", 75, 560, 18.0, 92.0, 11.0, 4.5, 22, True, False, "Comfort Food, Vegan", r["Hostel Tiffin Hub"], False, "https://images.unsplash.com/photo-1585937421612-70a008356fbe?auto=format&fit=crop&w=800&q=80"),
        ("Curd Rice & Pickle Bowl", "Cooling tempered yogurt rice with mustard seeds, pomegranate & mango pickle.", "Lunch", "Vegetarian", 48, 350, 9.0, 58.0, 8.0, 4.5, 14, False, True, "Under ₹50, Light, Gut-friendly", r["Anna's South Kitchen"], False, "https://images.unsplash.com/photo-1596797038530-2c107229654b?auto=format&fit=crop&w=800&q=80"),
        ("Homestyle Chicken Biryani (Half)", "Aromatic basmati rice layered with spiced chicken, raita & salan.", "Lunch", "Non-Vegetarian", 115, 680, 32.0, 78.0, 24.0, 4.7, 26, True, False, "High Protein, Student Favorite", r["Biryani Blues Express"], False, "https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?auto=format&fit=crop&w=800&q=80"),
        ("Veg Dum Biryani + Raita", "Spiced vegetable biryani cooked on dum with mint cucumber raita.", "Lunch", "Vegetarian", 90, 540, 13.0, 84.0, 15.0, 4.4, 24, False, False, "Aromatic, Under ₹100", r["Biryani Blues Express"], False, "https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?auto=format&fit=crop&w=800&q=80"),
        ("3 Chapati + Dal Tadka + Sabzi", "Three soft phulkas with yellow lentil tadka and seasonal veg curry.", "Lunch", "Vegan", 70, 480, 16.0, 76.0, 10.0, 4.5, 20, False, False, "Homestyle, Balanced", r["Hostel Tiffin Hub"], True, "https://images.unsplash.com/photo-1565557623262-b51c2513a641?auto=format&fit=crop&w=800&q=80"),
        ("Egg Curry & Jeera Rice", "Two boiled eggs simmered in onion-tomato masala served with jeera rice.", "Lunch", "Non-Vegetarian", 85, 570, 24.0, 68.0, 20.0, 4.5, 23, True, False, "High Protein, Under ₹90", r["Campus Zaika"], False, "https://images.unsplash.com/photo-1603894584373-5ac82b2ae398?auto=format&fit=crop&w=800&q=80"),
        ("Grilled Chicken Quinoa Salad", "Herb-grilled chicken breast, quinoa, greens & lemon vinaigrette.", "Lunch", "Non-Vegetarian", 125, 390, 36.0, 28.0, 12.0, 4.8, 20, True, True, "High Protein, Low Calorie", r["FitBite Hostel Bowl"], False, "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=800&q=80"),
        ("Chole Chawal Combo", "Punjabi chickpea masala paired with steamed rice and pickled onions.", "Lunch", "Vegan", 68, 530, 17.0, 88.0, 10.0, 4.4, 19, True, False, "Vegan, Under ₹70", r["Punjabi Rasoi Dhaba"], True, "https://images.unsplash.com/photo-1585937421612-70a008356fbe?auto=format&fit=crop&w=800&q=80"),

        # Snacks (8 items)
        ("Samosa Chaat Plate", "Crushed crispy samosas topped with chana, curd, tamarind & mint chutneys.", "Snacks", "Vegetarian", 45, 360, 8.0, 52.0, 13.0, 4.5, 14, False, True, "Under ₹50, Evening Craving", r["Chai & Chaat Junction"], False, "https://images.unsplash.com/photo-1601050690597-df0568f70950?auto=format&fit=crop&w=800&q=80"),
        ("Masala Chai + Bun Maska", "Hot ginger cardamom chai paired with soft buttered sweet bun.", "Snacks", "Vegetarian", 35, 280, 6.0, 42.0, 9.0, 4.6, 12, False, True, "Under ₹40, Study Fuel", r["Chai & Chaat Junction"], True, "https://images.unsplash.com/photo-1571934811356-5cc061b6821f?auto=format&fit=crop&w=800&q=80"),
        ("Moong Sprouts & Chana Salad", "Protein-packed steamed sprouts tossed with tomato, cucumber & chaat masala.", "Snacks", "Vegan", 45, 210, 14.0, 32.0, 3.0, 4.7, 13, True, True, "Under ₹50, High Protein, Low Calorie", r["Green Leaf Vegan Mess"], False, "https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=800&q=80"),
        ("Vegetable Maggi Bowl", "Classic campus noodles cooked with peas, carrots, onions & spices.", "Snacks", "Vegetarian", 42, 340, 8.0, 52.0, 11.0, 4.3, 14, False, True, "Under ₹50, Midnight", r["Midnight Maggi & Wraps"], False, "https://images.unsplash.com/photo-1612929633738-8fe44f7ec841?auto=format&fit=crop&w=800&q=80"),
        ("Double Egg Kathi Roll", "Flaky paratha wrap filled with spiced double egg omelette & crunchy onions.", "Snacks", "Non-Vegetarian", 65, 420, 19.0, 44.0, 17.0, 4.5, 16, True, False, "High Protein, Quick Bite", r["Midnight Maggi & Wraps"], False, "https://images.unsplash.com/photo-1626700051175-6818013e1d4f?auto=format&fit=crop&w=800&q=80"),
        ("Paneer Tikka Whole-Wheat Wrap", "Charred tandoori paneer cubes wrapped with mint yogurt & slaw.", "Snacks", "Vegetarian", 85, 410, 21.0, 42.0, 15.0, 4.6, 18, True, False, "High Protein, Vegetarian", r["Campus Zaika"], False, "https://images.unsplash.com/photo-1626700051175-6818013e1d4f?auto=format&fit=crop&w=800&q=80"),
        ("Peanut Banana Protein Shake", "Blended banana, roasted peanut butter, soy milk & cocoa (no refined sugar).", "Snacks", "Vegan", 58, 290, 16.0, 34.0, 10.0, 4.6, 12, True, True, "High Protein, Low Calorie, Vegan", r["FitBite Hostel Bowl"], False, "https://images.unsplash.com/photo-1553530666-ba11a7da3888?auto=format&fit=crop&w=800&q=80"),
        ("Onion Bhajji & Mint Dip", "Crispy gram-flour onion fritters served hot with spicy green chutney.", "Snacks", "Vegan", 38, 310, 7.0, 39.0, 14.0, 4.4, 14, False, True, "Under ₹40, Rainy Day", r["Chai & Chaat Junction"], False, "https://images.unsplash.com/photo-1601050690597-df0568f70950?auto=format&fit=crop&w=800&q=80"),

        # Dinner (8 items)
        ("Dal Khichdi & Papad Bowl", "Comforting moong dal and rice khichdi tempered with cumin & garlic.", "Dinner", "Vegan", 65, 410, 14.0, 68.0, 8.0, 4.6, 18, False, True, "Light Dinner, Hostel Classic", r["Hostel Tiffin Hub"], False, "https://images.unsplash.com/photo-1596797038530-2c107229654b?auto=format&fit=crop&w=800&q=80"),
        ("4 Chapati + Paneer Butter Masala", "Soft rotis with creamy tomato paneer gravy and salad.", "Dinner", "Vegetarian", 98, 640, 22.0, 74.0, 26.0, 4.6, 24, True, False, "High Protein, Under ₹100", r["Punjabi Rasoi Dhaba"], True, "https://images.unsplash.com/photo-1631452180519-c014fe946bc7?auto=format&fit=crop&w=800&q=80"),
        ("3 Chapati + Chicken Curry", "Home-style spiced chicken curry served with 3 whole-wheat rotis.", "Dinner", "Non-Vegetarian", 105, 590, 34.0, 62.0, 19.0, 4.6, 25, True, False, "High Protein, Filling", r["Campus Zaika"], True, "https://images.unsplash.com/photo-1603894584373-5ac82b2ae398?auto=format&fit=crop&w=800&q=80"),
        ("Tofu & Chickpea Buddha Bowl", "Roasted spiced tofu, chickpeas, brown rice, spinach & tahini drizzle.", "Dinner", "Vegan", 95, 430, 24.0, 48.0, 14.0, 4.8, 20, True, True, "Vegan, High Protein, Low Calorie", r["Green Leaf Vegan Mess"], False, "https://images.unsplash.com/photo-1540420773420-3366772f4999?auto=format&fit=crop&w=800&q=80"),
        ("Set Dosa & Veg Kurma (3 pcs)", "Spongy soft dosas paired with coconut vegetable kurma.", "Dinner", "Vegan", 58, 390, 9.0, 64.0, 10.0, 4.5, 17, False, True, "Under ₹60, Light", r["Dosa Plaza Express"], False, "https://images.unsplash.com/photo-1668236543090-82eba5ee5976?auto=format&fit=crop&w=800&q=80"),
        ("Soya Keema & 3 Rotis", "High-protein minced soya masala cooked in dhaba spices with 3 rotis.", "Dinner", "Vegan", 68, 460, 28.0, 62.0, 9.0, 4.5, 19, True, False, "Budget High Protein, Under ₹70", r["Green Leaf Vegan Mess"], True, "https://images.unsplash.com/photo-1585937421612-70a008356fbe?auto=format&fit=crop&w=800&q=80"),
        ("Tandoori Chicken Half + Mint Salad", "Smoky yoghurt-marinated grilled chicken with crisp cucumber mint salad.", "Dinner", "Non-Vegetarian", 145, 440, 42.0, 12.0, 18.0, 4.8, 25, True, True, "Ultra High Protein, Low Carb", r["FitBite Hostel Bowl"], False, "https://images.unsplash.com/photo-1599487488170-d11ec9c172f0?auto=format&fit=crop&w=800&q=80"),
        ("2 Egg Omelette + 2 Rotis + Dal", "Budget dinner combo with masala omelette, hot dal & two rotis.", "Dinner", "Non-Vegetarian", 74, 490, 23.0, 56.0, 16.0, 4.5, 18, True, False, "Budget Combo, Under ₹75", r["Hostel Tiffin Hub"], True, "https://images.unsplash.com/photo-1525351484163-7529414344d8?auto=format&fit=crop&w=800&q=80"),
    ]

    food_items: list[FoodItem] = []
    for row in food_catalog:
        (
            name, desc, cat, diet, price, cal, prot, carbs, fat, rating, mins,
            hp, lc, tags, rest_id, is_combo, img
        ) = row
        food_items.append(
            FoodItem(
                restaurant_id=rest_id,
                name=name,
                description=desc,
                category=cat,
                diet_type=diet,
                price=float(price),
                calories=cal,
                protein_g=prot,
                carbs_g=carbs,
                fat_g=fat,
                rating=rating,
                prep_delivery_mins=mins,
                is_high_protein=hp,
                is_low_calorie=lc,
                tags=tags,
                is_combo=is_combo,
                image_url=img,
            )
        )
    db.add_all(food_items)
    db.flush()

    # 4. 10 Simulated Offers
    future_date = today + timedelta(days=30)
    offers = [
        Offer(
            restaurant_id=None,
            code="HOSTEL20",
            title="Flat 20% Off Hostel Meals (Simulated)",
            description="Save 20% up to ₹40 on any campus order above ₹80. Simulated student offer.",
            discount_type="percent",
            discount_value=20.0,
            min_order_amount=80.0,
            max_discount=40.0,
            valid_until=future_date,
            badge="Simulated Student Saver",
            is_simulated=True,
        ),
        Offer(
            restaurant_id=r["Anna's South Kitchen"],
            code="ANNA15",
            title="₹15 Off South Indian Breakfasts",
            description="Instant ₹15 discount on Idli, Vada & Mini Meals above ₹45.",
            discount_type="flat",
            discount_value=15.0,
            min_order_amount=45.0,
            max_discount=15.0,
            valid_until=future_date,
            badge="Simulated Breakfast Deal",
            is_simulated=True,
        ),
        Offer(
            restaurant_id=r["Biryani Blues Express"],
            code="BIRYANI30",
            title="₹30 Off Biryani Combos",
            description="Flat ₹30 discount on orders above ₹100 at Biryani Blues Express.",
            discount_type="flat",
            discount_value=30.0,
            min_order_amount=100.0,
            max_discount=30.0,
            valid_until=future_date,
            badge="Simulated Combo Deal",
            is_simulated=True,
        ),
        Offer(
            restaurant_id=r["FitBite Hostel Bowl"],
            code="PROFIT25",
            title="25% Off High-Protein Bowls",
            description="Student gym-saver deal: 25% off up to ₹35 on orders above ₹70.",
            discount_type="percent",
            discount_value=25.0,
            min_order_amount=70.0,
            max_discount=35.0,
            valid_until=future_date,
            badge="Simulated Fitness Offer",
            is_simulated=True,
        ),
        Offer(
            restaurant_id=r["Hostel Tiffin Hub"],
            code="TIFFIN12",
            title="₹12 Off Daily Tiffins",
            description="Flat ₹12 off homestyle Dal, Rajma & Khichdi bowls above ₹60.",
            discount_type="flat",
            discount_value=12.0,
            min_order_amount=60.0,
            max_discount=12.0,
            valid_until=future_date,
            badge="Simulated Tiffin Saver",
            is_simulated=True,
        ),
        Offer(
            restaurant_id=r["Chai & Chaat Junction"],
            code="CHAI10",
            title="₹10 Off Evening Chai & Snacks",
            description="Save ₹10 on evening snacks above ₹35.",
            discount_type="flat",
            discount_value=10.0,
            min_order_amount=35.0,
            max_discount=10.0,
            valid_until=future_date,
            badge="Simulated Snack Deal",
            is_simulated=True,
        ),
        Offer(
            restaurant_id=r["Campus Zaika"],
            code="ZAIKA20",
            title="20% Off Rolls & Curries",
            description="20% off up to ₹25 on orders ₹65 and above.",
            discount_type="percent",
            discount_value=20.0,
            min_order_amount=65.0,
            max_discount=25.0,
            valid_until=future_date,
            badge="Simulated Campus Deal",
            is_simulated=True,
        ),
        Offer(
            restaurant_id=r["Dosa Plaza Express"],
            code="DOSA15",
            title="₹15 Off Crispy Dosas",
            description="Flat ₹15 off Masala Dosa, Uttapam & Set Dosa orders above ₹48.",
            discount_type="flat",
            discount_value=15.0,
            min_order_amount=48.0,
            max_discount=15.0,
            valid_until=future_date,
            badge="Simulated Dosa Fest",
            is_simulated=True,
        ),
        Offer(
            restaurant_id=r["Green Leaf Vegan Mess"],
            code="GREEN20",
            title="20% Off Plant-Based Bowls",
            description="20% off up to ₹25 on Vegan Mess orders above ₹45.",
            discount_type="percent",
            discount_value=20.0,
            min_order_amount=45.0,
            max_discount=25.0,
            valid_until=future_date,
            badge="Simulated Vegan Deal",
            is_simulated=True,
        ),
        Offer(
            restaurant_id=None,
            code="GROUPFREE",
            title="₹25 Group Order Delivery Credit",
            description="Simulated group-ordering discount on combined hostel orders above ₹160.",
            discount_type="flat",
            discount_value=25.0,
            min_order_amount=160.0,
            max_discount=25.0,
            valid_until=future_date,
            badge="Simulated Group Offer",
            is_simulated=True,
        ),
    ]
    db.add_all(offers)
    db.flush()

    # 5. 24 Sample Expense Records for Aarav (spread across current month up to today)
    # Designed so Aarav (₹3,000 budget) has realistic spending (~₹1,850 by mid-month) and >5 days for Scikit-learn!
    sample_expenses_spec = [
        (0, "Idli Sambar Breakfast", "Breakfast", 35.0, "Prototype Order"),
        (0, "Rajma Chawal Bowl", "Lunch", 75.0, "Prototype Order"),
        (0, "Masala Chai & Bun Maska", "Snacks", 35.0, "Manual"),
        (1, "Kanda Poha", "Breakfast", 30.0, "Manual"),
        (1, "Chicken Biryani Half", "Lunch", 125.0, "Prototype Order"),
        (1, "Dal Khichdi Bowl", "Dinner", 65.0, "Prototype Order"),
        (2, "Double Egg Bhurji & Pav", "Breakfast", 65.0, "Prototype Order"),
        (2, "South Indian Mini Meals", "Lunch", 85.0, "Manual"),
        (3, "Samosa Chaat", "Snacks", 45.0, "Manual"),
        (3, "3 Chapati + Chicken Curry", "Dinner", 110.0, "Prototype Order"),
        (4, "Masala Dosa", "Breakfast", 55.0, "Prototype Order"),
        (4, "Egg Curry & Jeera Rice", "Lunch", 85.0, "Prototype Order"),
        (5, "Sprouts & Chana Salad", "Snacks", 45.0, "Manual"),
        (5, "Soya Keema & Rotis", "Dinner", 68.0, "Prototype Order"),
        (6, "Aloo Paratha & Curd", "Breakfast", 60.0, "Manual"),
        (6, "Grilled Chicken Quinoa Salad", "Lunch", 125.0, "Prototype Order"),
        (7, "Double Egg Kathi Roll", "Snacks", 65.0, "Prototype Order"),
        (8, "2 Egg Omelette + Rotis + Dal", "Dinner", 74.0, "Prototype Order"),
        (9, "Ghee Podi Idli", "Breakfast", 48.0, "Manual"),
        (10, "Chole Chawal Combo", "Lunch", 68.0, "Prototype Order"),
        (11, "Paneer Tikka Wrap", "Snacks", 85.0, "Group Order"),
        (12, "3 Chapati + Paneer Butter Masala", "Dinner", 98.0, "Prototype Order"),
        (13, "Boiled Egg & Oats Bowl", "Breakfast", 72.0, "Prototype Order"),
        (14, "Tandoori Chicken & Salad", "Dinner", 145.0, "Prototype Order"),
    ]

    span_days = max(1, today.day)
    for idx, (day_offset_seed, title, cat, amt, source) in enumerate(sample_expenses_spec):
        # Distribute cleanly between day 1 and today so all 24 records fall in current month <= today
        mapped_day = min(today.day, 1 + ((idx * span_days) // len(sample_expenses_spec)))
        exp_date = month_start.replace(day=mapped_day)
        db.add(
            Expense(
                student_id=aarav.id,
                title=title,
                category=cat,
                amount=amt,
                expense_date=exp_date,
                source=source,
                notes="Seeded campus meal record",
            )
        )

    # Seed 8 expenses for Ananya as well
    ananya_specs = [
        ("Steamed Idli Sambar", "Breakfast", 35.0),
        ("Curd Rice & Pickle", "Lunch", 48.0),
        ("Masala Chai & Bun", "Snacks", 35.0),
        ("Dal Khichdi Bowl", "Dinner", 65.0),
        ("Masala Dosa", "Breakfast", 55.0),
        ("South Indian Mini Meals", "Lunch", 85.0),
        ("Moong Sprouts Salad", "Snacks", 45.0),
        ("Set Dosa & Kurma", "Dinner", 58.0),
    ]
    for idx, (title, cat, amt) in enumerate(ananya_specs):
        mapped_day = min(today.day, 1 + ((idx * span_days) // len(ananya_specs)))
        db.add(
            Expense(
                student_id=ananya.id,
                title=title,
                category=cat,
                amount=amt,
                expense_date=month_start.replace(day=mapped_day),
                source="Prototype Order",
                notes="Seeded veg campus meal record",
            )
        )

    # 6. Seed Sample Orders
    db.add_all([
        Order(
            student_id=aarav.id,
            food_item_id=food_items[12].id,
            restaurant_id=food_items[12].restaurant_id,
            quantity=1,
            subtotal=115.0,
            delivery_fee=25.0,
            discount_amount=30.0,
            total_amount=110.0,
            offer_code="BIRYANI30",
            status="Simulated Confirmed",
        ),
        Order(
            student_id=aarav.id,
            food_item_id=food_items[1].id,
            restaurant_id=food_items[1].restaurant_id,
            quantity=1,
            subtotal=55.0,
            delivery_fee=12.0,
            discount_amount=15.0,
            total_amount=52.0,
            offer_code="ANNA15",
            status="Simulated Confirmed",
        ),
    ])

    # 7. Seed Active Demo Group Order
    demo_group = GroupOrder(
        code="HOSTEL4B",
        title="Block 4 Late-Night Study Order",
        hostel_drop_point="Hostel Block 4 Main Porch",
        creator_student_id=aarav.id,
        restaurant_id=r["Campus Zaika"],
        delivery_fee=18.0,
        discount_amount=20.0,
        status="Open",
    )
    db.add(demo_group)
    db.flush()

    db.add_all([
        GroupMember(
            group_order_id=demo_group.id,
            member_name="Aarav Sharma",
            student_id=aarav.id,
            food_item_id=food_items[23].id,
            item_name=food_items[23].name,
            item_price=food_items[23].price,
            quantity=1,
        ),
        GroupMember(
            group_order_id=demo_group.id,
            member_name="Rohan Verma",
            student_id=None,
            food_item_id=food_items[22].id,
            item_name=food_items[22].name,
            item_price=food_items[22].price,
            quantity=1,
        ),
        GroupMember(
            group_order_id=demo_group.id,
            member_name="Karthik R",
            student_id=None,
            food_item_id=food_items[15].id,
            item_name=food_items[15].name,
            item_price=food_items[15].price,
            quantity=1,
        ),
    ])

    # 8. Seed Budget History (previous 3 months)
    for m_back, spent in [(3, 2890.0), (2, 3120.0), (1, 2740.0)]:
        prev_month = (month_start - timedelta(days=28 * m_back)).strftime("%Y-%m")
        db.add(
            BudgetHistory(
                student_id=aarav.id,
                month_label=prev_month,
                monthly_budget=3000.0,
                total_spent=spent,
                savings=round(3000.0 - spent, 2),
            )
        )
        db.add(
            BudgetHistory(
                student_id=ananya.id,
                month_label=prev_month,
                monthly_budget=3600.0,
                total_spent=round(spent * 0.95, 2),
                savings=round(3600.0 - spent * 0.95, 2),
            )
        )

    db.commit()
