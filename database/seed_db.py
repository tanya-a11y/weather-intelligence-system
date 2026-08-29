import sqlite3
import os
from datetime import datetime, timedelta
import random

DB_PATH = os.path.join(os.path.dirname(__file__), "weather.db")

def seed_database():
    print("Seeding database with initial weather data...")
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()

    # 1. Insert Initial Cities
    cities = [
        ("New York", "USA", 40.7128, -74.0060),
        ("London", "UK", 51.5074, -0.1278),
        ("Tokyo", "Japan", 35.6762, 139.6503),
        ("Sydney", "Australia", -33.8688, 151.2093),
        ("Mumbai", "India", 19.0760, 72.8777)
    ]

    for city, country, lat, lon in cities:
        cursor.execute(
            "INSERT OR IGNORE INTO Locations (CityName, Country, Latitude, Longitude) VALUES (?, ?, ?, ?)",
            (city, country, lat, lon)
        )
    conn.commit()

    # Get Location IDs
    cursor.execute("SELECT LocationID, CityName FROM Locations")
    locations = cursor.fetchall()

    conditions = ["Clear", "Clouds", "Rain", "Thunderstorm", "Snow", "Drizzle"]

    # 2. Insert WeatherData & Forecasts for each city
    now = datetime.now()
    for loc_id, city_name in locations:
        # Current Weather
        temp = round(random.uniform(15.0, 32.0), 1)
        feels_like = round(temp + random.uniform(-2.0, 3.0), 1)
        humidity = random.randint(40, 85)
        pressure = random.randint(1005, 1025)
        wind_speed = round(random.uniform(3.0, 18.0), 1)
        condition = random.choice(conditions)

        cursor.execute("""
            INSERT INTO WeatherData 
            (LocationID, Temperature, FeelsLike, Humidity, Pressure, WindSpeed, WindDirection, WeatherCondition, WeatherDescription)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, (loc_id, temp, feels_like, humidity, pressure, wind_speed, 180, condition, f"{condition} skies"))

        # 7-Day Forecast
        for i in range(1, 8):
            f_date = (now + timedelta(days=i)).strftime("%Y-%m-%d %H:%M:%S")
            temp_min = round(temp - random.uniform(3.0, 7.0), 1)
            temp_max = round(temp + random.uniform(2.0, 6.0), 1)
            precip = random.randint(0, 80)
            f_condition = random.choice(conditions)

            cursor.execute("""
                INSERT INTO Forecast 
                (LocationID, ForecastDate, TempMin, TempMax, Humidity, WeatherCondition, PrecipitationChance)
                VALUES (?, ?, ?, ?, ?, ?, ?)
            """, (loc_id, f_date, temp_min, temp_max, humidity, f_condition, precip))

        # Sample Alert for one city
        if city_name == "New York":
            cursor.execute("""
                INSERT INTO WeatherAlerts (LocationID, AlertType, Severity, Message, ExpiresAt)
                VALUES (?, ?, ?, ?, ?)
            """, (loc_id, "Heat Advisory", "Medium", "High humidity and temperatures expected to reach 34°C.", (now + timedelta(days=1)).strftime("%Y-%m-%d %H:%M:%S")))

        # Sample AI Insight
        cursor.execute("""
            INSERT INTO AIInsights (LocationID, InsightType, Summary, ConfidenceScore)
            VALUES (?, ?, ?, ?)
        """, (loc_id, "Temperature Trend", f"Expect steady warming over the next 48 hours in {city_name}.", 0.92))

    conn.commit()
    conn.close()
    print("Database seeding completed successfully!")

if __name__ == "__main__":
    seed_database()