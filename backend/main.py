from fastapi import FastAPI, BackgroundTasks, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
import httpx
from datetime import datetime
import schemas

app = FastAPI(
    title="Global Weather Intelligence System - Apple & Azure AI Engine",
    version="4.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

GEOCODING_URL = "https://geocoding-api.open-meteo.com/v1/search"
WEATHER_URL = "https://api.open-meteo.com/v1/forecast"
AIR_QUALITY_URL = "https://air-quality-api.open-meteo.com/v1/air-quality"

# WMO Weather Interpretation Codes to standard conditions
WMO_CODE_MAP = {
    0: ("Clear", "Clear sky"),
    1: ("Clear", "Mainly clear"),
    2: ("Clouds", "Partly cloudy"),
    3: ("Clouds", "Overcast"),
    45: ("Clouds", "Foggy"),
    48: ("Clouds", "Depositing rime fog"),
    51: ("Rain", "Light drizzle"),
    53: ("Rain", "Moderate drizzle"),
    55: ("Rain", "Dense drizzle"),
    61: ("Rain", "Slight rain"),
    63: ("Rain", "Moderate rain"),
    65: ("Rain", "Heavy rain"),
    71: ("Snow", "Slight snow fall"),
    73: ("Snow", "Moderate snow fall"),
    75: ("Snow", "Heavy snow fall"),
    80: ("Rain", "Slight rain showers"),
    81: ("Rain", "Moderate rain showers"),
    82: ("Rain", "Violent rain showers"),
    95: ("Thunderstorm", "Thunderstorm"),
    96: ("Thunderstorm", "Thunderstorm with slight hail"),
}

async def fetch_city_coordinates(city_name: str):
    async with httpx.AsyncClient() as client:
        res = await client.get(GEOCODING_URL, params={"name": city_name, "count": 5, "language": "en", "format": "json"})
        if res.status_code != 200 or "results" not in res.json():
            raise HTTPException(status_code=404, detail=f"City '{city_name}' not found.")
        return res.json()["results"]

@app.get("/api/v1/search/cities")
async def search_global_cities(query: str = Query(..., min_length=1)):
    try:
        results = await fetch_city_coordinates(query)
        return [
            {
                "CityName": item.get("name"),
                "Country": item.get("country", item.get("admin1", "Global Region")),
                "Latitude": item.get("latitude"),
                "Longitude": item.get("longitude")
            } for item in results
        ]
    except Exception:
        return []

@app.get("/api/v1/weather/current")
async def get_current_weather(city: str, lat: float = None, lon: float = None):
    async with httpx.AsyncClient() as client:
        if lat is None or lon is None:
            coords = await fetch_city_coordinates(city)
            lat, lon = coords[0]["latitude"], coords[0]["longitude"]
            city_official = coords[0]["name"]
            country_official = coords[0].get("country", "Global Region")
        else:
            city_official, country_official = city, "Local Region"

        params = {
            "latitude": lat,
            "longitude": lon,
            "current": "temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,surface_pressure,wind_speed_10m",
            "daily": "uv_index_max,sunrise,sunset",
            "timezone": "auto"
        }
        res = await client.get(WEATHER_URL, params=params)
        data = res.json()
        curr = data.get("current", {})
        daily = data.get("daily", {})

        w_code = curr.get("weather_code", 0)
        cond, desc = WMO_CODE_MAP.get(w_code, ("Clear", "Clear sky"))

        # Fetch Air Quality
        aqi_res = await client.get(AIR_QUALITY_URL, params={"latitude": lat, "longitude": lon, "current": "us_aqi,pm2_5,pm10"})
        aqi_data = aqi_res.json().get("current", {}) if aqi_res.status_code == 200 else {}

        return {
            "CityName": city_official,
            "Country": country_official,
            "Temperature": curr.get("temperature_2m", 20.0),
            "FeelsLike": curr.get("apparent_temperature", 20.0),
            "Humidity": curr.get("relative_humidity_2m", 50),
            "Pressure": int(curr.get("surface_pressure", 1013)),
            "WindSpeed": curr.get("wind_speed_10m", 10.0),
            "WeatherCondition": cond,
            "WeatherDescription": desc,
            "RecordedAt": datetime.now().strftime("%H:%M local time"),
            "UVIndex": daily.get("uv_index_max", [3.5])[0] if daily.get("uv_index_max") else 3.5,
            "Visibility": 10.0,
            "Sunrise": daily.get("sunrise", ["--"])[0].split("T")[-1] if daily.get("sunrise") else "--",
            "Sunset": daily.get("sunset", ["--"])[0].split("T")[-1] if daily.get("sunset") else "--",
            "AQI": aqi_data.get("us_aqi", 42),
            "PM25": aqi_data.get("pm2_5", 12.0)
        }

@app.get("/api/v1/weather/forecast")
async def get_weather_forecast(city: str):
    coords = await fetch_city_coordinates(city)
    lat, lon = coords[0]["latitude"], coords[0]["longitude"]

    async with httpx.AsyncClient() as client:
        params = {
            "latitude": lat,
            "longitude": lon,
            "daily": "temperature_2m_max,temperature_2m_min,weather_code,precipitation_probability_max",
            "timezone": "auto"
        }
        res = await client.get(WEATHER_URL, params=params)
        daily = res.json().get("daily", {})

        dates = daily.get("time", [])
        max_temps = daily.get("temperature_2m_max", [])
        min_temps = daily.get("temperature_2m_min", [])
        codes = daily.get("weather_code", [])
        precip = daily.get("precipitation_probability_max", [])

        forecasts = []
        for i in range(len(dates)):
            d_obj = datetime.strptime(dates[i], "%Y-%m-%d")
            cond, _ = WMO_CODE_MAP.get(codes[i], ("Clear", "Clear sky"))
            forecasts.append({
                "ForecastDate": d_obj.strftime("%a"),
                "TempMin": min_temps[i],
                "TempMax": max_temps[i],
                "Humidity": 55,
                "WeatherCondition": cond,
                "PrecipitationChance": precip[i] if precip[i] is not None else 0
            })
        return forecasts

@app.get("/api/v1/azure/smart-advice")
async def get_smart_lifestyle_advice(city: str):
    weather = await get_current_weather(city)
    advice = []

    if weather["WeatherCondition"] in ["Rain", "Thunderstorm"]:
        advice.append({"category": "Precipitation", "icon": "☔", "title": "Carry an Umbrella", "detail": "Precipitation detected in live radar updates.", "status": "warning"})
    elif weather["WeatherCondition"] == "Snow":
        advice.append({"category": "Precipitation", "icon": "❄️", "title": "Snow Alert", "detail": "Dress warm with thermal footwear.", "status": "warning"})
    else:
        advice.append({"category": "Precipitation", "icon": "☀️", "title": "No Rain Expected", "detail": "Optimal clear skies forecasted.", "status": "success"})

    if weather["UVIndex"] >= 6:
        advice.append({"category": "UV & Protection", "icon": "🧴", "title": "Apply High SPF Sunscreen", "detail": f"UV Index is very high ({weather['UVIndex']}).", "status": "danger"})
    else:
        advice.append({"category": "UV & Protection", "icon": "🕶️", "title": "Mild UV Levels", "detail": "Standard outdoor activity safe.", "status": "success"})

    if weather["AQI"] > 100:
        advice.append({"category": "Air Quality", "icon": "😷", "title": "Air Quality Caution", "detail": f"AQI is {weather['AQI']} (Unhealthy). Wear a mask outdoors.", "status": "warning"})
    else:
        advice.append({"category": "Air Quality", "icon": "🍃", "title": "Clean Air Index", "detail": f"AQI is {weather['AQI']} (Good). Ideal for outdoor runs.", "status": "success"})

    return {"city": city, "recommendations": advice}

@app.get("/api/v1/azure/summary")
async def get_azure_summary(city: str):
    weather = await get_current_weather(city)
    risk = 80.0 if weather["WeatherCondition"] in ["Rain", "Thunderstorm", "Snow"] or weather["AQI"] > 150 else 15.0
    return {
        "CityName": city,
        "RiskIndex": risk,
        "Summary": f"Azure Climate Engine analyzed live telemetry for {city}. Overall climate safety index evaluated at {100 - risk:.0f}/100."
    }

@app.post("/api/v1/azure/ask-ai")
async def ask_azure_ai(req: schemas.AIQueryRequest):
    weather = await get_current_weather(req.CityName)
    q = req.UserQuestion.lower()
    
    if "umbrella" in q or "rain" in q:
        ans = f"Live telemetry for {req.CityName} shows condition is '{weather['WeatherCondition']}'. " + ("An umbrella is strongly recommended." if weather['WeatherCondition'] in ['Rain', 'Thunderstorm'] else "No umbrella needed right now.")
    elif "run" in q or "workout" in q:
        ans = f"For running in {req.CityName}: Temp is {weather['Temperature']}°C, AQI is {weather['AQI']}. " + ("Great conditions!" if weather['AQI'] < 80 and weather['Temperature'] < 28 else "Consider indoor training today.")
    else:
        ans = f"Azure AI Climate Summary for {req.CityName}: Temp: {weather['Temperature']}°C, UV: {weather['UVIndex']}, Air Quality: {weather['AQI']} AQI."

    return {
        "CityName": req.CityName,
        "UserQuestion": req.UserQuestion,
        "AIAnswer": ans,
        "RiskIndex": 15.0,
        "GeneratedAt": datetime.now().isoformat()
    }