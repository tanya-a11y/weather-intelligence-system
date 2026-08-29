import sqlite3
from pathlib import Path

DB_PATH = Path(__file__).resolve().parent.parent / "database" / "weather.db"

def get_db_connection():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn

def init_db():
    """Ensure database schema includes AI and Azure telemetry tables."""
    conn = get_db_connection()
    cursor = conn.cursor()
    
    # Table for storing Azure Microsoft AI Insights
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS AzureAIInsights (
        InsightID INTEGER PRIMARY KEY AUTOINCREMENT,
        LocationID INTEGER,
        InsightType TEXT,
        Summary TEXT,
        RiskScore REAL,
        GeneratedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
    """)
    conn.commit()
    conn.close()

# Initialize DB structure on import
init_db()

def fetch_one(query: str, params: tuple = ()):
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute(query, params)
    row = cursor.fetchone()
    conn.close()
    return dict(row) if row else None

def fetch_all(query: str, params: tuple = ()):
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute(query, params)
    rows = cursor.fetchall()
    conn.close()
    return [dict(row) for row in rows]