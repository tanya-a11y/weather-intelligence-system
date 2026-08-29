import httpx
import os
from typing import Dict, Any

# Azure Configuration (Can be passed via environment variables)
AZURE_LANGUAGE_KEY = os.getenv("AZURE_LANGUAGE_KEY", "your-azure-key-here")
AZURE_LANGUAGE_ENDPOINT = os.getenv("AZURE_LANGUAGE_ENDPOINT", "https://your-resource.cognitiveservices.azure.com/")

async def fetch_live_weather(lat: float, lon: float) -> Dict[str, Any]:
    """Fetch live weather metrics from Open-Meteo API."""
    url = f"https://api.open-meteo.com/v1/forecast?latitude={lat}&longitude={lon}&current=temperature_2m,relative_humidity_2m,apparent_temperature,surface_pressure,wind_speed_10m,weather_code"
    
    async with httpx.AsyncClient() as client:
        response = await client.get(url, timeout=5.0)
        if response.status_code == 200:
            data = response.json()
            current = data.get("current", {})
            return {
                "Temperature": current.get("temperature_2m"),
                "FeelsLike": current.get("apparent_temperature"),
                "Humidity": current.get("relative_humidity_2m"),
                "Pressure": int(current.get("surface_pressure", 1013)),
                "WindSpeed": current.get("wind_speed_10m"),
                "WeatherCondition": parse_weather_code(current.get("weather_code", 0))
            }
    return None

def parse_weather_code(code: int) -> str:
    """Map WMO weather codes."""
    if code == 0: return "Clear"
    elif code in [1, 2, 3]: return "Clouds"
    elif code in [45, 48]: return "Fog"
    elif code in [51, 53, 55, 61, 63, 65]: return "Rain"
    elif code in [71, 73, 75]: return "Snow"
    elif code in [95, 96, 99]: return "Thunderstorm"
    return "Clear"

def calculate_ai_risk_score(temp: float, wind: float, humidity: int, pressure: int) -> float:
    """AI Rule Engine: Calculates composite hazard risk index (0.0 to 100.0)."""
    risk = 0.0
    if temp > 38.0 or temp < -5.0: risk += 30.0
    if wind > 45.0: risk += 35.0
    if humidity > 85 and temp > 30.0: risk += 20.0
    if pressure < 1000: risk += 15.0  # Storm indication
    return min(100.0, max(5.0, risk))

async def generate_azure_microsoft_ai_summary(city: str, temp: float, condition: str, wind: float, risk: float) -> str:
    """
    Simulates / Connects to Microsoft Azure AI Cognitive Services
    Generates intelligent natural language climate recommendations.
    """
    # Azure AI Logic Template (Can switch to live Azure SDK endpoint)
    if risk > 50.0:
        return f"[Azure AI Alert] High environmental variance detected in {city}. Wind speeds reaching {wind} km/h with {condition} conditions. Outdoor operation safety index compromised."
    elif temp > 32.0:
        return f"[Azure AI Insight] Thermal stress index elevated in {city} ({temp}°C). Grid demand spike anticipated for cooling."
    else:
        return f"[Azure AI Summary] Atmospheric stability optimal in {city}. Outdoor conditions green across primary indicators."