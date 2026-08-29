-- 1. Locations Table
CREATE TABLE IF NOT EXISTS Locations (
    LocationID INTEGER PRIMARY KEY AUTOINCREMENT,
    CityName TEXT NOT NULL,
    Country TEXT NOT NULL,
    Latitude REAL NOT NULL,
    Longitude REAL NOT NULL,
    CreatedAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(CityName, Country)
);

-- 2. WeatherData Table
CREATE TABLE IF NOT EXISTS WeatherData (
    WeatherID INTEGER PRIMARY KEY AUTOINCREMENT,
    LocationID INTEGER NOT NULL,
    Temperature REAL NOT NULL,
    FeelsLike REAL NOT NULL,
    Humidity INTEGER NOT NULL,
    Pressure INTEGER NOT NULL,
    WindSpeed REAL NOT NULL,
    WindDirection INTEGER,
    WeatherCondition TEXT NOT NULL,
    WeatherDescription TEXT,
    RecordedAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (LocationID) REFERENCES Locations(LocationID) ON DELETE CASCADE
);

-- 3. Forecast Table
CREATE TABLE IF NOT EXISTS Forecast (
    ForecastID INTEGER PRIMARY KEY AUTOINCREMENT,
    LocationID INTEGER NOT NULL,
    ForecastDate DATETIME NOT NULL,
    TempMin REAL NOT NULL,
    TempMax REAL NOT NULL,
    Humidity INTEGER NOT NULL,
    WeatherCondition TEXT NOT NULL,
    PrecipitationChance INTEGER DEFAULT 0,
    CreatedAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (LocationID) REFERENCES Locations(LocationID) ON DELETE CASCADE
);

-- 4. WeatherAlerts Table
CREATE TABLE IF NOT EXISTS WeatherAlerts (
    AlertID INTEGER PRIMARY KEY AUTOINCREMENT,
    LocationID INTEGER NOT NULL,
    AlertType TEXT NOT NULL,
    Severity TEXT CHECK (Severity IN ('Low', 'Medium', 'High', 'Critical')),
    Message TEXT NOT NULL,
    IssuedAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    ExpiresAt DATETIME,
    FOREIGN KEY (LocationID) REFERENCES Locations(LocationID) ON DELETE CASCADE
);

-- 5. AIInsights Table
CREATE TABLE IF NOT EXISTS AIInsights (
    InsightID INTEGER PRIMARY KEY AUTOINCREMENT,
    LocationID INTEGER NOT NULL,
    InsightType TEXT NOT NULL,
    Summary TEXT NOT NULL,
    ConfidenceScore REAL NOT NULL,
    GeneratedAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (LocationID) REFERENCES Locations(LocationID) ON DELETE CASCADE
);

-- Indexes
CREATE INDEX IF NOT EXISTS IX_WeatherData_Location_RecordedAt ON WeatherData(LocationID, RecordedAt DESC);
CREATE INDEX IF NOT EXISTS IX_Forecast_Location_ForecastDate ON Forecast(LocationID, ForecastDate);