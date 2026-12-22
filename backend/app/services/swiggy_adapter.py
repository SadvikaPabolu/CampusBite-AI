"""
Swiggy & External Food Platform Integration Architecture.

Defines a clean provider interface so future live Swiggy Partner/Discovery APIs
for restaurant listings, live menus, delivery fees, promotions, and order placement
can replace or augment the SimulatedCampusProvider without altering API routes or UI.
"""

from abc import ABC, abstractmethod
from dataclasses import dataclass
from sqlalchemy.orm import Session
from app.models import FoodItem, Offer, Restaurant


@dataclass
class ProviderMetadata:
    provider_name: str
    is_simulated: bool
    capabilities: list[str]
    disclaimer: str


class FoodPlatformProvider(ABC):
    """Abstract integration contract for restaurant, menu, offer, and order services."""

    @abstractmethod
    def get_metadata(self) -> ProviderMetadata:
        ...

    @abstractmethod
    def list_restaurants(self, db: Session) -> list[Restaurant]:
        ...

    @abstractmethod
    def list_menu_items(self, db: Session) -> list[FoodItem]:
        ...

    @abstractmethod
    def list_offers(self, db: Session) -> list[Offer]:
        ...

    @abstractmethod
    def estimate_delivery_fee(self, restaurant: Restaurant, group_size: int = 1) -> float:
        ...


class SimulatedCampusProvider(FoodPlatformProvider):
    """Local SQLite/MySQL-backed simulated food discovery & order provider for prototype use."""

    def get_metadata(self) -> ProviderMetadata:
        return ProviderMetadata(
            provider_name="CampusBite Simulated Campus Catalog",
            is_simulated=True,
            capabilities=[
                "restaurant_listings",
                "menu_nutrition_catalog",
                "simulated_order_checkout",
                "delivery_fee_splitting",
                "simulated_promotional_offers",
            ],
            disclaimer=(
                "Prototype mode: Restaurants, prices, offers, and checkout flows are simulated locally. "
                "No live Swiggy API connection is active."
            ),
        )

    def list_restaurants(self, db: Session) -> list[Restaurant]:
        return db.query(Restaurant).order_by(Restaurant.rating.desc()).all()

    def list_menu_items(self, db: Session) -> list[FoodItem]:
        return db.query(FoodItem).all()

    def list_offers(self, db: Session) -> list[Offer]:
        return db.query(Offer).all()

    def estimate_delivery_fee(self, restaurant: Restaurant, group_size: int = 1) -> float:
        base_fee = float(restaurant.delivery_fee)
        return round(base_fee / max(1, group_size), 2)


def get_food_provider() -> FoodPlatformProvider:
    """Factory returning active provider; swap with LiveSwiggyAPIAdapter when credentials exist."""
    return SimulatedCampusProvider()
