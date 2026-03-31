import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { TrendingUp, TrendingDown, MapPin, Loader2, Search, Filter, ArrowUpDown } from "lucide-react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import useGPS from "@/hooks/useGPS";
import { useServiceWorkerSync } from "@/hooks/useServiceWorkerSync";
import { useAuth } from "@/lib/AuthContext";

const timestampFormatter = new Intl.DateTimeFormat("en-IN", {
  dateStyle: "medium",
  timeStyle: "short",
});

const confidenceStyles: Record<string, string> = {
  High: "bg-emerald-100 text-emerald-800",
  Medium: "bg-orange-100 text-orange-800",
  Low: "bg-amber-100 text-amber-800",
};

const formatTimestamp = (value?: string) => {
  if (!value) return "—";
  try {
    return timestampFormatter.format(new Date(value));
  } catch (error) {
    return value;
  }
};

const getConfidenceBadgeClass = (value?: string) => {
  return confidenceStyles[value || "Medium"] || "bg-slate-100 text-slate-800";
};

interface MarketPrice {
  id: number;
  name: string;
  category: string;
  price: number;
  unit: string;
  trend: number;
  trending: boolean;
  seasonalPeak: string;
  location?: string;
  dataSource?: string;
  confidence?: "High" | "Medium" | "Low" | string;
  lastUpdated?: string;
  verified?: boolean;
}

export function FarmerMarketPrices() {
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'name' | 'price' | 'trend'>('name');
  const [priceLocation, setPriceLocation] = useState<string>('Loading location...');
  const [gpsCoords, setGpsCoords] = useState<{ lat: number; lon: number } | null>(null);
  const { apiClient, user } = useAuth();

  // Use GPS hook for location-based pricing
  const gps = useGPS({
    enableHighAccuracy: true,
    timeout: 8000,
    maximumAge: 600000, // Cache GPS for 10 minutes
    targetAccuracy: 50,
    maxWaitTime: 3000,
    continuous: false,
  });

  // Fetch detailed address from coordinates
  const fetchDetailedAddress = async (lat: number, lon: number) => {
    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lon}&format=json&addressdetails=1`,
        {
          headers: {
            'Accept': 'application/json',
            'User-Agent': 'FarmPulse-App'
          }
        }
      );
      
      if (response.ok) {
        const data = await response.json();
        const address = data.address;
        
        // Build detailed address string
        const addressParts = [];
        if (address.neighbourhood) addressParts.push(address.neighbourhood);
        if (address.suburb) addressParts.push(address.suburb);
        if (address.city || address.town || address.village) {
          addressParts.push(address.city || address.town || address.village);
        }
        if (address.state) addressParts.push(address.state);
        if (address.postcode) addressParts.push(address.postcode);
        
        return addressParts.length > 0 
          ? addressParts.join(', ') 
          : `${lat.toFixed(4)}°N, ${lon.toFixed(4)}°E`;
      }
    } catch (error) {
      console.error('Error fetching address:', error);
    }
    
    return `${lat.toFixed(4)}°N, ${lon.toFixed(4)}°E`;
  };

  // Store GPS coords and fetch address when available
  useEffect(() => {
    if (gps.position && !gpsCoords) {
      const lat = gps.position.latitude;
      const lon = gps.position.longitude;
      
      setGpsCoords({ lat, lon });
      
      // Fetch detailed address
      fetchDetailedAddress(lat, lon).then((address) => {
        setPriceLocation(address);
      });
    }
  }, [gps.position, gpsCoords]);

  // Fetch market prices
  const { data: pricesData, isLoading } = useQuery({
    queryKey: ['market-prices', gpsCoords?.lat, gpsCoords?.lon],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (gpsCoords?.lat) params.append('lat', gpsCoords.lat.toString());
      if (gpsCoords?.lon) params.append('lon', gpsCoords.lon.toString());
      const url = `/api/market/prices${params.toString() ? `?${params.toString()}` : ''}`;
      
      const response = await apiClient.get(url);
      const data = await response.json();
      
      return data;
    },
    staleTime: 10 * 60 * 1000,
    gcTime: 15 * 60 * 1000,
    retry: 1,
  });

  const prices = (pricesData?.prices || pricesData || []) as MarketPrice[];
  const { isOnline, lastSynced } = useServiceWorkerSync();
  const datasetConfidence = pricesData?.confidence || 'Medium';
  const datasetSource = pricesData?.source || 'Agmarknet official mix';
  const dataNote = pricesData?.dataNote;
  const dataSources = pricesData?.dataSources || [];
  const lastSyncedLabel = lastSynced || pricesData?.lastSynced;
  const confidenceLegendEntries = pricesData?.confidenceLegend
    ? Object.entries(pricesData.confidenceLegend)
    : [];

  // Get unique categories
  const categories = ['all', ...Array.from(new Set(prices.map(p => p.category)))];

  // Filter and sort prices
  const filteredPrices = prices
    .filter(price => {
      const matchesSearch = price.name.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesCategory = categoryFilter === 'all' || price.category === categoryFilter;
      return matchesSearch && matchesCategory;
    })
    .sort((a, b) => {
      switch (sortBy) {
        case 'price':
          return b.price - a.price;
        case 'trend':
          return b.trend - a.trend;
        default:
          return a.name.localeCompare(b.name);
      }
    });

  const getTrendColor = (trend: number) => {
    if (trend > 5) return 'text-green-600';
    if (trend < -5) return 'text-red-600';
    return 'text-gray-600';
  };

  const getTrendIcon = (trend: number) => {
    if (trend > 0) return <TrendingUp className="h-4 w-4" />;
    return <TrendingDown className="h-4 w-4" />;
  };

  const getCategoryColor = (category: string) => {
    const colors: Record<string, string> = {
      'Vegetables': 'bg-green-100 text-green-800',
      'Fruits': 'bg-orange-100 text-orange-800',
      'Grains': 'bg-yellow-100 text-yellow-800',
      'Pulses': 'bg-purple-100 text-purple-800',
      'Spices': 'bg-red-100 text-red-800',
    };
    return colors[category] || 'bg-gray-100 text-gray-800';
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
        <span className="ml-2">Loading market prices...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="p-6 bg-orange-50 border-l-4 border-orange-500 rounded-lg mb-6">
        <div className="flex items-center gap-3 mb-2">
          <TrendingUp className="h-10 w-10 text-orange-600" />
          <h1 className="text-3xl font-bold tracking-tight text-orange-900">MARKET PRICES MODULE</h1>
        </div>
        <p className="text-orange-700 flex items-center gap-2">
          <MapPin className="h-4 w-4" />
          {priceLocation || 'Loading location...'}
          {gps.loading && ' • Getting your location...'}
        </p>
      </div>

      <Card>
        <CardContent className="space-y-3">
          <div className="flex flex-wrap items-center gap-3">
            <Badge className={getConfidenceBadgeClass(datasetConfidence)}>
              Confidence: {datasetConfidence}
            </Badge>
            <Badge className="bg-slate-100 text-slate-800">
              Source: <span className="font-semibold text-slate-900">{datasetSource}</span>
            </Badge>
            <Badge className={isOnline ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}>
              {isOnline ? 'Online data' : 'Offline cache'}
            </Badge>
          </div>
          <div className="flex flex-wrap gap-4 text-sm text-muted-foreground">
            <span>Updated: {formatTimestamp(pricesData?.lastUpdated)}</span>
            {lastSyncedLabel && <span>Synced: {formatTimestamp(lastSyncedLabel)}</span>}
          </div>
          {dataNote && <p className="text-sm text-muted-foreground">{dataNote}</p>}
          {dataSources.length > 0 && (
            <div className="text-xs uppercase tracking-wide text-muted-foreground">
              Data sources: {dataSources.join(' • ')}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Stats Cards */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardContent className="pt-6">
            <div className="text-2xl font-bold">{prices.length}</div>
            <p className="text-xs text-muted-foreground">Total Commodities</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="text-2xl font-bold text-green-600">
              {prices.filter(p => p.trend > 0).length}
            </div>
            <p className="text-xs text-muted-foreground">Prices Rising</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="text-2xl font-bold text-red-600">
              {prices.filter(p => p.trend < 0).length}
            </div>
            <p className="text-xs text-muted-foreground">Prices Falling</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="text-2xl font-bold text-orange-600">
              {prices.filter(p => p.trending).length}
            </div>
            <p className="text-xs text-muted-foreground">Trending Items</p>
          </CardContent>
        </Card>
      </div>

      {/* Filters and Search */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex flex-col md:flex-row gap-4">
            {/* Search */}
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search commodities..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>

            {/* Category Filter */}
            <Select value={categoryFilter} onValueChange={setCategoryFilter}>
              <SelectTrigger className="w-full md:w-[180px]">
                <Filter className="h-4 w-4 mr-2" />
                <SelectValue placeholder="Category" />
              </SelectTrigger>
              <SelectContent>
                {categories.map(cat => (
                  <SelectItem key={cat} value={cat}>
                    {cat.charAt(0).toUpperCase() + cat.slice(1)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {/* Sort */}
            <Select value={sortBy} onValueChange={(v) => setSortBy(v as any)}>
              <SelectTrigger className="w-full md:w-[180px]">
                <ArrowUpDown className="h-4 w-4 mr-2" />
                <SelectValue placeholder="Sort by" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="name">Name</SelectItem>
                <SelectItem value="price">Price</SelectItem>
                <SelectItem value="trend">Trend</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Prices Grid */}
      {filteredPrices.length > 0 ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filteredPrices.map((price) => (
            <Card key={price.id} className="hover:shadow-lg transition-shadow">
              <CardContent className="pt-6">
                <div className="space-y-4">
                  {/* Header */}
                  <div className="flex items-start justify-between">
                    <div>
                      <h3 className="font-semibold text-lg">{price.name}</h3>
                      <Badge className={`mt-1 ${getCategoryColor(price.category)}`}>
                        {price.category}
                      </Badge>
                    </div>
                    {price.trending && (
                      <Badge variant="secondary" className="bg-orange-100 text-orange-800">
                        🔥 Hot
                      </Badge>
                    )}
                  </div>

                  {/* Price */}
                  <div>
                    <div className="text-3xl font-bold">
                      ₹{price.price.toLocaleString()}
                    </div>
                    <p className="text-sm text-muted-foreground">per {price.unit}</p>
                  </div>

                  {/* Trend */}
                  <div className={`flex items-center gap-2 ${getTrendColor(price.trend)}`}>
                    {getTrendIcon(price.trend)}
                    <span className="font-semibold">
                      {Math.abs(price.trend)}% {price.trend > 0 ? 'increase' : 'decrease'}
                    </span>
                  </div>

                  {/* Seasonal Info */}
                  {price.seasonalPeak && (
                    <div className="pt-3 border-t">
                      <p className="text-xs text-muted-foreground">Peak Season</p>
                      <p className="text-sm font-medium">{price.seasonalPeak}</p>
                    </div>
                  )}

                  <div className="pt-3 border-t flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                    <Badge className={getConfidenceBadgeClass(price.confidence)}>
                      {price.confidence || 'Medium'} confidence
                    </Badge>
                    <span className="font-semibold">
                      Source: {price.dataSource || price.market || 'Regional estimate'}
                    </span>
                    <span>Updated: {formatTimestamp(price.lastUpdated)}</span>
                    {price.verified && (
                      <Badge className="bg-emerald-50 text-emerald-700">
                        Verified Agmarknet
                      </Badge>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <Card className="bg-muted/30">
          <CardContent className="pt-6 text-center py-16">
            <Search className="h-16 w-16 text-muted-foreground mx-auto mb-4 opacity-50" />
            <h3 className="text-lg font-semibold mb-2">No prices found</h3>
            <p className="text-muted-foreground">
              Try adjusting your search or filter criteria
            </p>
          </CardContent>
        </Card>
      )}

      {confidenceLegendEntries.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Confidence guide</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-3 md:grid-cols-3">
              {confidenceLegendEntries.map(([label, description]) => (
                <div
                  key={label}
                  className="rounded-xl border border-muted/40 bg-muted/20 p-3"
                >
                  <p className="text-xs uppercase tracking-wider text-muted-foreground">
                    {label} confidence
                  </p>
                  <p className="text-sm font-semibold">{description}</p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Market Insights */}
      <Card>
        <CardHeader>
          <CardTitle>Market Insights</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="p-4 bg-green-50 rounded-lg border border-green-200">
              <h4 className="font-semibold text-green-900 mb-2">Best Time to Sell</h4>
              <p className="text-sm text-green-800">
                {prices.filter(p => p.trend > 5).slice(0, 3).map(p => p.name).join(', ') || 'No significant upward trends'}
              </p>
            </div>
            <div className="p-4 bg-blue-50 rounded-lg border border-blue-200">
              <h4 className="font-semibold text-blue-900 mb-2">Trending Commodities</h4>
              <p className="text-sm text-blue-800">
                {prices.filter(p => p.trending).slice(0, 3).map(p => p.name).join(', ') || 'No trending items'}
              </p>
            </div>
            <div className="p-4 bg-orange-50 rounded-lg border border-orange-200">
              <h4 className="font-semibold text-orange-900 mb-2">Seasonal Recommendations</h4>
              <p className="text-sm text-orange-800">
                Consider planning for crops with upcoming peak seasons to maximize profits
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
