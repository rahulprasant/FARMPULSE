import { useState, useEffect, useRef } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis, YAxis, Legend } from "recharts";
import { Loader2, RefreshCw, MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";
import useGPS from "@/hooks/useGPS";

interface PriceData {
  month: string;
  [key: string]: string | number;
}

export function PriceChart() {
  const [data, setData] = useState<PriceData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [location, setLocation] = useState<{ lat: number; lon: number } | null>(null);
  const dataFetchedRef = useRef(false);
  
  // Use GPS hook for accurate device location
  const gps = useGPS({
    enableHighAccuracy: true,
    timeout: 15000,
    maximumAge: 0,
    targetAccuracy: 15,
    maxWaitTime: 5000,
    continuous: false,
  });

  const fetchPriceHistory = async (lat?: number, lon?: number) => {
    setLoading(true);
    setError(null);
    try {
      let url = '/api/market/price-history?months=6';
      if (lat && lon) {
        url += `&lat=${lat}&lon=${lon}`;
      }
      const res = await fetch(url);
      if (res.ok) {
        const result = await res.json();
        setData(result);
      } else {
        setError('Failed to fetch price history');
      }
    } catch (err) {
      setError('Error connecting to server');
    } finally {
      setLoading(false);
    }
  };

  const handleRetry = () => fetchPriceHistory(location?.lat, location?.lon);

  // Fetch data when GPS position is available or on error
  useEffect(() => {
    if (dataFetchedRef.current) return;
    
    if (gps.position && !gps.loading) {
      dataFetchedRef.current = true;
      setLocation({ lat: gps.position.latitude, lon: gps.position.longitude });
      fetchPriceHistory(gps.position.latitude, gps.position.longitude);
    } else if (gps.error && !gps.loading) {
      dataFetchedRef.current = true;
      fetchPriceHistory(); // Fetch without location on error
    }
  }, [gps.position, gps.error, gps.loading]);

  // Get available product keys from data (excluding 'month')
  const productKeys = data.length > 0 
    ? Object.keys(data[0]).filter(key => key !== 'month')
    : [];

  // Define colors for different products
  const productColors: { [key: string]: string } = {
    wheat: 'hsl(45, 93%, 47%)',
    rice: 'hsl(142, 76%, 36%)',
    corn: 'hsl(31, 97%, 58%)',
    tomatoes: 'hsl(0, 84%, 60%)',
    potatoes: 'hsl(32, 95%, 44%)',
    apples: 'hsl(352, 94%, 57%)',
    onions: 'hsl(280, 67%, 70%)',
    carrots: 'hsl(25, 95%, 53%)',
  };

  if (loading) {
    return (
      <Card className="col-span-2">
        <CardHeader>
          <CardTitle>Market Price Trends (6 Months)</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-[300px] w-full flex items-center justify-center">
            <Loader2 className="h-8 w-8 animate-spin text-primary mr-2" />
            <span className="text-muted-foreground">Loading price data...</span>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Card className="col-span-2">
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Market Price Trends (6 Months)</CardTitle>
          <Button variant="ghost" size="sm" onClick={handleRetry}>
            <RefreshCw className="h-4 w-4" />
          </Button>
        </CardHeader>
        <CardContent>
          <div className="h-[300px] w-full flex flex-col items-center justify-center">
            <p className="text-muted-foreground mb-4">{error}</p>
            <Button variant="outline" onClick={handleRetry}>Try Again</Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (data.length === 0 || productKeys.length === 0) {
    return (
      <Card className="col-span-2">
        <CardHeader>
          <CardTitle>Market Price Trends (6 Months)</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-[300px] w-full flex items-center justify-center">
            <p className="text-muted-foreground">No price history available</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="col-span-2">
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle>Market Price Trends (6 Months)</CardTitle>
        <Button variant="ghost" size="sm" onClick={handleRetry}>
          <RefreshCw className="h-4 w-4" />
        </Button>
      </CardHeader>
      <CardContent>
        <div className="h-[300px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data}>
              <defs>
                {productKeys.slice(0, 4).map((key, idx) => (
                  <linearGradient key={key} id={`color${key}`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={productColors[key] || `hsl(${idx * 60}, 70%, 50%)`} stopOpacity={0.3}/>
                    <stop offset="95%" stopColor={productColors[key] || `hsl(${idx * 60}, 70%, 50%)`} stopOpacity={0}/>
                  </linearGradient>
                ))}
              </defs>
              <XAxis 
                dataKey="month" 
                stroke="#888888" 
                fontSize={12} 
                tickLine={false} 
                axisLine={false} 
              />
              <YAxis 
                stroke="#888888" 
                fontSize={12} 
                tickLine={false} 
                axisLine={false} 
                tickFormatter={(value) => `₹${value}`}
              />
              <Tooltip 
                contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}
                formatter={(value: number) => [`₹${value}`, '']}
              />
              <Legend />
              {productKeys.slice(0, 4).map((key, idx) => (
                <Area 
                  key={key}
                  type="monotone" 
                  dataKey={key} 
                  stroke={productColors[key] || `hsl(${idx * 60}, 70%, 50%)`}
                  strokeWidth={2}
                  fillOpacity={1} 
                  fill={`url(#color${key})`}
                  name={key.charAt(0).toUpperCase() + key.slice(1)}
                />
              ))}
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}
