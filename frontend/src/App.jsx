import React, { useState, useEffect } from 'react';
import axios from 'axios';
import WeatherCanvas from './WeatherCanvas';
import { 
  Search, Cloud, Sun, Wind, Droplets, Brain, RefreshCw, MapPin, 
  Send, Cpu, Download, Sparkles, Activity, Sunrise, Sunset, Wind as AQIIcon, Navigation
} from 'lucide-react';
import { Chart as ChartJS, CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend, Filler } from 'chart.js';
import { Line } from 'react-chartjs-2';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend, Filler);

const API_BASE = 'http://127.0.0.1:8000/api/v1';

const GET_DYNAMIC_BG = (condition) => {
  switch (condition) {
    case 'Clear': return 'from-amber-600/40 via-blue-900 to-slate-950';
    case 'Rain':
    case 'Thunderstorm': return 'from-slate-900 via-blue-950 to-slate-950';
    case 'Snow': return 'from-slate-800 via-indigo-950 to-slate-950';
    default: return 'from-blue-900 via-slate-900 to-slate-950';
  }
};

const GET_AQI_STATUS = (aqi) => {
  if (aqi <= 50) return { label: 'Good', color: 'text-emerald-400', bg: 'bg-emerald-500' };
  if (aqi <= 100) return { label: 'Moderate', color: 'text-amber-400', bg: 'bg-amber-500' };
  return { label: 'Unhealthy', color: 'text-rose-400', bg: 'bg-rose-500' };
};

export default function App() {
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [selectedCity, setSelectedCity] = useState('New York');
  
  const [currentWeather, setCurrentWeather] = useState(null);
  const [forecast, setForecast] = useState([]);
  const [azureSummary, setAzureSummary] = useState(null);
  const [lifestyleAdvice, setLifestyleAdvice] = useState([]);
  
  const [userQuery, setUserQuery] = useState('');
  const [aiAnswer, setAiAnswer] = useState('');
  const [askingAi, setAskingAi] = useState(false);
  const [unitCelsius, setUnitCelsius] = useState(true);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAllData(selectedCity);
  }, [selectedCity]);

  const handleSearchChange = async (e) => {
    const val = e.target.value;
    setSearchQuery(val);
    if (val.trim().length > 0) {
      try {
        const res = await axios.get(`${API_BASE}/search/cities?query=${val}`);
        setSearchResults(res.data);
      } catch (err) {
        setSearchResults([]);
      }
    } else {
      setSearchResults([]);
    }
  };

  const selectSearchResult = (cityName) => {
    setSelectedCity(cityName);
    setSearchQuery('');
    setSearchResults([]);
  };

  const fetchAllData = async (city) => {
    setLoading(true);
    setAiAnswer('');
    try {
      const [weatherRes, forecastRes, azureRes, adviceRes] = await Promise.all([
        axios.get(`${API_BASE}/weather/current?city=${city}`),
        axios.get(`${API_BASE}/weather/forecast?city=${city}`),
        axios.get(`${API_BASE}/azure/summary?city=${city}`),
        axios.get(`${API_BASE}/azure/smart-advice?city=${city}`)
      ]);

      setCurrentWeather(weatherRes.data);
      setForecast(forecastRes.data);
      setAzureSummary(azureRes.data);
      setLifestyleAdvice(adviceRes.data.recommendations);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleAskAI = async (e, customPrompt) => {
    if (e) e.preventDefault();
    const query = customPrompt || userQuery;
    if (!query.trim()) return;

    setAskingAi(true);
    try {
      const res = await axios.post(`${API_BASE}/azure/ask-ai`, {
        CityName: selectedCity,
        UserQuestion: query
      });
      setAiAnswer(res.data.AIAnswer);
      if (!customPrompt) setUserQuery('');
    } catch (err) {
      setAiAnswer("Unable to fetch response from Azure AI.");
    } finally {
      setAskingAi(false);
    }
  };

  const getUserGPSLocation = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(async (pos) => {
        const { latitude, longitude } = pos.coords;
        setLoading(true);
        try {
          const res = await axios.get(`${API_BASE}/weather/current?city=GPS Location&lat=${latitude}&lon=${longitude}`);
          setCurrentWeather(res.data);
          setSelectedCity(res.data.CityName);
          fetchAllData(res.data.CityName);
        } catch (err) {
          setLoading(false);
        }
      });
    }
  };

  const formatTemp = (tempC) => {
    if (tempC === undefined || tempC === null) return '--';
    return unitCelsius ? `${Math.round(tempC)}°` : `${Math.round((tempC * 9/5) + 32)}°`;
  };

  const chartData = {
    labels: forecast.map(f => f.ForecastDate),
    datasets: [
      {
        label: `Max Temp (${unitCelsius ? '°C' : '°F'})`,
        data: forecast.map(f => unitCelsius ? f.TempMax : (f.TempMax * 9/5) + 32),
        borderColor: '#38bdf8',
        backgroundColor: 'rgba(56, 189, 248, 0.25)',
        fill: true,
        tension: 0.4
      },
      {
        label: `Min Temp (${unitCelsius ? '°C' : '°F'})`,
        data: forecast.map(f => unitCelsius ? f.TempMin : (f.TempMin * 9/5) + 32),
        borderColor: '#818cf8',
        backgroundColor: 'rgba(129, 140, 248, 0.1)',
        fill: true,
        tension: 0.4
      }
    ]
  };

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { labels: { color: '#94a3b8' } } },
    scales: {
      x: { ticks: { color: '#94a3b8' }, grid: { display: false } },
      y: { ticks: { color: '#94a3b8' }, grid: { color: 'rgba(255, 255, 255, 0.1)' } }
    }
  };

  const ambientBg = GET_DYNAMIC_BG(currentWeather?.WeatherCondition);
  const aqiInfo = GET_AQI_STATUS(currentWeather?.AQI || 0);

  return (
    <div className={`min-h-screen bg-gradient-to-b ${ambientBg} text-slate-100 font-sans transition-all duration-700 pb-12 relative overflow-hidden`}>
      {/* Dynamic Ambient Particle Overlay */}
      <WeatherCanvas condition={currentWeather?.WeatherCondition} />

      {/* Header Bar */}
      <header className="relative z-10 max-w-7xl mx-auto p-6 flex flex-col md:flex-row justify-between items-center gap-4">
        <div>
          <h1 className="text-3xl font-black bg-gradient-to-r from-cyan-400 via-sky-300 to-indigo-300 bg-clip-text text-transparent flex items-center gap-3">
            <Cloud className="text-cyan-400 w-8 h-8 animate-pulse" /> Global Weather Platform
          </h1>
          <p className="text-xs text-slate-400 mt-1">Live Open-Meteo API Telemetry • Apple Weather UI</p>
        </div>

        {/* Global Search Bar & GPS Trigger */}
        <div className="relative w-full md:w-96 flex gap-2">
          <div className="flex-1 flex items-center gap-2 bg-slate-900/80 backdrop-blur-xl border border-white/10 rounded-2xl px-4 py-2.5 shadow-xl">
            <Search className="w-4 h-4 text-cyan-400" />
            <input 
              type="text"
              value={searchQuery}
              onChange={handleSearchChange}
              placeholder="Search global city or country..."
              className="bg-transparent text-sm w-full focus:outline-none text-slate-100 placeholder-slate-400"
            />
          </div>
          <button onClick={getUserGPSLocation} className="bg-slate-900/80 backdrop-blur-xl border border-white/10 p-2.5 rounded-2xl hover:bg-slate-800 text-cyan-400 transition" title="Use Current Location">
            <Navigation className="w-4 h-4" />
          </button>

          {/* Search Dropdown */}
          {searchResults.length > 0 && (
            <div className="absolute top-12 left-0 right-0 bg-slate-900/95 backdrop-blur-2xl border border-white/10 rounded-2xl overflow-hidden shadow-2xl z-50">
              {searchResults.map((res, i) => (
                <button
                  key={i}
                  onClick={() => selectSearchResult(res.CityName)}
                  className="w-full text-left px-4 py-3 text-sm hover:bg-cyan-500/20 flex items-center justify-between border-b border-white/5 transition"
                >
                  <span className="font-semibold">{res.CityName}</span>
                  <span className="text-xs text-slate-400">{res.Country}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Unit Switcher & Actions */}
        <div className="flex items-center gap-2">
          <button onClick={() => setUnitCelsius(!unitCelsius)} className="bg-slate-900/80 backdrop-blur-xl border border-white/10 px-3.5 py-2.5 rounded-xl text-xs font-bold text-cyan-300 hover:bg-slate-800 transition">
            {unitCelsius ? '°C' : '°F'}
          </button>
          <button onClick={() => fetchAllData(selectedCity)} className="bg-blue-600/80 hover:bg-blue-500 text-white p-2.5 rounded-xl transition backdrop-blur-xl">
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </header>

      {/* Main Glassmorphic Dashboard */}
      <main className="relative z-10 max-w-7xl mx-auto p-6 space-y-8">
        {loading ? (
          <div className="flex flex-col justify-center items-center h-64 gap-3">
            <div className="animate-spin rounded-full h-12 w-12 border-4 border-cyan-400 border-t-transparent"></div>
            <span className="text-xs text-slate-400">Fetching live weather telemetry...</span>
          </div>
        ) : (
          <>
            {/* Apple Weather Hero Visual */}
            <section className="text-center py-6">
              <span className="text-xs uppercase tracking-widest text-cyan-400 font-bold flex items-center justify-center gap-1.5">
                <MapPin className="w-4 h-4" /> {currentWeather?.Country}
              </span>
              <h1 className="text-6xl font-black mt-1 tracking-tight">{selectedCity}</h1>
              <div className="text-7xl font-extralight my-2 tracking-tighter">
                {formatTemp(currentWeather?.Temperature)}
              </div>
              <p className="text-lg font-medium text-slate-300">{currentWeather?.WeatherDescription}</p>
              <p className="text-sm text-slate-400 mt-1">
                Feels like {formatTemp(currentWeather?.FeelsLike)} • Recorded at {currentWeather?.RecordedAt}
              </p>
            </section>

            {/* Air Quality & Solar Arc Section */}
            <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Air Quality Bar */}
              <div className="bg-slate-900/60 backdrop-blur-2xl border border-white/10 p-5 rounded-3xl flex flex-col justify-between">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-slate-400 font-bold uppercase flex items-center gap-1.5">
                    <AQIIcon className="w-4 h-4 text-emerald-400" /> Air Quality Index (AQI)
                  </span>
                  <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${aqiInfo.bg} text-slate-950`}>
                    {aqiInfo.label}
                  </span>
                </div>
                <div className="my-3">
                  <h3 className="text-4xl font-black">{currentWeather?.AQI} <span className="text-xs text-slate-400 font-normal">US AQI</span></h3>
                  <div className="w-full bg-slate-800 h-2.5 rounded-full mt-3 overflow-hidden">
                    <div className={`h-full ${aqiInfo.bg}`} style={{ width: `${Math.min(100, (currentWeather?.AQI / 300) * 100)}%` }}></div>
                  </div>
                </div>
                
            <span className="text-xs text-slate-400 font-normal">PM2.5 Concentration: {currentWeather?.PM25} µg/m³</span>
              </div>

              {/* Sun Tracker */}
              <div className="bg-slate-900/60 backdrop-blur-2xl border border-white/10 p-5 rounded-3xl flex items-center justify-around">
                <div className="text-center">
                  <Sunrise className="w-8 h-8 text-amber-400 mx-auto mb-2" />
                  <span className="text-xs text-slate-400 font-bold uppercase block">Sunrise</span>
                  <span className="text-lg font-bold">{currentWeather?.Sunrise}</span>
                </div>
                <div className="h-12 w-px bg-white/10"></div>
                <div className="text-center">
                  <Sunset className="w-8 h-8 text-indigo-400 mx-auto mb-2" />
                  <span className="text-xs text-slate-400 font-bold uppercase block">Sunset</span>
                  <span className="text-lg font-bold">{currentWeather?.Sunset}</span>
                </div>
              </div>
            </section>

            {/* Smart Lifestyle Advisory Cards */}
            <section className="space-y-3">
              <h2 className="text-sm uppercase tracking-wider text-slate-400 font-bold flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-cyan-400" /> Smart Lifestyle & Action Advisories
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {lifestyleAdvice.map((item, idx) => (
                  <div key={idx} className="bg-slate-900/60 backdrop-blur-2xl border border-white/10 p-5 rounded-3xl flex items-start gap-4 shadow-2xl">
                    <span className="text-4xl">{item.icon}</span>
                    <div>
                      <span className="text-xs font-bold uppercase tracking-wider text-slate-400">{item.category}</span>
                      <h4 className="font-bold text-base mt-0.5">{item.title}</h4>
                      <p className="text-xs text-slate-300 mt-1 leading-relaxed">{item.detail}</p>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* Weather Metrics Grid */}
            <section className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="bg-slate-900/60 backdrop-blur-2xl border border-white/10 p-5 rounded-3xl">
                <span className="text-xs text-slate-400 font-bold uppercase flex items-center gap-1.5"><Droplets className="w-4 h-4 text-cyan-400" /> Humidity</span>
                <h3 className="text-3xl font-bold my-2">{currentWeather?.Humidity}%</h3>
                <span className="text-xs text-slate-400">Relative atmospheric moisture.</span>
              </div>

              <div className="bg-slate-900/60 backdrop-blur-2xl border border-white/10 p-5 rounded-3xl">
                <span className="text-xs text-slate-400 font-bold uppercase flex items-center gap-1.5"><Wind className="w-4 h-4 text-teal-400" /> Wind</span>
                <h3 className="text-3xl font-bold my-2">{currentWeather?.WindSpeed} <span className="text-xs font-normal">km/h</span></h3>
                <span className="text-xs text-slate-400">10m surface velocity.</span>
              </div>

              <div className="bg-slate-900/60 backdrop-blur-2xl border border-white/10 p-5 rounded-3xl">
                <span className="text-xs text-slate-400 font-bold uppercase flex items-center gap-1.5"><Sun className="w-4 h-4 text-amber-400" /> UV Index</span>
                <h3 className="text-3xl font-bold my-2">{currentWeather?.UVIndex}</h3>
                <span className="text-xs text-slate-400">Max daylight intensity.</span>
              </div>

              <div className="bg-slate-900/60 backdrop-blur-2xl border border-white/10 p-5 rounded-3xl">
                <span className="text-xs text-slate-400 font-bold uppercase flex items-center gap-1.5"><Activity className="w-4 h-4 text-indigo-400" /> Pressure</span>
                <h3 className="text-3xl font-bold my-2">{currentWeather?.Pressure} <span className="text-xs font-normal">hPa</span></h3>
                <span className="text-xs text-slate-400">Surface barometric reading.</span>
              </div>
            </section>

            {/* Analytical Temperature Chart */}
            <section className="bg-slate-900/60 backdrop-blur-2xl border border-white/10 p-6 rounded-3xl shadow-2xl">
              <h2 className="text-base font-bold text-slate-200 mb-4 flex items-center gap-2">
                <Activity className="w-5 h-5 text-cyan-400" /> 7-Day Live Temperature Forecast Trend
              </h2>
              <div className="h-64 w-full">
                <Line data={chartData} options={chartOptions} />
              </div>
            </section>

            {/* AI Assistant */}
            <section className="bg-slate-900/60 backdrop-blur-2xl border border-indigo-500/30 p-6 rounded-3xl shadow-2xl">
              <h2 className="text-base font-bold text-indigo-400 mb-1 flex items-center gap-2">
                <Brain className="w-5 h-5" /> Interactive Azure AI Climate Assistant
              </h2>
              <p className="text-xs text-slate-400 mb-4">Ask natural questions based on live telemetry:</p>

              <form onSubmit={handleAskAI} className="flex gap-3">
                <input 
                  type="text" 
                  value={userQuery}
                  onChange={(e) => setUserQuery(e.target.value)}
                  placeholder={`Ask anything about weather in ${selectedCity}...`}
                  className="flex-1 bg-slate-950/80 border border-white/10 rounded-2xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 text-slate-100"
                />
                <button type="submit" disabled={askingAi} className="bg-indigo-600 hover:bg-indigo-500 text-white font-medium px-6 py-3 rounded-2xl flex items-center gap-2 transition disabled:opacity-50 shadow-lg">
                  <Send className="w-4 h-4" /> Query AI
                </button>
              </form>

              {aiAnswer && (
                <div className="mt-4 bg-indigo-950/40 border border-indigo-500/40 p-4 rounded-2xl">
                  <span className="text-xs text-indigo-400 font-bold uppercase block mb-1">Azure AI Answer</span>
                  <p className="text-sm leading-relaxed text-slate-200">{aiAnswer}</p>
                </div>
              )}
            </section>
          </>
        )}
      </main>
    </div>
  );
}