from fastapi import APIRouter, BackgroundTasks, HTTPException
from typing import List
import uuid
import re
import asyncio
from datetime import datetime
from models import Transaction, TransactionCreate
from pydantic import BaseModel
from database import transactions_db, inventory_db

class SMSVerifyRequest(BaseModel):
    sms_text: str
    transaction_id: str | None = None

router = APIRouter(prefix="/transactions", tags=["transactions"])

@router.get("/", response_model=List[Transaction])
def get_transactions():
    return sorted(transactions_db, key=lambda x: x["timestamp"], reverse=True)

async def auto_verify_sms(txn_id: str, expected_amount: float):
    # Simulate a network delay of SMS arriving
    await asyncio.sleep(4)
    # Automatically verify transaction
    for txn in transactions_db:
        if txn["id"] == txn_id:
            # Simulate 90% success rate, 10% mismatch
            import random
            if random.random() > 0.1:
                txn["status"] = "Success"
                txn["total_amount"] = expected_amount
            else:
                txn["status"] = "Mismatch"
                txn["total_amount"] = expected_amount - max(10, expected_amount * 0.1) # Simulate short amount
            break

@router.post("/", response_model=Transaction)
def create_transaction(txn: TransactionCreate, background_tasks: BackgroundTasks):
    new_id = f"txn_{str(uuid.uuid4())[:8]}"
    now = datetime.now().isoformat()
    
    status = "Success"
    if txn.payment_method == "UPI":
        status = "Pending_UPI"
        background_tasks.add_task(auto_verify_sms, new_id, txn.expected_amount)
        
    elif abs(txn.expected_amount - txn.total_amount) > 0.1:
        status = "Mismatch"
        
    new_txn = {
        "id": new_id,
        "timestamp": now,
        "items": [item.model_dump() for item in txn.items],
        "total_amount": txn.total_amount,
        "expected_amount": txn.expected_amount,
        "payment_method": txn.payment_method,
        "status": status
    }
    
    # Update inventory stock
    for item in txn.items:
        for inv in inventory_db:
            if inv["id"] == item.item_id:
                inv["stock"] -= item.qty
                # allow negative stock for test purposes, or enforce min 0
                if inv["stock"] < 0:
                    inv["stock"] = 0
                
    transactions_db.append(new_txn)
    return new_txn

@router.get("/{txn_id}")
def get_transaction(txn_id: str):
    for txn in transactions_db:
        if txn["id"] == txn_id:
            return txn
    raise HTTPException(status_code=404, detail="Transaction not found")

@router.post("/verify-sms")
def verify_sms(payload: SMSVerifyRequest):
    # Basic Regex to find amount in SMS
    # Matches formats like Rs. 500, INR 500.00, Rs500
    match = re.search(r'(?:Rs\.?|INR)\s*(\d+(?:\.\d{1,2})?)', payload.sms_text, re.IGNORECASE)
    
    if not match:
        return {"success": False, "message": "Could not detect amount in SMS."}
        
    extracted_amount = float(match.group(1))
    
    # Check for "credited" or "received" keywords
    if "credited" not in payload.sms_text.lower() and "received" not in payload.sms_text.lower():
        return {"success": False, "message": "SMS does not indicate money was credited.", "extracted_amount": extracted_amount}
        
    # Find transaction
    txn_to_update = None
    if payload.transaction_id:
        txn_to_update = next((t for t in transactions_db if t["id"] == payload.transaction_id), None)
    else:
        # Get latest UPI transaction
        upi_txns = [t for t in transactions_db if t["payment_method"] == "UPI"]
        if upi_txns:
            txn_to_update = max(upi_txns, key=lambda x: x["timestamp"])
            
    if not txn_to_update:
        return {"success": False, "message": "No transaction found to verify."}
        
    if abs(txn_to_update["expected_amount"] - extracted_amount) <= 0.1:
        txn_to_update["status"] = "Success"
        txn_to_update["total_amount"] = extracted_amount  # Update actual received to match
        return {"success": True, "message": f"Payment of ₹{extracted_amount} verified successfully!", "transaction_id": txn_to_update["id"], "amount": extracted_amount}
    else:
        txn_to_update["status"] = "Mismatch"
        txn_to_update["total_amount"] = extracted_amount
        return {"success": False, "message": f"Mismatch! Expected ₹{txn_to_update['expected_amount']} but SMS says ₹{extracted_amount}.", "transaction_id": txn_to_update["id"], "amount": extracted_amount}
