import { useState, useEffect, useRef } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Cloud, CloudRain, Droplets, Sun, Wind, CloudSnow, CloudLightning, Loader2 } from "lucide-react";
import useGPS from "@/hooks/useGPS";

interface WeatherData {
  temp: number;
  condition: string;
  conditionCode: number;
  humidity: number;
  windSpeed: number;
  location: string;
  forecast: Array<{
    day: string;
    temp: number;
    code: number;
  }>;
}

// Get weather icon based on Open-Meteo weather code
const getWeatherIcon = (code: number, className: string = "h-4 w-4") => {
  if (code === 0 || code === 1) return <Sun className={className} />;
  if (code === 2 || code === 3) return <Cloud className={className} />;
  if (code >= 45 && code <= 48) return <Cloud className={className} />;
  if (code >= 51 && code <= 67) return <CloudRain className={className} />;
  if (code >= 71 && code <= 77) return <CloudSnow className={className} />;
  if (code >= 80 && code <= 82) return <CloudRain className={className} />;
  if (code >= 85 && code <= 86) return <CloudSnow className={className} />;
  if (code >= 95 && code <= 99) return <CloudLightning className={className} />;
  return <Sun className={className} />;
};

// Get weather description from code
const getWeatherDescription = (code: number): string => {
  if (code === 0) return "Clear sky";
  if (code === 1) return "Mainly clear";
  if (code === 2) return "Partly cloudy";
  if (code === 3) return "Overcast";
  if (code >= 45 && code <= 48) return "Foggy";
  if (code >= 51 && code <= 55) return "Drizzle";
  if (code >= 61 && code <= 65) return "Rainy";
  if (code >= 71 && code <= 77) return "Snowy";
  if (code >= 80 && code <= 82) return "Showers";
  if (code >= 95 && code <= 99) return "Thunderstorm";
  return "Sunny";
};

// Get day name from date
const getDayName = (dateStr: string, index: number): string => {
  if (index === 0) return "Today";
  const date = new Date(dateStr);
  return date.toLocaleDateString('en-US', { weekday: 'short' });
};

export function WeatherWidget() {
  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const weatherFetchedRef = useRef(false);
  
  // Use GPS hook for accurate device location
  const gps = useGPS({
    enableHighAccuracy: true,
    timeout: 10000,
    maximumAge: 300000, // Cache for 5 minutes
    targetAccuracy: 50, // Widget doesn't need high precision
    maxWaitTime: 5000,
    continuous: false,
  });

  const fetchWeather = async (lat: number, lon: number) => {
    try {
      // Get location name from backend with caching
      let locationName = "Your Location";
      try {
        const locationRes = await fetch(`/api/location/resolve?lat=${lat}&lon=${lon}`, {
          signal: AbortSignal.timeout(5000)
        });
        if (locationRes.ok) {
          const locData = await locationRes.json();
          if (locData.success && locData.location) {
            locationName = locData.location.city || locData.location.district || "Your Location";
          }
        }
      } catch {
        locationName = "Your Location";
      }

      // Fetch weather from backend API
      const weatherRes = await fetch(`/api/weather/current?lat=${lat}&lon=${lon}`, {
        signal: AbortSignal.timeout(10000),
        credentials: 'include'
      });
      
      if (!weatherRes.ok) {
        throw new Error(`Weather API error: ${weatherRes.status}`);
      }
      
      const currentData = await weatherRes.json();
      
      // Fetch forecast from backend API
      const forecastRes = await fetch(`/api/weather/forecast?lat=${lat}&lon=${lon}`, {
        signal: AbortSignal.timeout(10000),
        credentials: 'include'
      });
      
      if (!forecastRes.ok) {
        throw new Error(`Forecast API error: ${forecastRes.status}`);
      }
      
      const forecastData = await forecastRes.json();

      setWeather({
        temp: Math.round(currentData.temperature || 0),
        condition: currentData.condition || "Unknown",
        conditionCode: currentData.uvIndex || 0, // Using uvIndex as a code for icon selection
        humidity: Math.round(currentData.humidity || 0),
        windSpeed: Math.round(currentData.windSpeed || 0),
        location: locationName,
        forecast: forecastData.forecast?.slice(0, 5).map((item: any, i: number) => ({
          day: getDayName(item.date, i),
          temp: Math.round(item.temp_max || 0),
          code: item.precipitation > 10 ? 80 : item.humidity > 80 ? 3 : 1 // Simple code mapping
        })) || []
      });
    } catch (err) {
      console.error("Weather fetch error:", err);
      setError("Unable to load weather");
    } finally {
      setLoading(false);
    }
  };

  // Fetch weather when GPS position is available or on error
  useEffect(() => {
    if (weatherFetchedRef.current) return;
    
    if (gps.position && !gps.loading) {
      weatherFetchedRef.current = true;
      fetchWeather(gps.position.latitude, gps.position.longitude);
    } else if (gps.error && !gps.loading) {
      weatherFetchedRef.current = true;
      // Use default Chennai location as fallback
      fetchWeather(13.0827, 80.2707);
    }
  }, [gps.position, gps.error, gps.loading]);

  // Refresh every 10 minutes
  useEffect(() => {
    const interval = setInterval(() => {
      if (gps.position) {
        fetchWeather(gps.position.latitude, gps.position.longitude);
      }
    }, 600000);
    return () => clearInterval(interval);
  }, []);

  if (loading) {
    return (
      <Card className="overflow-hidden bg-gradient-to-br from-blue-500 to-blue-600 text-white border-none shadow-lg">
        <CardContent className="flex items-center justify-center h-64">
          <Loader2 className="h-8 w-8 animate-spin" />
        </CardContent>
      </Card>
    );
  }

  if (error || !weather) {
    return (
      <Card className="overflow-hidden bg-gradient-to-br from-blue-500 to-blue-600 text-white border-none shadow-lg">
        <CardContent className="flex items-center justify-center h-64">
          <p className="text-blue-100">{error || "Weather unavailable"}</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="overflow-hidden bg-gradient-to-br from-blue-500 to-blue-600 text-white border-none shadow-lg">
      <CardHeader className="pb-2">
        <div className="flex justify-between items-start">
          <CardTitle className="text-blue-50 flex items-center gap-2">
            <Sun className="h-5 w-5" />
            Weather Insights
          </CardTitle>
          <span className="text-xs font-medium bg-white/20 px-2 py-1 rounded-full">Live</span>
        </div>
      </CardHeader>
      <CardContent>
        <div className="flex items-center justify-between mt-2">
          <div>
            <div className="text-5xl font-bold tracking-tighter">{weather.temp}°</div>
            <p className="text-blue-100 font-medium mt-1">{weather.condition}</p>
          </div>
          {getWeatherIcon(weather.conditionCode, "h-16 w-16 text-yellow-300 animate-pulse")}
        </div>
        
        <div className="grid grid-cols-2 gap-4 mt-6">
          <div className="bg-white/10 p-3 rounded-xl backdrop-blur-sm flex items-center gap-3">
            <Droplets className="h-5 w-5 text-blue-200" />
            <div>
              <p className="text-xs text-blue-200">Humidity</p>
              <p className="font-semibold">{weather.humidity}%</p>
            </div>
          </div>
          <div className="bg-white/10 p-3 rounded-xl backdrop-blur-sm flex items-center gap-3">
            <Wind className="h-5 w-5 text-blue-200" />
            <div>
              <p className="text-xs text-blue-200">Wind</p>
              <p className="font-semibold">{weather.windSpeed} km/h</p>
            </div>
          </div>
        </div>

        <div className="mt-6 pt-4 border-t border-white/10">
          <div className="flex justify-between text-center">
            {weather.forecast.map((day, i) => (
              <div key={i} className="flex flex-col items-center gap-1">
                <span className="text-xs text-blue-200">{day.day}</span>
                {getWeatherIcon(day.code, "h-4 w-4 my-1")}
                <span className="text-sm font-bold">{day.temp}°</span>
              </div>
            ))}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
