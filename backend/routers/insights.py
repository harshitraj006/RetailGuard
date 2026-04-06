from fastapi import APIRouter
from typing import List
from models import InsightAlert
from services.ai_insights import generate_insights, generate_advice
from deep_translator import GoogleTranslator
from datetime import datetime, timedelta
from database import transactions_db

router = APIRouter(prefix="/insights", tags=["insights"])

def translate_str(text: str, lang: str):
    if lang == 'en' or not lang: return text
    try:
        return GoogleTranslator(source='en', target=lang).translate(text)
    except:
        return text

@router.get("/", response_model=List[InsightAlert])
def get_insights(lang: str = "en"):
    insights = generate_insights()
    for ins in insights:
        ins["title"] = translate_str(ins["title"], lang)
        ins["description"] = translate_str(ins["description"], lang)
        
    # Return sorted by severity (high > medium > low) and newest first
    severity_rank = {"high": 3, "medium": 2, "low": 1}
    return sorted(insights, key=lambda x: (severity_rank.get(x["severity"], 0), x["timestamp"]), reverse=True)

@router.get("/advice")
def get_advice(lang: str = "en"):
    advice_list = generate_advice()
    translated_advice = [translate_str(a, lang) for a in advice_list]
    return {"advice": translated_advice}

@router.get("/stats")
def get_stats():
    now = datetime.now()
    today_str = now.strftime("%Y-%m-%d")
    yesterday_str = (now - timedelta(days=1)).strftime("%Y-%m-%d")
    
    today_sales = 0
    yesterday_sales = 0
    
    daily_map = {}
    for i in range(30):
        d = (now - timedelta(days=i)).strftime("%Y-%m-%d")
        daily_map[d] = 0
        
    for txn in transactions_db:
        if txn.get('status') == 'Success':
            t_date = txn['timestamp'][:10]
            amt = txn['total_amount']
            
            if t_date == today_str:
                today_sales += amt
            elif t_date == yesterday_str:
                yesterday_sales += amt
                
            if t_date in daily_map:
                daily_map[t_date] += amt
                
    if yesterday_sales > 0:
        growth = ((today_sales - yesterday_sales) / yesterday_sales) * 100
        growth_str = f"↑ {growth:.1f}%" if growth >= 0 else f"↓ {abs(growth):.1f}%"
    else:
        growth_str = f"↑ 100%" if today_sales > 0 else "0%"
        
    weekly_chart = []
    for i in range(6, -1, -1):
        d = (now - timedelta(days=i)).strftime("%Y-%m-%d")
        day_name = (now - timedelta(days=i)).strftime("%a")
        weekly_chart.append({"name": day_name, "sales": daily_map.get(d, 0)})
        
    monthly_chart = []
    for i in range(29, -1, -1):
        d = (now - timedelta(days=i)).strftime("%Y-%m-%d")
        day_name = (now - timedelta(days=i)).strftime("%b %d")
        monthly_chart.append({"name": day_name, "sales": daily_map.get(d, 0)})

    return {
        "today_sales": today_sales,
        "growth_percentage": growth_str,
        "weekly_chart": weekly_chart,
        "monthly_chart": monthly_chart
    }
