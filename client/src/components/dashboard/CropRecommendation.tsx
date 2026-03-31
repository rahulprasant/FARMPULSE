import { useState, useEffect, useCallback, memo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { BrainCircuit, CheckCircle2, Loader2, RefreshCw, MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";

interface CropRec {
  crop: string;
  confidence: number;
  reason: string;
  profitPotential: string;
  season?: string;
}

interface RecommendationData {
  recommendations: CropRec[];
  season: string;
  generatedAt: string;
}

// Cache location to avoid repeated geolocation requests
let cachedLocation: { lat: number; lon: number } | null = null;
let locationPromise: Promise<{ lat: number; lon: number } | null> | null = null;

// Get device location asynchronously without blocking
const getDeviceLocation = (): Promise<{ lat: number; lon: number } | null> => {
  // Return cached location if available
  if (cachedLocation) {
    return Promise.resolve(cachedLocation);
  }

  // Return existing promise if already in flight
  if (locationPromise) {
    return locationPromise;
  }

  locationPromise = new Promise((resolve) => {
    if (!navigator.geolocation) {
      resolve(null);
      return;
    }

    // Set a timeout to fallback quickly if geolocation is slow
    const timeoutId = setTimeout(() => {
      resolve(null);
    }, 3000); // Reduced from 5000 to 3000ms

    navigator.geolocation.getCurrentPosition(
      (position) => {
        clearTimeout(timeoutId);
        const { latitude, longitude } = position.coords;
        cachedLocation = { lat: latitude, lon: longitude };
        resolve(cachedLocation);
      },
      () => {
        clearTimeout(timeoutId);
        resolve(null);
      },
      { 
        timeout: 3000,
        maximumAge: 300000, // Cache location for 5 minutes
        enableHighAccuracy: false // Use lower accuracy for faster results
      }
    );
  });

  return locationPromise;
};

export const CropRecommendation = memo(() => {
  const [data, setData] = useState<RecommendationData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [location, setLocation] = useState<{ lat: number; lon: number } | null>(null);

  const fetchRecommendations = useCallback(async (lat?: number, lon?: number) => {
    setLoading(true);
    setError(null);
    try {
      let url = '/api/ai/crop-recommendations';
      if (lat && lon) {
        url += `?lat=${lat}&lon=${lon}`;
      }
      
      const res = await fetch(url, { credentials: 'include' });
      if (res.ok) {
        const result = await res.json();
        setData(result);
      } else {
        setError('Failed to fetch recommendations');
      }
    } catch (err) {
      setError('Error connecting to server');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // Fetch recommendations immediately without waiting for location
    fetchRecommendations();

    // Try to get location in parallel without blocking the initial fetch
    getDeviceLocation()
      .then((loc) => {
        if (loc) {
          setLocation(loc);
          // Refetch with location if we got it
          fetchRecommendations(loc.lat, loc.lon);
        }
      })
      .catch(() => {
        // Silently ignore location errors
      });
  }, [fetchRecommendations]);

  const handleRefresh = useCallback(() => {
    if (location) {
      fetchRecommendations(location.lat, location.lon);
    } else {
      fetchRecommendations();
    }
  }, [location, fetchRecommendations]);

  if (loading && !data) {
    return (
      <Card className="border-primary/20 bg-primary/5">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-primary">
            <BrainCircuit className="h-5 w-5" />
            AI Smart Recommendations
          </CardTitle>
        </CardHeader>
        <CardContent className="flex items-center justify-center py-8">
          <Loader2 className="h-6 w-6 animate-spin text-primary mr-2" />
          <span className="text-muted-foreground">Analyzing your farm data...</span>
        </CardContent>
      </Card>
    );
  }

  if (error && !data) {
    return (
      <Card className="border-primary/20 bg-primary/5">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-primary">
            <BrainCircuit className="h-5 w-5" />
            AI Smart Recommendations
          </CardTitle>
        </CardHeader>
        <CardContent className="text-center py-6">
          <p className="text-muted-foreground mb-4">{error}</p>
          <Button variant="outline" size="sm" onClick={handleRefresh}>
            <RefreshCw className="h-4 w-4 mr-2" />
            Try Again
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-primary/20 bg-primary/5">
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="flex items-center gap-2 text-primary">
          <BrainCircuit className="h-5 w-5" />
          AI Smart Recommendations
        </CardTitle>
        <Button variant="ghost" size="sm" onClick={handleRefresh}>
          <RefreshCw className="h-4 w-4" />
        </Button>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Season Badge */}
        {data?.season && (
          <div className="flex items-center gap-2 text-sm text-muted-foreground mb-2">
            <MapPin className="h-4 w-4" />
            <span>Based on {data.season.charAt(0).toUpperCase() + data.season.slice(1)} season conditions</span>
          </div>
        )}

        {data?.recommendations && data.recommendations.length > 0 ? (
          data.recommendations.map((rec, i) => (
            <div key={i} className="bg-white p-4 rounded-xl shadow-sm border border-primary/10">
              <div className="flex justify-between items-start mb-2">
                <h3 className="font-bold text-lg">{rec.crop}</h3>
                <Badge variant={rec.profitPotential === "High" ? "default" : "secondary"}>
                  {rec.profitPotential} Profit
                </Badge>
              </div>
              <div className="flex items-center gap-2 text-sm text-green-700 font-medium mb-2">
                <CheckCircle2 className="h-4 w-4" />
                {rec.confidence}% Match Score
              </div>
              <p className="text-sm text-muted-foreground leading-relaxed">
                {rec.reason}
              </p>
            </div>
          ))
        ) : (
          <div className="text-center py-4">
            <p className="text-muted-foreground">No recommendations available</p>
            <p className="text-xs text-muted-foreground mt-1">Add your farm details to get personalized suggestions</p>
          </div>
        )}
        
        <div className="pt-2">
          <button className="w-full py-2 text-sm font-medium text-primary hover:bg-primary/10 rounded-lg transition-colors">
            View Full Analysis →
          </button>
        </div>
        
        {data?.generatedAt && (
          <p className="text-xs text-center text-muted-foreground">
            Last updated: {new Date(data.generatedAt).toLocaleTimeString()}
          </p>
        )}
      </CardContent>
    </Card>
  );
});
