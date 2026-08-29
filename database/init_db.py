import sqlite3
import os

DB_PATH = os.path.join(os.path.dirname(__file__), "weather.db")
SCHEMA_PATH = os.path.join(os.path.dirname(__file__), "schema.sql")

def init_sqlite_db():
    print("Initializing SQLite Database...")
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()
    
    with open(SCHEMA_PATH, 'r') as f:
        schema_sql = f.read()
        
    cursor.executescript(schema_sql)
    conn.commit()
    conn.close()
    print(f"Success! SQLite Database created at: {DB_PATH}")

if __name__ == "__main__":
    init_sqlite_db()