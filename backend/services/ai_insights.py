import pandas as pd
from sklearn.ensemble import IsolationForest
import uuid
from datetime import datetime
from database import inventory_db, transactions_db, insights_db
import random

def generate_insights():
    insights_db.clear()
    
    # 1. Stock Shortage Detection
    # Calculate average daily sales per item over the last 7 days
    if not transactions_db:
        return insights_db
        
    df_txns = pd.DataFrame(transactions_db)
    df_txns['date'] = pd.to_datetime(df_txns['timestamp']).dt.date
    
    # Explode items to get daily qty per item
    items_list = []
    for _, row in df_txns.iterrows():
        for item in row['items']:
            items_list.append({
                'date': row['date'],
                'item_id': item['item_id'],
                'qty': item['qty']
            })
            
    if not items_list:
        return insights_db
        
    df_items = pd.DataFrame(items_list)
    daily_sales = df_items.groupby(['item_id', 'date'])['qty'].sum().reset_index()
    avg_daily_sales = daily_sales.groupby('item_id')['qty'].mean().reset_index()
    
    for inv in inventory_db:
        # Handle dict names for insights title
        item_name = inv['name'].get('en', str(inv['name'])) if isinstance(inv['name'], dict) else inv['name']
        
        # Check basic threshold
        if inv['stock'] <= inv['reorder_level']:
            insights_db.append({
                "id": f"alert_{str(uuid.uuid4())[:8]}",
                "type": "stock_shortage",
                "title": f"Low Stock: {item_name}",
                "description": f"Only {inv['stock']} left. Reorder level is {inv['reorder_level']}.",
                "timestamp": datetime.now().isoformat(),
                "severity": "high" if inv['stock'] == 0 else "medium"
            })
            continue
            
        # Predictive shortage using run rate
        item_sales = avg_daily_sales[avg_daily_sales['item_id'] == inv['id']]
        if not item_sales.empty:
            avg_rate = item_sales.iloc[0]['qty']
            if avg_rate > 0:
                days_left = inv['stock'] / avg_rate
                if days_left <= 3:
                    insights_db.append({
                        "id": f"alert_{str(uuid.uuid4())[:8]}",
                        "type": "stock_shortage",
                        "title": f"Predicted Shortage: {item_name}",
                        "description": f"Selling fast (~{avg_rate:.1f}/day). Stock will run out in {days_left:.1f} days.",
                        "timestamp": datetime.now().isoformat(),
                        "severity": "medium"
                    })

    # 2. Payment Mismatch Detection
    for txn in transactions_db:
        if txn['status'] == 'Mismatch':
            insights_db.append({
                "id": f"alert_{str(uuid.uuid4())[:8]}",
                "type": "payment_mismatch",
                "title": "Payment Mismatch Detected",
                "description": f"Transaction {txn['id']} expected ₹{txn['expected_amount']} but received ₹{txn['total_amount']} ({txn['payment_method']}).",
                "timestamp": txn['timestamp'],
                "severity": "high"
            })

    # 3. Smart Insights: Anomaly Detection on sales
    daily_total_sales = df_txns.groupby('date')['total_amount'].sum().reset_index()
    if len(daily_total_sales) >= 5: # Need enough data for Isolation Forest
        X = daily_total_sales[['total_amount']].values
        clf = IsolationForest(contamination=0.2, random_state=42)
        daily_total_sales['anomaly'] = clf.fit_predict(X)
        
        anomalies = daily_total_sales[daily_total_sales['anomaly'] == -1]
        for _, row in anomalies.iterrows():
            avg_sales = daily_total_sales[daily_total_sales['anomaly'] != -1]['total_amount'].mean()
            if row['total_amount'] < avg_sales * 0.5:
                desc = f"Sudden drop in sales on {row['date']}: ₹{row['total_amount']} (avg ~₹{avg_sales:.0f})"
            elif row['total_amount'] > avg_sales * 1.5:
                desc = f"Unusually high sales on {row['date']}: ₹{row['total_amount']} (avg ~₹{avg_sales:.0f})"
            else:
                desc = f"Abnormal sales pattern on {row['date']}: ₹{row['total_amount']}"
                
            insights_db.append({
                "id": f"alert_{str(uuid.uuid4())[:8]}",
                "type": "sales_anomaly",
                "title": "Unusual Sales Pattern",
                "description": desc,
                "timestamp": datetime.now().isoformat(),
                "severity": "low"
            })
            
    return insights_db

def generate_advice():
    if not transactions_db:
        return ["Your store is set up and ready! Run some sales through the POS to jumpstart the AI engine."]
        
    df_txns = pd.DataFrame(transactions_db)
    df_txns['date'] = pd.to_datetime(df_txns['timestamp']).dt.date
    
    pool = []
    
    aov = df_txns['total_amount'].mean()
    if aov > 0:
        pool.append(f"Your average order is ₹{aov:.1f}. Try placing complementary items near the checkout counter to boost this number.")
        
    upi_txns = df_txns[df_txns['payment_method'] == 'UPI']
    cash_txns = df_txns[df_txns['payment_method'] == 'Cash']
    
    if len(upi_txns) > len(cash_txns):
        pool.append(f"Digital payments are dominating your sales ({len(upi_txns)} vs {len(cash_txns)}). Keep your QR code clearly visible.")
    elif len(cash_txns) > 0:
        pool.append(f"Cash is flowing well ({len(cash_txns)} transactions). Make sure you keep enough loose change in the register.")

    max_txn = df_txns['total_amount'].max()
    if max_txn > aov * 1.5:
        pool.append(f"Great job! You had a high-value cart of ₹{max_txn:.1f}. Investigate what they bought to replicate this success.")
        
    items_list = []
    for _, row in df_txns.iterrows():
        for item in row['items']:
            items_list.append({'item_id': item['item_id'], 'qty': item['qty']})
            
    if items_list:
        df_items = pd.DataFrame(items_list)
        total_qty_sold = df_items.groupby('item_id')['qty'].sum().reset_index()
        top_item_row = total_qty_sold.sort_values(by='qty', ascending=False)
        
        top_id = top_item_row.iloc[0]['item_id']
        top_name = "Unknown"
        for inv in inventory_db:
            if inv["id"] == top_id:
                n = inv["name"]
                top_name = n.get("en", str(n)) if isinstance(n, dict) else str(n)
                break
        pool.append(f"'{top_name}' is flying off the shelves! Consider buying it in bulk from wholesalers to increase your profit margins.")
        
        if len(top_item_row) > 1:
            bot_id = top_item_row.iloc[-1]['item_id']
            count = top_item_row.iloc[-1]['qty']
            bot_name = "Unknown"
            for inv in inventory_db:
                if inv["id"] == bot_id:
                    n = inv["name"]
                    bot_name = n.get("en", str(n)) if isinstance(n, dict) else str(n)
                    break
            pool.append(f"Warning: '{bot_name}' is moving sluggishly (only {count} sold). Keep an eye on it or run a combo discount.")

    total_capital = sum(i['stock'] * i['price'] for i in inventory_db)
    if total_capital > 0:
        pool.append(f"You currently hold ₹{total_capital:.0f} tied up in inventory stock. Run promotions occasionally to liquidate slow movers.")

    daily_sales = df_txns.groupby('date')['total_amount'].sum().reset_index()
    if len(daily_sales) > 1:
        recent_sales = daily_sales.iloc[-1]['total_amount']
        prev_sales = daily_sales.iloc[-2]['total_amount']
        if recent_sales > prev_sales:
            pool.append(f"Solid growth today! Sales (₹{recent_sales}) beat the previous active day (₹{prev_sales}). Maintain the momentum.")
        else:
            pool.append(f"Sales dipped a bit (₹{recent_sales} vs ₹{prev_sales}). Push some high-margin products to boost checkout baskets.")

    random.shuffle(pool)
    return pool[:3] if pool else ["Keep logging transactions daily!"]
