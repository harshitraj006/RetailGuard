from pydantic import BaseModel
from typing import List, Optional
from datetime import datetime

class InventoryItem(BaseModel):
    id: str
    name: dict | str
    category: str
    stock: int
    reorder_level: int
    price: float

class InventoryItemCreate(BaseModel):
    name: dict | str
    category: str
    stock: int
    reorder_level: int
    price: float

class TransactionItem(BaseModel):
    item_id: str
    qty: int
    price_per_unit: float

class Transaction(BaseModel):
    id: str
    timestamp: str
    items: List[TransactionItem]
    total_amount: float
    expected_amount: float
    payment_method: str  # "UPI" or "Cash"
    status: str          # "Success", "Failed", "Mismatch"

class TransactionCreate(BaseModel):
    items: List[TransactionItem]
    total_amount: float
    expected_amount: float
    payment_method: str

class InsightAlert(BaseModel):
    id: str
    type: str # "stock_shortage", "payment_mismatch", "sales_anomaly"
    title: str
    description: str
    timestamp: str
    severity: str # "high", "medium", "low"
