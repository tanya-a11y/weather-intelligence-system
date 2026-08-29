from pydantic import BaseModel
from typing import Optional, List

class CitySearchResult(BaseModel):
    CityName: str
    Country: str
    Latitude: float
    Longitude: float

class WeatherDataSchema(BaseModel):
    CityName: str
    Country: str
    Temperature: float
    FeelsLike: float
    Humidity: int
    Pressure: int
    WindSpeed: float
    WeatherCondition: str
    WeatherDescription: str
    RecordedAt: str
    UVIndex: float
    Visibility: float

class ForecastItem(BaseModel):
    ForecastDate: str
    TempMin: float
    TempMax: float
    Humidity: int
    WeatherCondition: str
    PrecipitationChance: int

class LifestyleAdvice(BaseModel):
    category: str
    icon: str
    title: str
    detail: str
    status: str

class AzureAISummaryResponse(BaseModel):
    CityName: str
    RiskIndex: float
    Summary: str

class AIQueryRequest(BaseModel):
    CityName: str
    UserQuestion: str

class AIQueryResponse(BaseModel):
    CityName: str
    UserQuestion: str
    AIAnswer: str
    RiskIndex: float
    GeneratedAt: str