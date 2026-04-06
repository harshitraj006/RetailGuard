# Mock in-memory database
import uuid
from datetime import datetime, timedelta

# Initial mock data
inventory_db = [
    {"id": "inv_1", "name": {"en": "Rice (1kg)", "hi": "चावल (1 किलो)", "kn": "ಅಕ್ಕಿ (1ಕೆಜಿ)"}, "category": "Groceries", "stock": 50, "reorder_level": 10, "price": 40.0},
    {"id": "inv_2", "name": {"en": "Sugar (1kg)", "hi": "चीनी (1 किलो)", "kn": "ಸಕ್ಕರೆ (1ಕೆಜಿ)"}, "category": "Groceries", "stock": 20, "reorder_level": 5, "price": 45.0},
    {"id": "inv_3", "name": {"en": "Cooking Oil (1L)", "hi": "खाना पकाने का तेल (1L)", "kn": "ಅಡುಗೆ ಎಣ್ಣೆ (1L)"}, "category": "Groceries", "stock": 5, "reorder_level": 15, "price": 120.0},
    {"id": "inv_4", "name": {"en": "Milk (1L)", "hi": "दूध (1L)", "kn": "ಹಾಲು (1L)"}, "category": "Dairy", "stock": 12, "reorder_level": 20, "price": 60.0},
]

# Let's seed some past transactions for AI testing
# generating events spanning the last 7 days
transactions_db = []
now = datetime.now()
for i in range(7):
    date = now - timedelta(days=i)
    transactions_db.append({
        "id": f"txn_{date.strftime('%Y%m%d')}_1",
        "timestamp": date.isoformat(),
        "items": [
            {"item_id": "inv_1", "qty": 2, "price_per_unit": 40.0},
            {"item_id": "inv_4", "qty": 5, "price_per_unit": 60.0}
        ],
        "total_amount": 380.0,
        "expected_amount": 380.0,
        "payment_method": "UPI",
        "status": "Success"
    })

insights_db = []
