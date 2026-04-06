from fastapi import APIRouter, HTTPException
from typing import List
import uuid
from models import InventoryItem, InventoryItemCreate
from database import inventory_db

router = APIRouter(prefix="/inventory", tags=["inventory"])

@router.get("/", response_model=List[InventoryItem])
def get_inventory():
    return inventory_db

@router.post("/", response_model=InventoryItem)
def create_item(item: InventoryItemCreate):
    new_id = f"inv_{str(uuid.uuid4())[:8]}"
    new_item = item.model_dump()
    new_item["id"] = new_id
    
    if isinstance(new_item["name"], str):
        from deep_translator import GoogleTranslator
        try:
            name_str = new_item["name"]
            hi_trans = GoogleTranslator(source='auto', target='hi').translate(name_str)
            kn_trans = GoogleTranslator(source='auto', target='kn').translate(name_str)
            # Use original as EN if it's ascii/english, else try to translate to EN
            en_trans = name_str if name_str.isascii() else GoogleTranslator(source='auto', target='en').translate(name_str)
            new_item["name"] = {"en": en_trans, "hi": hi_trans, "kn": kn_trans}
        except:
            new_item["name"] = {"en": new_item["name"], "hi": new_item["name"], "kn": new_item["name"]}
            
    inventory_db.append(new_item)
    return new_item

@router.put("/{item_id}")
def update_item(item_id: str, stock_update: int = None, price_update: float = None):
    for item in inventory_db:
        if item["id"] == item_id:
            if stock_update is not None:
                item["stock"] = stock_update
            if price_update is not None:
                item["price"] = price_update
            return item
    raise HTTPException(status_code=404, detail="Item not found")

@router.delete("/{item_id}")
def delete_item(item_id: str):
    for i, item in enumerate(inventory_db):
        if item["id"] == item_id:
            del inventory_db[i]
            return {"success": True}
    raise HTTPException(status_code=404, detail="Item not found")
