from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from routers import inventory, transactions, insights

app = FastAPI(title="Intelligent Store Management API")

# Configure CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], # For development
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(inventory.router)
app.include_router(transactions.router)
app.include_router(insights.router)

@app.get("/")
def root():
    return {"message": "Store Management API is running"}
