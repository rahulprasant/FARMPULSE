import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Lightbulb, TrendingUp, Brain, Loader2, ChevronRight, AlertCircle, RefreshCw } from "lucide-react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { aiAPI, handleAPIError } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";

interface Recommendation {
  type: string;
  crop: string;
  confidence: number;
  reason: string;
  action: string;
  expectedBenefit: string;
  priority: string;
}

interface PriceForecast {
  crop: string;
  currentPrice: number;
  predictedPrice: number;
  change: number;
  changePercent: number;
  timeframe: string;
  confidence: number;
  factors: string[];
}

interface InsightTip {
  category: string;
  title: string;
  description: string;
  impact: string;
}

export function FarmerAIInsights() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState("recommendations");
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Fetch AI recommendations
  const { data: recommendationsData, isLoading: recsLoading, error: recsError } = useQuery({
    queryKey: ['ai-recommendations'],
    queryFn: async () => {
      try {
        const response = await aiAPI.getRecommendations();
        return response.data.data;
      } catch (error) {
        console.error('AI Recommendations fetch error:', error);
        const errorMessage = handleAPIError(error);
        const errorStr = typeof errorMessage === 'string' ? errorMessage : (errorMessage as any).message || 'Failed to fetch recommendations';
        toast({
          title: "Error",
          description: errorStr,
          variant: "destructive",
        });
        throw error;
      }
    },
    staleTime: 5 * 60 * 1000,
    retry: 2,
    retryDelay: (attempt) => Math.min(1000 * 2 ** attempt, 10000),
  });

  // Fetch price forecasts
  const { data: forecastsData, isLoading: forecastsLoading, error: forecastsError } = useQuery({
    queryKey: ['price-forecasts'],
    queryFn: async () => {
      try {
        const response = await aiAPI.getPriceForecasts();
        return response.data.data;
      } catch (error) {
        console.error('Price Forecasts fetch error:', error);
        const errorMessage = handleAPIError(error);
        const errorStr = typeof errorMessage === 'string' ? errorMessage : (errorMessage as any).message || 'Failed to fetch forecasts';
        toast({
          title: "Error",
          description: errorStr,
          variant: "destructive",
        });
        throw error;
      }
    },
    staleTime: 5 * 60 * 1000,
    retry: 2,
    retryDelay: (attempt) => Math.min(1000 * 2 ** attempt, 10000),
  });

  // Fetch insights
  const { data: insightsData, isLoading: insightsLoading, error: insightsError } = useQuery({
    queryKey: ['ai-insights'],
    queryFn: async () => {
      try {
        const response = await aiAPI.getInsights();
        return response.data.data;
      } catch (error) {
        console.error('AI Insights fetch error:', error);
        const errorMessage = handleAPIError(error);
        const errorStr = typeof errorMessage === 'string' ? errorMessage : (errorMessage as any).message || 'Failed to fetch insights';
        toast({
          title: "Error",
          description: errorStr,
          variant: "destructive",
        });
        throw error;
      }
    },
    staleTime: 5 * 60 * 1000,
    retry: 2,
    retryDelay: (attempt) => Math.min(1000 * 2 ** attempt, 10000),
  });

  // Safely extract data with fallbacks
  const recommendations: Recommendation[] = recommendationsData?.recommendations || [];
  const forecasts: PriceForecast[] = forecastsData?.forecasts || [];
  const tips: InsightTip[] = insightsData?.tips || [];

  console.log('AI Insights Debug:', {
    recommendationsData,
    forecastsData,
    insightsData,
    recommendations: recommendations.length,
    forecasts: forecasts.length,
    tips: tips.length,
    recsError,
    forecastsError,
    insightsError
  });

  const handleRefreshAll = async () => {
    setIsRefreshing(true);
    try {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['ai-recommendations'] }),
        queryClient.invalidateQueries({ queryKey: ['price-forecasts'] }),
        queryClient.invalidateQueries({ queryKey: ['ai-insights'] }),
      ]);
      toast({ title: "Refreshed", description: "AI insights data refreshed successfully." });
    } catch {
      toast({ title: "Error", description: "Failed to refresh. Please try again.", variant: "destructive" });
    } finally {
      setIsRefreshing(false);
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority.toLowerCase()) {
      case 'high':
        return 'bg-red-100 text-red-800';
      case 'medium':
        return 'bg-orange-100 text-orange-800';
      default:
        return 'bg-blue-100 text-blue-800';
    }
  };

  const getConfidenceColor = (confidence: number) => {
    if (confidence >= 80) return 'text-green-600';
    if (confidence >= 60) return 'text-orange-600';
    return 'text-red-600';
  };

  const getImpactColor = (impact: string) => {
    switch (impact.toLowerCase()) {
      case 'high':
        return 'bg-green-100 text-green-800';
      case 'medium':
        return 'bg-yellow-100 text-yellow-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  // Show loading for each individual query
  if (recsLoading || forecastsLoading || insightsLoading) {
    return (
      <div className="space-y-6">
        <div className="mb-8 p-6 bg-purple-50 border-l-4 border-purple-500 rounded-lg">
          <div className="flex items-center gap-2">
            <Brain className="h-8 w-8 text-purple-600" />
            <h1 className="text-3xl font-bold tracking-tight text-purple-900">
              AI-POWERED INSIGHTS
            </h1>
          </div>
        </div>
        
        <div className="flex items-center justify-center min-h-[400px]">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <span className="ml-2">Analyzing your farming data...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="mb-8 p-6 bg-purple-50 border-l-4 border-purple-500 rounded-lg">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Brain className="h-8 w-8 text-purple-600" />
            <h1 className="text-3xl font-bold tracking-tight text-purple-900">
              AI-POWERED INSIGHTS
            </h1>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={handleRefreshAll}
            disabled={isRefreshing || recsLoading || forecastsLoading || insightsLoading}
          >
            <RefreshCw className={`h-4 w-4 mr-2 ${isRefreshing ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        </div>
        <p className="text-muted-foreground mt-2">
          Get personalized recommendations and predictions based on your farm data
        </p>
      </div>

      {/* Show error alerts if ALL queries failed */}
      {(recsError && forecastsError && insightsError) && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription className="flex items-center justify-between">
            <span>AI features are temporarily unavailable. Please try refreshing.</span>
            <Button variant="outline" size="sm" onClick={handleRefreshAll} disabled={isRefreshing} className="ml-4">
              <RefreshCw className={`h-4 w-4 mr-1 ${isRefreshing ? 'animate-spin' : ''}`} />
              Retry
            </Button>
          </AlertDescription>
        </Alert>
      )}

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList>
          <TabsTrigger value="recommendations">
            <Lightbulb className="h-4 w-4 mr-2" />
            Recommendations
          </TabsTrigger>
          <TabsTrigger value="forecasts">
            <TrendingUp className="h-4 w-4 mr-2" />
            Price Forecasts
          </TabsTrigger>
          <TabsTrigger value="tips">
            <AlertCircle className="h-4 w-4 mr-2" />
            Smart Tips
          </TabsTrigger>
        </TabsList>

        {/* Recommendations Tab */}
        <TabsContent value="recommendations" className="space-y-4">
          {recommendations.length === 0 ? (
            <Card>
              <CardContent className="pt-6">
                <div className="text-center py-12">
                  <Lightbulb className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                  <p className="text-muted-foreground">
                    Add crops to your dashboard to get personalized recommendations
                  </p>
                </div>
              </CardContent>
            </Card>
          ) : (
            recommendations.map((rec, idx) => (
              <Card key={idx} className="border-l-4 border-l-primary">
                <CardContent className="pt-6">
                  <div className="space-y-4">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          <Badge className={getPriorityColor(rec.priority)}>
                            {rec.priority} Priority
                          </Badge>
                          <Badge variant="outline">{rec.type}</Badge>
                        </div>
                        <h3 className="text-xl font-semibold mb-2">{rec.crop}</h3>
                        <p className="text-muted-foreground">{rec.reason}</p>
                      </div>
                      <div className={`text-3xl font-bold ${getConfidenceColor(rec.confidence)}`}>
                        {rec.confidence}%
                      </div>
                    </div>

                    <div className="bg-muted/50 rounded-lg p-4 space-y-3">
                      <div>
                        <p className="text-sm font-semibold mb-1">Recommended Action:</p>
                        <p className="text-sm flex items-start gap-2">
                          <ChevronRight className="h-4 w-4 mt-0.5 text-primary" />
                          {rec.action}
                        </p>
                      </div>
                      <div>
                        <p className="text-sm font-semibold mb-1">Expected Benefit:</p>
                        <p className="text-sm flex items-start gap-2">
                          <ChevronRight className="h-4 w-4 mt-0.5 text-primary" />
                          {rec.expectedBenefit}
                        </p>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </TabsContent>

        {/* Price Forecasts Tab */}
        <TabsContent value="forecasts" className="space-y-4">
          {forecasts.length === 0 ? (
            <Card>
              <CardContent className="pt-6">
                <div className="text-center py-12">
                  <TrendingUp className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                  <p className="text-muted-foreground">
                    No price forecasts available at the moment
                  </p>
                </div>
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {forecasts.map((forecast, idx) => (
                <Card key={idx}>
                  <CardHeader>
                    <CardTitle className="flex items-center justify-between">
                      <span>{forecast.crop}</span>
                      <Badge variant={forecast.change > 0 ? "default" : "destructive"}>
                        {forecast.change > 0 ? '+' : ''}{forecast.changePercent.toFixed(1)}%
                      </Badge>
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <p className="text-xs text-muted-foreground mb-1">Current Price</p>
                        <p className="text-2xl font-bold">₹{forecast.currentPrice}</p>
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground mb-1">Predicted</p>
                        <p className="text-2xl font-bold text-primary">₹{forecast.predictedPrice}</p>
                      </div>
                    </div>

                    <div>
                      <p className="text-xs text-muted-foreground mb-1">Timeframe</p>
                      <p className="font-medium">{forecast.timeframe}</p>
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <p className="text-xs text-muted-foreground">Confidence</p>
                        <span className={`font-semibold ${getConfidenceColor(forecast.confidence)}`}>
                          {forecast.confidence}%
                        </span>
                      </div>
                      <div className="w-full bg-gray-200 rounded-full h-2">
                        <div
                          className="bg-primary h-2 rounded-full transition-all"
                          style={{ width: `${forecast.confidence}%` }}
                        />
                      </div>
                    </div>

                    <div>
                      <p className="text-sm font-semibold mb-2">Key Factors:</p>
                      <ul className="space-y-1">
                        {forecast.factors.map((factor, idx) => (
                          <li key={idx} className="text-sm text-muted-foreground flex items-start gap-2">
                            <span className="h-1.5 w-1.5 rounded-full bg-primary mt-1.5" />
                            {factor}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        {/* Smart Tips Tab */}
        <TabsContent value="tips" className="space-y-4">
          {tips.length === 0 ? (
            <Card>
              <CardContent className="pt-6">
                <div className="text-center py-12">
                  <AlertCircle className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                  <p className="text-muted-foreground">
                    No tips available right now. Check back soon!
                  </p>
                </div>
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {tips.map((tip, idx) => (
                <Card key={idx}>
                  <CardHeader>
                    <div className="flex items-start justify-between">
                      <div>
                        <Badge variant="outline" className="mb-2">
                          {tip.category}
                        </Badge>
                        <CardTitle className="text-lg">{tip.title}</CardTitle>
                      </div>
                      <Badge className={getImpactColor(tip.impact)}>
                        {tip.impact} Impact
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <p className="text-muted-foreground">{tip.description}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
