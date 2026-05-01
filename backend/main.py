from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import pandas as pd
import joblib
from typing import Dict, Any
import json

# 1. Initialize the FastAPI app and Groq Client
app = FastAPI(title="Fraud Detection API")

# Enable CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], 
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# 2. Load your trained model when the server starts
try:
    model = joblib.load("fraud_model.pkl")
    print("Model loaded successfully!")
except Exception as e:
    print(f"Error loading model: {e}")

MODEL_FEATURES = list(getattr(model, "feature_names_in_", []))

# 3. Define the data structure
class TransactionData(BaseModel):
    features: Dict[str, float]

# 4. Generate a fast, local fraud explanation
def generate_fraud_report(transaction_details):
    amount = transaction_details.get("amt", transaction_details.get("Amount", 0))
    merchant = transaction_details.get("merch_long", "unknown location")
    return (
        "High-risk activity detected based on the model output and transaction context. "
        f"The transaction amount is {amount}, which should be reviewed immediately. "
        f"Recommend placing a temporary block on the card and verifying the merchant details near {merchant}."
    )

# 5. Create the prediction endpoint
@app.post("/predict")
async def predict_fraud(data: TransactionData):
    try:
        # Convert the incoming JSON dictionary into a Pandas DataFrame
        df = pd.DataFrame([data.features])
        if MODEL_FEATURES:
            df = df.reindex(columns=MODEL_FEATURES)
        
        # Pass the data to the XGBoost model
        prediction = model.predict(df)
        result = int(prediction[0])
        
        # Return a clean JSON response with the NLP report if it's fraud
        if result == 1:
            report = generate_fraud_report(data.features)
            return {
                "status": "Fraud", 
                "message": "Anomalous transaction detected.",
                "report": report
            }
        else:
            return {
                "status": "Legitimate", 
                "message": "Transaction appears normal.",
                "report": None
            }
            
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

# Root endpoint
@app.get("/")
def read_root():
    return {"message": "Fraud Detection Backend with NLP is running."}