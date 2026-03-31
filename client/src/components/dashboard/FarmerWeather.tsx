import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { Cloud, CloudRain, Sun, Wind, Droplets, AlertTriangle, TrendingUp, Calendar, MapPin, Loader2 } from "lucide-react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { weatherAPI } from "@/lib/api";
import useGPS from "@/hooks/useGPS";

interface WeatherForecast {
  date: string;
  day: string;
  temp: number;
  minTemp: number;
  maxTemp: number;
  humidity: number;
  rainChance: number;
  description: string;
  icon: string;
}

interface WeatherAlert {
  type: string;
  severity: string;
  message: string;
  suggestion: string;
}

export function FarmerWeather() {
  const [gpsCoords, setGpsCoords] = useState<{ lat: number; lon: number } | null>(null);

  // Use GPS hook
  const gps = useGPS({
    enableHighAccuracy: true,
    timeout: 8000,
    maximumAge: 600000,
    targetAccuracy: 50,
    maxWaitTime: 3000,
    continuous: false,
  });

  // Store GPS coords when available
  useEffect(() => {
    if (gps.position && !gpsCoords) {
      setGpsCoords({
        lat: gps.position.latitude,
        lon: gps.position.longitude,
      });
    }
  }, [gps.position, gpsCoords]);

  // Fetch current weather
  const { data: currentWeatherRaw, isLoading: currentLoading } = useQuery({
    queryKey: ['current-weather', gpsCoords?.lat, gpsCoords?.lon],
    queryFn: async () => {
      const response = await weatherAPI.getCurrent(gpsCoords?.lat, gpsCoords?.lon);
      return response.data;
    },
    staleTime: 10 * 60 * 1000,
    enabled: true,
  });

  // Fetch 7-day forecast
  const { data: forecastRaw, isLoading: forecastLoading } = useQuery({
    queryKey: ['weather-forecast', gpsCoords?.lat, gpsCoords?.lon],
    queryFn: async () => {
      const response = await weatherAPI.getForecast(gpsCoords?.lat, gpsCoords?.lon);
      return response.data;
    },
    staleTime: 10 * 60 * 1000,
    enabled: true,
  });

  // Transform API data to component format
  const currentWeather = currentWeatherRaw ? {
    current: {
      temp: currentWeatherRaw.temperature,
      description: currentWeatherRaw.condition,
      feelsLike: currentWeatherRaw.feelsLike || currentWeatherRaw.temperature,
      humidity: currentWeatherRaw.humidity,
      windSpeed: currentWeatherRaw.windSpeed,
    },
    location: currentWeatherRaw.location?.city || "Your Location"
  } : null;

  const forecastData = forecastRaw ? {
    forecast: forecastRaw.forecast?.map((item: any) => ({
      day: new Date(item.date).toLocaleDateString('en-US', { weekday: 'short' }),
      date: item.date,
      temp: item.temp_max,
      minTemp: item.temp_min,
      maxTemp: item.temp_max,
      humidity: item.humidity,
      rainChance: item.precipitation,
      description: item.condition || 'Partly Cloudy',
    })) || [],
    alerts: [],
    farmingSuggestions: []
  } : { forecast: [], alerts: [], farmingSuggestions: [] };

  const forecast: WeatherForecast[] = forecastData?.forecast || [];
  const alerts: WeatherAlert[] = forecastData?.alerts || [];
  const suggestions: string[] = forecastData?.farmingSuggestions || [];

  const getWeatherIcon = (description: string) => {
    const desc = description.toLowerCase();
    if (desc.includes('rain') || desc.includes('drizzle')) return <CloudRain className="h-8 w-8" />;
    if (desc.includes('cloud')) return <Cloud className="h-8 w-8" />;
    return <Sun className="h-8 w-8" />;
  };

  const getAlertColor = (severity: string) => {
    switch (severity) {
      case 'high':
        return 'bg-red-50 border-red-200 text-red-900';
      case 'medium':
        return 'bg-orange-50 border-orange-200 text-orange-900';
      default:
        return 'bg-blue-50 border-blue-200 text-blue-900';
    }
  };

  const getAlertIcon = (type: string) => {
    switch (type) {
      case 'rain':
        return <CloudRain className="h-5 w-5" />;
      case 'heat':
        return <Sun className="h-5 w-5" />;
      default:
        return <AlertTriangle className="h-5 w-5" />;
    }
  };

  if (currentLoading || forecastLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
        <span className="ml-2">Loading weather data...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Weather Forecast</h1>
        <p className="text-muted-foreground mt-1 flex items-center gap-2">
          <MapPin className="h-4 w-4" />
          {gps.loading ? (
            <span className="flex items-center gap-1">
              <Loader2 className="h-3 w-3 animate-spin" />
              Getting your location...
            </span>
          ) : gpsCoords ? (
            <span>Using device location • {gpsCoords.lat.toFixed(4)}, {gpsCoords.lon.toFixed(4)}</span>
          ) : currentWeather?.location ? (
            currentWeather.location
          ) : (
            'Location not available'
          )}
        </p>
      </div>

      {/* Current Weather Card */}
      {currentWeather && (
        <Card>
          <CardContent className="pt-6">
            <div className="grid md:grid-cols-2 gap-8">
              <div>
                <div className="flex items-center gap-4 mb-6">
                  {getWeatherIcon(currentWeather.current.description)}
                  <div>
                    <div className="text-5xl font-bold">{currentWeather.current.temp}°C</div>
                    <p className="text-muted-foreground capitalize">
                      {currentWeather.current.description}
                    </p>
                  </div>
                </div>
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div className="flex items-center gap-2">
                  <TrendingUp className="h-5 w-5 text-muted-foreground" />
                  <div>
                    <p className="text-xs text-muted-foreground">Feels Like</p>
                    <p className="font-semibold">{currentWeather.current.feelsLike}°C</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Droplets className="h-5 w-5 text-muted-foreground" />
                  <div>
                    <p className="text-xs text-muted-foreground">Humidity</p>
                    <p className="font-semibold">{currentWeather.current.humidity}%</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Wind className="h-5 w-5 text-muted-foreground" />
                  <div>
                    <p className="text-xs text-muted-foreground">Wind Speed</p>
                    <p className="font-semibold">{currentWeather.current.windSpeed} km/h</p>
                  </div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Weather Alerts */}
      {alerts.length > 0 && (
        <div className="space-y-3">
          <h2 className="text-lg font-semibold">Weather Alerts</h2>
          {alerts.map((alert, idx) => (
            <Alert key={idx} className={getAlertColor(alert.severity)}>
              <div className="flex items-start gap-3">
                {getAlertIcon(alert.type)}
                <div className="flex-1">
                  <AlertDescription>
                    <p className="font-semibold mb-1">{alert.message}</p>
                    <p className="text-sm">{alert.suggestion}</p>
                  </AlertDescription>
                </div>
              </div>
            </Alert>
          ))}
        </div>
      )}

      {/* 7-Day Forecast */}
      <div>
        <h2 className="text-lg font-semibold mb-4">7-Day Forecast</h2>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {forecast.map((day, idx) => (
            <Card key={idx}>
              <CardContent className="pt-6">
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-semibold">{day.day}</p>
                      <p className="text-xs text-muted-foreground">{day.date}</p>
                    </div>
                    {getWeatherIcon(day.description)}
                  </div>
                  
                  <div className="flex items-center justify-between">
                    <div className="text-2xl font-bold">{day.temp}°C</div>
                    <div className="text-sm text-muted-foreground">
                      {day.minTemp}° / {day.maxTemp}°
                    </div>
                  </div>
                  
                  <p className="text-sm text-muted-foreground capitalize">{day.description}</p>
                  
                  <div className="grid grid-cols-2 gap-2 pt-2 border-t">
                    <div className="text-xs">
                      <p className="text-muted-foreground">Humidity</p>
                      <p className="font-medium">{day.humidity}%</p>
                    </div>
                    <div className="text-xs">
                      <p className="text-muted-foreground">Rain Chance</p>
                      <p className="font-medium">{day.rainChance}%</p>
                    </div>
                  </div>
                  
                  {day.rainChance > 50 && (
                    <Badge variant="secondary" className="w-full justify-center">
                      <CloudRain className="h-3 w-3 mr-1" />
                      High rain chance
                    </Badge>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      {/* Farming Suggestions */}
      {suggestions.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Calendar className="h-5 w-5" />
              Farming Suggestions
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-3">
              {suggestions.map((suggestion, idx) => (
                <li key={idx} className="flex items-start gap-3">
                  <div className="h-2 w-2 rounded-full bg-primary mt-2" />
                  <p className="flex-1">{suggestion}</p>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
