from fastapi import FastAPI
import os
from dotenv import load_dotenv

# Load configuration from .env file
load_dotenv()

app = FastAPI(
    title=os.getenv("APP_NAME", "AI Weather Intelligence API"),
    version="1.0.0"
)

@app.get("/health")
def health_check():
    return {
        "status": "online",
        "message": "AI Weather Intelligence API engine is operational!",
        "version": "1.0.0"
    }
