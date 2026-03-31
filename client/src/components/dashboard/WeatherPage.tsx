import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import useGPS, { formatAccuracy, getAccuracyColor, getAccuracyLevel } from "@/hooks/useGPS";
import {
  Cloud,
  Sun,
  CloudRain,
  CloudSnow,
  Wind,
  Droplets,
  MapPin,
  RefreshCw,
  Sunrise,
  Sunset,
  Eye,
  Gauge,
  CloudFog,
  CloudLightning,
  CloudDrizzle,
  AlertTriangle,
  Navigation,
  Sprout,
  Loader2,
  Search,
} from "lucide-react";

interface WeatherData {
  location: {
    name: string;
    region: string;
    country: string;
    lat: number;
    lon: number;
  };
  current: {
    temp_c: number;
    temp_f: number;
    condition: {
      text: string;
      icon: string;
      code: number;
    };
    wind_kph: number;
    wind_dir: string;
    humidity: number;
    feelslike_c: number;
    uv: number;
    vis_km: number;
    pressure_mb: number;
    cloud: number;
    precip_mm: number;
  };
  forecast?: {
    forecastday: Array<{
      date: string;
      day: {
        maxtemp_c: number;
        mintemp_c: number;
        avgtemp_c: number;
        condition: {
          text: string;
          icon: string;
          code: number;
        };
        daily_chance_of_rain: number;
        avghumidity: number;
      };
      astro: {
        sunrise: string;
        sunset: string;
      };
      hour: Array<{
        time: string;
        temp_c: number;
        condition: {
          text: string;
          icon: string;
          code: number;
        };
        chance_of_rain: number;
      }>;
    }>;
  };
}

const getWeatherIcon = (code: number, size: string = "h-8 w-8") => {
  // WWO Weather condition codes mapping
  if (code === 113) return <Sun className={`${size} text-yellow-500`} />;
  if (code === 116) return <Cloud className={`${size} text-gray-400`} />;
  if (code === 119) return <Cloud className={`${size} text-gray-500`} />;
  if (code === 122) return <Cloud className={`${size} text-gray-600`} />;
  if (code === 143 || code === 248 || code === 260) return <CloudFog className={`${size} text-gray-400`} />;
  if (code === 176 || code === 263 || code === 266 || code === 293 || code === 296) return <CloudDrizzle className={`${size} text-blue-400`} />;
  if (code === 296 || code === 299 || code === 302 || code === 305 || code === 308) return <CloudRain className={`${size} text-blue-500`} />;
  if (code === 356 || code === 359) return <CloudRain className={`${size} text-blue-600`} />;
  if (code === 179 || code === 182 || code === 185 || code === 227 || code === 230 || (code >= 320 && code <= 338)) return <CloudSnow className={`${size} text-blue-200`} />;
  if (code === 200 || code === 386 || code === 389 || code === 392 || code === 395) return <CloudLightning className={`${size} text-purple-500`} />;
  return <Cloud className={`${size} text-gray-500`} />;
};

const getUVLevel = (uv: number) => {
  if (uv <= 2) return { level: "Low", color: "bg-green-500" };
  if (uv <= 5) return { level: "Moderate", color: "bg-yellow-500" };
  if (uv <= 7) return { level: "High", color: "bg-orange-500" };
  if (uv <= 10) return { level: "Very High", color: "bg-red-500" };
  return { level: "Extreme", color: "bg-purple-500" };
};

const getFarmingAdvice = (weather: WeatherData) => {
  const temp = weather.current.temp_c;
  const humidity = weather.current.humidity;
  const condition = weather.current.condition.text.toLowerCase();
  const chanceOfRain = weather.forecast?.forecastday[0]?.day.daily_chance_of_rain || 0;

  const advice: string[] = [];

  if (temp > 35) {
    advice.push("🌡️ High temperature alert! Consider irrigating crops during early morning or evening.");
  } else if (temp < 10) {
    advice.push("❄️ Low temperature warning. Protect sensitive crops from frost damage.");
  } else if (temp >= 20 && temp <= 30) {
    advice.push("✅ Ideal temperature for most farming activities.");
  }

  if (humidity > 80) {
    advice.push("💧 High humidity may increase disease risk. Monitor for fungal infections.");
  } else if (humidity < 30) {
    advice.push("🏜️ Low humidity. Consider additional irrigation.");
  }

  if (chanceOfRain > 70) {
    advice.push("🌧️ High chance of rain. Postpone pesticide spraying.");
  } else if (chanceOfRain > 40) {
    advice.push("☁️ Moderate rain chance. Plan outdoor activities accordingly.");
  } else if (chanceOfRain < 20 && humidity < 50) {
    advice.push("☀️ Good conditions for harvesting and drying crops.");
  }

  if (condition.includes("rain") || condition.includes("drizzle")) {
    advice.push("🌾 Good day for transplanting seedlings.");
  }
  if (condition.includes("sunny") || condition.includes("clear")) {
    advice.push("🚜 Excellent visibility for field work and spraying.");
  }

  return advice.length > 0 ? advice : ["📋 Normal farming conditions. Proceed with regular activities."];
};

// Map Open-Meteo weather codes to our WWO-style codes for icons
const mapWeatherCode = (code: number): number => {
  if (code === 0) return 113; // Clear sky -> Sunny
  if (code === 1) return 113; // Mainly clear -> Sunny
  if (code === 2) return 116; // Partly cloudy
  if (code === 3) return 119; // Overcast
  if (code >= 45 && code <= 48) return 143; // Fog
  if (code >= 51 && code <= 55) return 266; // Drizzle
  if (code >= 56 && code <= 57) return 311; // Freezing drizzle
  if (code >= 61 && code <= 65) return 296; // Rain
  if (code >= 66 && code <= 67) return 311; // Freezing rain
  if (code >= 71 && code <= 77) return 338; // Snow
  if (code >= 80 && code <= 82) return 308; // Rain showers
  if (code >= 85 && code <= 86) return 338; // Snow showers
  if (code >= 95 && code <= 99) return 389; // Thunderstorm
  return 116; // Default partly cloudy
};

// Get weather description from Open-Meteo code
const getWeatherDescription = (code: number): string => {
  const descriptions: { [key: number]: string } = {
    0: "Clear sky",
    1: "Mainly clear",
    2: "Partly cloudy",
    3: "Overcast",
    45: "Fog",
    48: "Depositing rime fog",
    51: "Light drizzle",
    53: "Moderate drizzle",
    55: "Dense drizzle",
    56: "Light freezing drizzle",
    57: "Dense freezing drizzle",
    61: "Slight rain",
    63: "Moderate rain",
    65: "Heavy rain",
    66: "Light freezing rain",
    67: "Heavy freezing rain",
    71: "Slight snow",
    73: "Moderate snow",
    75: "Heavy snow",
    77: "Snow grains",
    80: "Slight rain showers",
    81: "Moderate rain showers",
    82: "Violent rain showers",
    85: "Slight snow showers",
    86: "Heavy snow showers",
    95: "Thunderstorm",
    96: "Thunderstorm with slight hail",
    99: "Thunderstorm with heavy hail",
  };
  return descriptions[code] || "Unknown";
};

// Get wind direction from degrees
const getWindDirection = (degrees: number): string => {
  const directions = ["N", "NNE", "NE", "ENE", "E", "ESE", "SE", "SSE", "S", "SSW", "SW", "WSW", "W", "WNW", "NW", "NNW"];
  return directions[Math.round(degrees / 22.5) % 16];
};

export default function WeatherPage() {
  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [locationName, setLocationName] = useState<string>("Detecting GPS location...");
  const [manualLocation, setManualLocation] = useState<string>("");
  const [searchingLocation, setSearchingLocation] = useState(false);
  const [locationSource, setLocationSource] = useState<"gps" | "manual" | null>(null);
  
  // Use the GPS hook for accurate device location - NO IP fallback
  const gps = useGPS({
    enableHighAccuracy: true,
    timeout: 30000,
    maximumAge: 0,
    targetAccuracy: 15, // Accept ≤15m accuracy
    maxWaitTime: 10000, // Wait up to 10 seconds
    continuous: false,
  });

  // Popular Indian cities for quick selection
  const popularCities = [
    { name: "Chennai", lat: 13.0827, lon: 80.2707 },
    { name: "Mumbai", lat: 19.0760, lon: 72.8777 },
    { name: "Delhi", lat: 28.6139, lon: 77.2090 },
    { name: "Bangalore", lat: 12.9716, lon: 77.5946 },
    { name: "Hyderabad", lat: 17.3850, lon: 78.4867 },
    { name: "Kolkata", lat: 22.5726, lon: 88.3639 },
  ];

  // Search for a city by name using OpenStreetMap Nominatim
  const searchCity = async (cityName: string) => {
    if (!cityName.trim()) return;
    
    setSearchingLocation(true);
    setError(null);
    
    try {
      const searchQuery = `${cityName}, India`;
      const response = await fetch(
        `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(searchQuery)}&format=json&limit=1&countrycodes=in`,
        { signal: AbortSignal.timeout(10000) }
      );
      
      if (!response.ok) throw new Error("Search failed");
      
      const results = await response.json();
      
      if (results.length === 0) {
        setError(`City "${cityName}" not found. Try a different name or select from popular cities.`);
        setSearchingLocation(false);
        return;
      }
      
      const { lat, lon, display_name } = results[0];
      setLocationSource("manual");
      setLocationName(display_name.split(",")[0] || cityName);
      await fetchWeather(parseFloat(lat), parseFloat(lon));
    } catch (err) {
      setError("Failed to search for city. Please try again.");
    } finally {
      setSearchingLocation(false);
    }
  };

  // Select a popular city
  const selectCity = async (city: { name: string; lat: number; lon: number }) => {
    setLocationSource("manual");
    setLocationName(city.name);
    setManualLocation(city.name);
    await fetchWeather(city.lat, city.lon);
  };

  const fetchWeather = async (lat: number, lon: number) => {
    setLoading(true);
    setError(null);

    try {
      // Get location name from our backend (with caching)
      let locationData = { name: "Your Location", region: "", country: "India" };
      try {
        const locationRes = await fetch(`/api/location/resolve?lat=${lat}&lon=${lon}`, {
          signal: AbortSignal.timeout(5000)
        });
        if (locationRes.ok) {
          const locData = await locationRes.json();
          if (locData.success && locData.location) {
            locationData = {
              name: locData.location.city || locData.location.district || "Your Location",
              region: locData.location.state || "",
              country: "India",
            };
            setLocationName(locData.location.display || "Your Location");
          }
        }
      } catch {
        // Use coordinates as fallback display
        setLocationName(`${lat.toFixed(4)}°N, ${lon.toFixed(4)}°E`);
      }

      // Fetch weather data from Open-Meteo API (provides 7-day forecast)
      const weatherUrl = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m,wind_direction_10m,surface_pressure,cloud_cover,visibility,uv_index,precipitation&hourly=temperature_2m,weather_code,precipitation_probability&daily=weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,precipitation_probability_max,uv_index_max&timezone=auto&forecast_days=7`;
      
      const response = await fetch(weatherUrl, {
        signal: AbortSignal.timeout(10000) // 10 second timeout
      });
      
      if (!response.ok) {
        throw new Error(`Weather API error: ${response.status}`);
      }

      const data = await response.json();
      
      if (!data.current) {
        throw new Error("Invalid weather data received");
      }

      // Transform Open-Meteo data to our format
      const transformedData: WeatherData = {
        location: {
          name: locationData.name,
          region: locationData.region,
          country: locationData.country,
          lat: lat,
          lon: lon,
        },
        current: {
          temp_c: Math.round(data.current?.temperature_2m || 0),
          temp_f: Math.round((data.current?.temperature_2m || 0) * 9/5 + 32),
          condition: {
            text: getWeatherDescription(data.current?.weather_code || 0),
            icon: "",
            code: mapWeatherCode(data.current?.weather_code || 0),
          },
          wind_kph: Math.round(data.current?.wind_speed_10m || 0),
          wind_dir: getWindDirection(data.current?.wind_direction_10m || 0),
          humidity: Math.round(data.current?.relative_humidity_2m || 0),
          feelslike_c: Math.round(data.current?.apparent_temperature || 0),
          uv: Math.round(data.current?.uv_index || 0),
          vis_km: Math.round((data.current?.visibility || 10000) / 1000),
          pressure_mb: Math.round(data.current?.surface_pressure || 1013),
          cloud: Math.round(data.current?.cloud_cover || 0),
          precip_mm: Math.round((data.current?.precipitation || 0) * 10) / 10,
        },
        forecast: {
          forecastday: data.daily?.time?.map((date: string, index: number) => {
            const hourStart = index * 24;
            const dayHours = [];
            for (let h = 0; h < 24; h++) {
              const hourIndex = hourStart + h;
              if (hourIndex < data.hourly?.time?.length) {
                dayHours.push({
                  time: (h * 100).toString(),
                  temp_c: Math.round(data.hourly?.temperature_2m?.[hourIndex] || 0),
                  condition: {
                    text: getWeatherDescription(data.hourly?.weather_code?.[hourIndex] || 0),
                    icon: "",
                    code: mapWeatherCode(data.hourly?.weather_code?.[hourIndex] || 0),
                  },
                  chance_of_rain: Math.round(data.hourly?.precipitation_probability?.[hourIndex] || 0),
                });
              }
            }

            return {
              date: date,
              day: {
                maxtemp_c: Math.round(data.daily?.temperature_2m_max?.[index] || 0),
                mintemp_c: Math.round(data.daily?.temperature_2m_min?.[index] || 0),
                avgtemp_c: Math.round(((data.daily?.temperature_2m_max?.[index] || 0) + (data.daily?.temperature_2m_min?.[index] || 0)) / 2),
                condition: {
                  text: getWeatherDescription(data.daily?.weather_code?.[index] || 0),
                  icon: "",
                  code: mapWeatherCode(data.daily?.weather_code?.[index] || 0),
                },
                daily_chance_of_rain: Math.round(data.daily?.precipitation_probability_max?.[index] || 0),
                avghumidity: 0,
              },
              astro: {
                sunrise: new Date(data.daily?.sunrise?.[index]).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true }) || "N/A",
                sunset: new Date(data.daily?.sunset?.[index]).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true }) || "N/A",
              },
              hour: dayHours,
            };
          }) || [],
        },
      };

      setWeather(transformedData);
      setLocationName(`${transformedData.location.name}${transformedData.location.region ? `, ${transformedData.location.region}` : ""}`);
    } catch (err) {
      console.error("Weather fetch error:", err);
      setError("Unable to fetch weather data. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  // React to GPS state changes
  useEffect(() => {
    // When GPS gets a position, fetch weather
    if (gps.position && !gps.loading) {
      setLocationSource("gps");
      fetchWeather(gps.position.latitude, gps.position.longitude);
    }
    
    // Handle GPS errors - don't show error, just stop loading so user can search manually
    if (gps.error && !gps.loading) {
      setLoading(false);
      // Only set error if user hasn't already searched manually
      if (!weather && !locationSource) {
        // Don't show error message, let user search manually
        setLocationName("Search for your city below");
      }
    }
  }, [gps.position, gps.error, gps.loading, gps.permissionStatus]);

  const handleRefresh = () => {
    setError(null);
    setWeather(null);
    setLocationName("Detecting GPS location...");
    gps.refresh();
  };

  // GPS status display
  const getGPSStatusBadge = () => {
    if (gps.loading) {
      return (
        <Badge variant="outline" className="text-xs animate-pulse">
          <Loader2 className="h-3 w-3 mr-1 animate-spin" />
          Getting GPS...
        </Badge>
      );
    }
    
    // Manual location selected
    if (locationSource === "manual") {
      return (
        <Badge variant="secondary" className="text-xs">
          <Search className="h-3 w-3 mr-1" />
          Manual Location
        </Badge>
      );
    }
    
    if (gps.error || gps.permissionStatus === "denied") {
      return (
        <Badge variant="destructive" className="text-xs">
          <AlertTriangle className="h-3 w-3 mr-1" />
          GPS Unavailable
        </Badge>
      );
    }
    
    if (gps.position) {
      const accuracyColor = getAccuracyColor(gps.position.accuracy);
      const accuracyLevel = getAccuracyLevel(gps.position.accuracy);
      return (
        <Badge className={`text-xs ${accuracyColor} text-white`}>
          <Navigation className="h-3 w-3 mr-1" />
          GPS {accuracyLevel} ({formatAccuracy(gps.position.accuracy)})
        </Badge>
      );
    }
    
    return null;
  };

  // Loading state
  if (loading && !weather) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <Skeleton className="h-8 w-48 mb-2" />
            <Skeleton className="h-4 w-64" />
          </div>
          <Skeleton className="h-10 w-32" />
        </div>
        
        {/* GPS Status while loading */}
        <Card className="border-primary/20">
          <CardContent className="p-6 text-center">
            <Navigation className="h-12 w-12 text-primary mx-auto mb-4 animate-pulse" />
            <h3 className="text-lg font-semibold mb-2">Detecting Your Location</h3>
            <p className="text-muted-foreground mb-2">
              {gps.loading 
                ? "Using device GPS for precise location..." 
                : "Initializing GPS..."}
            </p>
            {gps.position && (
              <p className="text-sm text-green-600">
                Accuracy: {formatAccuracy(gps.position.accuracy)} - {getAccuracyLevel(gps.position.accuracy)}
              </p>
            )}
          </CardContent>
        </Card>
        
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <Card key={i}>
              <CardContent className="p-6">
                <Skeleton className="h-32 w-full" />
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  // Error state - show location search form
  if (error || (!weather && !loading && !gps.loading)) {
    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight flex items-center gap-2">
              <Cloud className="h-8 w-8 text-primary" />
              Weather Forecast
            </h1>
            <p className="text-muted-foreground mt-1">
              {gps.permissionStatus === "denied" 
                ? "GPS access denied - search for your city manually" 
                : "Enter your city to get weather data"}
            </p>
          </div>
        </div>

        {/* Location Search Card */}
        <Card className="border-primary/20">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <MapPin className="h-5 w-5 text-primary" />
              Select Your Location
            </CardTitle>
            <CardDescription>
              {gps.permissionStatus === "denied" 
                ? "GPS permission was denied. You can search for your city or select from popular options below."
                : "Search for your city to get accurate weather information."}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Search Input */}
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search city name (e.g., Chennai, Mumbai)..."
                  value={manualLocation}
                  onChange={(e) => setManualLocation(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && searchCity(manualLocation)}
                  className="pl-10"
                />
              </div>
              <Button 
                onClick={() => searchCity(manualLocation)} 
                disabled={searchingLocation || !manualLocation.trim()}
              >
                {searchingLocation ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <>
                    <Search className="h-4 w-4 mr-2" />
                    Search
                  </>
                )}
              </Button>
            </div>

            {/* Error message if search failed */}
            {error && (
              <div className="bg-destructive/10 border border-destructive/20 rounded-lg p-3 text-sm text-destructive">
                {error}
              </div>
            )}

            {/* Popular Cities */}
            <div>
              <p className="text-sm font-medium text-muted-foreground mb-3">Or select a popular city:</p>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {popularCities.map((city) => (
                  <Button
                    key={city.name}
                    variant="outline"
                    size="sm"
                    onClick={() => selectCity(city)}
                    disabled={searchingLocation}
                    className="justify-start"
                  >
                    <MapPin className="h-3 w-3 mr-2 text-primary" />
                    {city.name}
                  </Button>
                ))}
              </div>
            </div>

            {/* GPS Retry Option */}
            {gps.permissionStatus !== "denied" && (
              <div className="pt-4 border-t">
                <Button variant="ghost" onClick={handleRefresh} className="w-full">
                  <Navigation className="h-4 w-4 mr-2" />
                  Try GPS Again
                </Button>
              </div>
            )}

            {/* Instructions for enabling GPS */}
            {gps.permissionStatus === "denied" && (
              <div className="pt-4 border-t text-center">
                <p className="text-xs text-muted-foreground">
                  To enable GPS: Click the 🔒 icon in your browser's address bar → Site Settings → Location → Allow
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!weather) return null;

  const uvInfo = getUVLevel(weather.current.uv);
  const farmingAdvice = getFarmingAdvice(weather);
  const today = weather.forecast?.forecastday[0];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight flex items-center gap-2">
            <Cloud className="h-8 w-8 text-primary" />
            Weather Forecast
          </h1>
          <div className="flex items-center gap-2 mt-1 flex-wrap">
            <p className="text-muted-foreground flex items-center gap-2">
              <MapPin className="h-4 w-4" />
              {locationName}
            </p>
            {getGPSStatusBadge()}
          </div>
        </div>
        <Button onClick={handleRefresh} variant="outline" size="sm">
          <RefreshCw className="h-4 w-4 mr-2" />
          Refresh Location
        </Button>
      </div>

      {/* Current Weather Card */}
      <Card className="bg-gradient-to-br from-primary/10 via-primary/5 to-background border-primary/20">
        <CardContent className="p-6">
          <div className="grid md:grid-cols-2 gap-6">
            {/* Main Temperature */}
            <div className="flex items-center gap-6">
              <div className="p-4 bg-white/50 rounded-2xl shadow-inner">
                {getWeatherIcon(weather.current.condition.code, "h-20 w-20")}
              </div>
              <div>
                <div className="text-6xl font-bold tracking-tight">
                  {Math.round(weather.current.temp_c)}°C
                </div>
                <div className="text-xl text-muted-foreground">
                  {weather.current.condition.text}
                </div>
                <div className="text-sm text-muted-foreground mt-1">
                  Feels like {Math.round(weather.current.feelslike_c)}°C
                </div>
              </div>
            </div>

            {/* Quick Stats */}
            <div className="grid grid-cols-2 gap-4">
              <div className="flex items-center gap-3 p-3 bg-white/50 rounded-lg">
                <Wind className="h-5 w-5 text-blue-500" />
                <div>
                  <div className="text-sm text-muted-foreground">Wind</div>
                  <div className="font-semibold">{weather.current.wind_kph} km/h {weather.current.wind_dir}</div>
                </div>
              </div>
              <div className="flex items-center gap-3 p-3 bg-white/50 rounded-lg">
                <Droplets className="h-5 w-5 text-blue-500" />
                <div>
                  <div className="text-sm text-muted-foreground">Humidity</div>
                  <div className="font-semibold">{weather.current.humidity}%</div>
                </div>
              </div>
              <div className="flex items-center gap-3 p-3 bg-white/50 rounded-lg">
                <Gauge className="h-5 w-5 text-purple-500" />
                <div>
                  <div className="text-sm text-muted-foreground">Pressure</div>
                  <div className="font-semibold">{weather.current.pressure_mb} mb</div>
                </div>
              </div>
              <div className="flex items-center gap-3 p-3 bg-white/50 rounded-lg">
                <Eye className="h-5 w-5 text-gray-500" />
                <div>
                  <div className="text-sm text-muted-foreground">Visibility</div>
                  <div className="font-semibold">{weather.current.vis_km} km</div>
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Satellite Map - Use exact GPS coordinates */}
      {gps.position && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-lg flex items-center gap-2">
              <MapPin className="h-5 w-5 text-red-500" />
              Your Exact Location
            </CardTitle>
            <CardDescription>
              {weather.location.name}{weather.location.region ? `, ${weather.location.region}` : ""}
              <span className="text-xs ml-2 font-mono bg-muted px-2 py-0.5 rounded">
                {gps.position.latitude.toFixed(6)}°, {gps.position.longitude.toFixed(6)}°
              </span>
              <span className={`text-xs ml-2 ${getAccuracyColor(gps.position.accuracy).replace('bg-', 'text-')}`}>
                (GPS: {formatAccuracy(gps.position.accuracy)})
              </span>
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="relative w-full h-[350px] rounded-lg overflow-hidden border">
              <iframe
                width="100%"
                height="100%"
                style={{ border: 0 }}
                loading="lazy"
                src={`https://www.openstreetmap.org/export/embed.html?bbox=${gps.position.longitude - 0.01},${gps.position.latitude - 0.008},${gps.position.longitude + 0.01},${gps.position.latitude + 0.008}&layer=mapnik&marker=${gps.position.latitude},${gps.position.longitude}`}
              />
            </div>
            <div className="flex flex-wrap gap-2 mt-3">
              <Button
                variant="outline"
                size="sm"
                onClick={() => window.open(`https://www.google.com/maps/@${gps.position!.latitude},${gps.position!.longitude},18z`, '_blank')}
              >
                <MapPin className="h-4 w-4 mr-2" />
                Google Maps
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => window.open(`https://www.google.com/maps/@${gps.position!.latitude},${gps.position!.longitude},500m/data=!3m1!1e3`, '_blank')}
              >
                Satellite View
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => window.open(`https://www.openstreetmap.org/?mlat=${gps.position!.latitude}&mlon=${gps.position!.longitude}#map=17/${gps.position!.latitude}/${gps.position!.longitude}`, '_blank')}
              >
                OpenStreetMap
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {/* Sun Times */}
        {today && (
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-lg flex items-center gap-2">
                <Sun className="h-5 w-5 text-yellow-500" />
                Sun Schedule
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex items-center justify-between p-3 bg-orange-50 rounded-lg">
                  <div className="flex items-center gap-3">
                    <Sunrise className="h-6 w-6 text-orange-500" />
                    <span className="font-medium">Sunrise</span>
                  </div>
                  <span className="text-lg font-semibold">{today.astro.sunrise}</span>
                </div>
                <div className="flex items-center justify-between p-3 bg-purple-50 rounded-lg">
                  <div className="flex items-center gap-3">
                    <Sunset className="h-6 w-6 text-purple-500" />
                    <span className="font-medium">Sunset</span>
                  </div>
                  <span className="text-lg font-semibold">{today.astro.sunset}</span>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* UV Index */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-lg flex items-center gap-2">
              <Sun className="h-5 w-5 text-yellow-500" />
              UV Index
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-4">
              <div className="text-4xl font-bold">{weather.current.uv}</div>
              <div>
                <Badge className={`${uvInfo.color} text-white`}>{uvInfo.level}</Badge>
                <p className="text-sm text-muted-foreground mt-1">
                  {weather.current.uv <= 5 ? "Safe for outdoor activities" : "Use sun protection"}
                </p>
              </div>
            </div>
            <div className="mt-4 h-2 bg-gradient-to-r from-green-500 via-yellow-500 via-orange-500 to-red-500 rounded-full">
              <div 
                className="h-4 w-4 bg-white border-2 border-gray-800 rounded-full -mt-1 shadow-md"
                style={{ marginLeft: `${Math.min(weather.current.uv * 8, 95)}%` }}
              />
            </div>
          </CardContent>
        </Card>

        {/* Cloud Cover & Precipitation */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-lg flex items-center gap-2">
              <CloudRain className="h-5 w-5 text-blue-500" />
              Precipitation
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Cloud Cover</span>
                <span className="font-semibold">{weather.current.cloud}%</span>
              </div>
              <div className="h-2 bg-muted rounded-full overflow-hidden">
                <div 
                  className="h-full bg-gray-400 transition-all"
                  style={{ width: `${weather.current.cloud}%` }}
                />
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Precipitation</span>
                <span className="font-semibold">{weather.current.precip_mm} mm</span>
              </div>
              {today && (
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Rain Chance Today</span>
                  <Badge variant={today.day.daily_chance_of_rain > 50 ? "destructive" : "secondary"}>
                    {today.day.daily_chance_of_rain}%
                  </Badge>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Farming Advice */}
      <Card className="border-primary/20 bg-primary/5">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Sprout className="h-5 w-5 text-primary" />
            Farming Recommendations
          </CardTitle>
          <CardDescription>Weather-based advice for your farm activities</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid sm:grid-cols-2 gap-3">
            {farmingAdvice.map((advice, index) => (
              <div key={index} className="p-3 bg-white rounded-lg border border-primary/10">
                {advice}
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* 7-Day Forecast */}
      {weather.forecast && weather.forecast.forecastday.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>7-Day Forecast</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
              {weather.forecast.forecastday.slice(0, 7).map((day, index) => (
                <div key={index} className="p-4 bg-muted/30 rounded-lg text-center hover:bg-muted/50 transition-colors">
                  <div className="font-medium mb-2">
                    {index === 0 ? "Today" : new Date(day.date).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}
                  </div>
                  <div className="flex justify-center mb-2">
                    {getWeatherIcon(day.day.condition.code, "h-10 w-10")}
                  </div>
                  <div className="text-sm text-muted-foreground mb-2">{day.day.condition.text}</div>
                  <div className="flex justify-center gap-3 text-sm">
                    <span className="font-semibold">{Math.round(day.day.maxtemp_c)}°</span>
                    <span className="text-muted-foreground">{Math.round(day.day.mintemp_c)}°</span>
                  </div>
                  <div className="mt-2 text-xs text-blue-600 flex items-center justify-center gap-1">
                    <Droplets className="h-3 w-3" />
                    {day.day.daily_chance_of_rain}%
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Hourly Forecast */}
      {today && today.hour && today.hour.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Hourly Forecast</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex overflow-x-auto gap-4 pb-2">
              {today.hour.map((hour, index) => {
                const timeNum = parseInt(hour.time.toString());
                const hours24 = Math.floor(timeNum / 100);
                const hours12 = hours24 % 12 || 12;
                const ampm = hours24 < 12 ? 'AM' : 'PM';
                const displayTime = `${hours12}${ampm}`;
                return (
                  <div key={index} className="flex-shrink-0 p-3 bg-muted/30 rounded-lg text-center min-w-[80px] hover:bg-muted/50 transition-colors">
                    <div className="text-sm text-muted-foreground mb-2 font-medium">{displayTime}</div>
                    {getWeatherIcon(hour.condition.code, "h-6 w-6 mx-auto")}
                    <div className="font-semibold mt-2">{Math.round(hour.temp_c)}°C</div>
                    <div className="text-xs text-blue-600 mt-1 flex items-center justify-center gap-1">
                      <Droplets className="h-3 w-3" />
                      {hour.chance_of_rain}%
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
