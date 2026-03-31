import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  Brain, TrendingUp, TrendingDown, Minus, Activity, 
  Lightbulb, Target, Clock, BarChart3, RefreshCw,
  Download, Calendar, Zap, AlertCircle, CheckCircle,
  ArrowRight, Sparkles, ShoppingBag, IndianRupee, Loader2
} from "lucide-react";
import { activityTracker } from "@/lib/activityTracker";

interface Recommendation {
  type: string;
  title: string;
  description: string;
  priority: string;
}

interface Insight {
  icon: string;
  text: string;
}

interface ActivityPattern {
  most_common_actions: Record<string, number>;
  most_visited_pages: Record<string, number>;
  peak_activity_hours: Array<{ hour: number; count: number }>;
  total_activities: number;
  unique_action_types: number;
}

interface AnalysisData {
  summary: string;
  recommendations: Recommendation[];
  insights: Insight[];
  patterns: ActivityPattern;
  engagement_score: number;
  activity_trend: string;
  generated_at: string;
}

interface ActivitySummary {
  today: number;
  thisWeek: number;
  thisMonth: number;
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

interface SmartTip {
  category: string;
  title: string;
  description: string;
  impact: string;
}

export default function ActivityAnalysis() {
  const [analysis, setAnalysis] = useState<AnalysisData | null>(null);
  const [summary, setSummary] = useState<ActivitySummary | null>(null);
  const [priceForecasts, setPriceForecasts] = useState<PriceForecast[]>([]);
  const [smartTips, setSmartTips] = useState<SmartTip[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  useEffect(() => {
    fetchData();
    activityTracker.viewAnalytics();
  }, []);

  const fetchData = async () => {
    try {
      const [analysisRes, summaryRes, forecastRes, tipsRes] = await Promise.all([
        fetch('/api/activity/analysis', { credentials: 'include' }),
        fetch('/api/activity/summary', { credentials: 'include' }),
        fetch('/api/ai/price-forecast', { credentials: 'include' }).catch(() => null),
        fetch('/api/ai/farm-insights', { credentials: 'include' }).catch(() => null),
      ]);

      if (analysisRes.ok) {
        setAnalysis(await analysisRes.json());
      }
      if (summaryRes.ok) {
        setSummary(await summaryRes.json());
      }
      if (forecastRes && forecastRes.ok) {
        const fData = await forecastRes.json();
        setPriceForecasts(fData?.data?.forecasts || []);
      }
      if (tipsRes && tipsRes.ok) {
        const tData = await tipsRes.json();
        setSmartTips(tData?.data?.tips || []);
      }
    } catch (error) {
      console.error('Failed to fetch analysis:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await fetchData();
    setIsRefreshing(false);
  };

  const handleExport = async () => {
    try {
      const res = await fetch('/api/user/data-export', { credentials: 'include' });
      if (res.ok) {
        const data = await res.json();
        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `farmpulse_data_export_${new Date().toISOString().split('T')[0]}.json`;
        a.click();
        URL.revokeObjectURL(url);
      }
    } catch (error) {
      console.error('Failed to export data:', error);
    }
  };

  const getTrendIcon = (trend: string) => {
    switch (trend) {
      case 'increasing': return <TrendingUp className="h-4 w-4 text-green-500" />;
      case 'decreasing': return <TrendingDown className="h-4 w-4 text-red-500" />;
      default: return <Minus className="h-4 w-4 text-gray-500" />;
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high': return 'bg-red-100 text-red-700';
      case 'medium': return 'bg-yellow-100 text-yellow-700';
      default: return 'bg-blue-100 text-blue-700';
    }
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'tip': return <Lightbulb className="h-5 w-5 text-yellow-500" />;
      case 'action': return <Target className="h-5 w-5 text-blue-500" />;
      case 'opportunity': return <Zap className="h-5 w-5 text-green-500" />;
      default: return <AlertCircle className="h-5 w-5 text-gray-500" />;
    }
  };

  const getImpactColor = (impact: string) => {
    switch (impact?.toLowerCase()) {
      case 'high': return 'bg-green-100 text-green-800';
      case 'medium': return 'bg-yellow-100 text-yellow-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getConfidenceColor = (confidence: number) => {
    if (confidence >= 80) return 'text-green-600';
    if (confidence >= 60) return 'text-orange-600';
    return 'text-red-600';
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <Brain className="h-12 w-12 text-primary mx-auto mb-4 animate-pulse" />
          <p className="text-muted-foreground">AI is analyzing your activity...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex-1">
          <div className="mb-6 p-6 bg-gradient-to-r from-emerald-50 to-teal-50 border-l-4 border-emerald-500 rounded-lg">
            <div className="flex items-center gap-3">
              <Brain className="h-8 w-8 text-emerald-600" />
              <div>
                <h1 className="text-3xl font-bold tracking-tight text-emerald-900">AI INSIGHTS</h1>
                <p className="text-muted-foreground">
                  Personalized recommendations, price tracking, and smart shopping tips
                </p>
              </div>
            </div>
          </div>
        </div>
        <div className="flex gap-2 ml-4">
          <Button variant="outline" onClick={handleExport}>
            <Download className="h-4 w-4 mr-2" />
            Export
          </Button>
          <Button onClick={handleRefresh} disabled={isRefreshing}>
            <RefreshCw className={`h-4 w-4 mr-2 ${isRefreshing ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        </div>
      </div>

      {/* Quick Stats */}
      {summary && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Today</p>
                  <p className="text-2xl font-bold">{summary.today}</p>
                </div>
                <Calendar className="h-8 w-8 text-muted-foreground/50" />
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">This Week</p>
                  <p className="text-2xl font-bold">{summary.thisWeek}</p>
                </div>
                <Activity className="h-8 w-8 text-muted-foreground/50" />
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">This Month</p>
                  <p className="text-2xl font-bold">{summary.thisMonth}</p>
                </div>
                <BarChart3 className="h-8 w-8 text-muted-foreground/50" />
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Engagement</p>
                  <p className="text-2xl font-bold">{analysis?.engagement_score || 0}/100</p>
                </div>
                <Sparkles className="h-8 w-8 text-primary/50" />
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Engagement Score */}
      {analysis && (
        <Card>
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardTitle className="text-lg">Engagement Score</CardTitle>
              <div className="flex items-center gap-2">
                {getTrendIcon(analysis.activity_trend)}
                <span className="text-sm text-muted-foreground capitalize">
                  {analysis.activity_trend.replace('_', ' ')}
                </span>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span>Your score</span>
                <span className="font-medium">{analysis.engagement_score}%</span>
              </div>
              <Progress value={analysis.engagement_score} className="h-3" />
            </div>
            <p className="mt-4 text-sm text-muted-foreground">{analysis.summary}</p>
          </CardContent>
        </Card>
      )}

      <Tabs defaultValue="recommendations" className="w-full">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="recommendations">
            <Lightbulb className="h-4 w-4 mr-1" />
            <span className="hidden sm:inline">AI </span>Recommendations
          </TabsTrigger>
          <TabsTrigger value="prices">
            <IndianRupee className="h-4 w-4 mr-1" />
            <span className="hidden sm:inline">Price </span>Forecasts
          </TabsTrigger>
          <TabsTrigger value="tips">
            <ShoppingBag className="h-4 w-4 mr-1" />
            Smart Tips
          </TabsTrigger>
          <TabsTrigger value="patterns">
            <BarChart3 className="h-4 w-4 mr-1" />
            <span className="hidden sm:inline">Activity </span>Patterns
          </TabsTrigger>
        </TabsList>

        {/* Recommendations Tab */}
        <TabsContent value="recommendations" className="space-y-4">
          {analysis?.recommendations && analysis.recommendations.length > 0 ? (
            analysis.recommendations.map((rec, index) => (
              <Card key={index}>
                <CardContent className="pt-6">
                  <div className="flex items-start gap-4">
                    <div className="p-2 bg-muted rounded-lg">
                      {getTypeIcon(rec.type)}
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <h4 className="font-semibold">{rec.title}</h4>
                        <Badge className={getPriorityColor(rec.priority)}>
                          {rec.priority}
                        </Badge>
                      </div>
                      <p className="text-sm text-muted-foreground">{rec.description}</p>
                    </div>
                    <Button variant="ghost" size="sm">
                      <ArrowRight className="h-4 w-4" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))
          ) : (
            <Card>
              <CardContent className="pt-6 text-center">
                <CheckCircle className="h-12 w-12 text-green-500 mx-auto mb-4" />
                <p className="text-muted-foreground">
                  Great job! Keep browsing products and placing orders to get personalized recommendations.
                </p>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        {/* Price Forecasts Tab */}
        <TabsContent value="prices" className="space-y-4">
          {priceForecasts.length > 0 ? (
            <div className="grid gap-4 md:grid-cols-2">
              {priceForecasts.map((forecast, idx) => (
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

                    {forecast.factors && forecast.factors.length > 0 && (
                      <div>
                        <p className="text-sm font-semibold mb-2">Key Factors:</p>
                        <ul className="space-y-1">
                          {forecast.factors.map((factor, fIdx) => (
                            <li key={fIdx} className="text-sm text-muted-foreground flex items-start gap-2">
                              <span className="h-1.5 w-1.5 rounded-full bg-primary mt-1.5 shrink-0" />
                              {factor}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <Card>
              <CardContent className="pt-6 text-center">
                <TrendingUp className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <p className="text-muted-foreground">
                  Price forecasts will appear here once market data is available. Check back soon!
                </p>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        {/* Smart Tips Tab */}
        <TabsContent value="tips" className="space-y-4">
          {smartTips.length > 0 ? (
            <div className="grid gap-4 md:grid-cols-2">
              {smartTips.map((tip, idx) => (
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
          ) : (
            <Card>
              <CardContent className="pt-6 text-center">
                <Lightbulb className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <p className="text-muted-foreground">
                  Smart shopping tips will appear here. Keep using the platform for personalized advice!
                </p>
              </CardContent>
            </Card>
          )}

          {/* Additional Consumer Tips */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <ShoppingBag className="h-5 w-5 text-primary" />
                Smart Shopping Guide
              </CardTitle>
              <CardDescription>Tips to get the best deals on fresh produce</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="p-3 bg-green-50 border border-green-200 rounded-md">
                <p className="text-sm text-green-800">
                  🛒 <strong>Compare Prices:</strong> Check multiple distributors before ordering. Prices can vary 10-20% for the same product.
                </p>
              </div>
              <div className="p-3 bg-blue-50 border border-blue-200 rounded-md">
                <p className="text-sm text-blue-800">
                  📦 <strong>Bulk Buying:</strong> Ordering larger quantities often gets you better per-kg rates and saves on delivery fees.
                </p>
              </div>
              <div className="p-3 bg-amber-50 border border-amber-200 rounded-md">
                <p className="text-sm text-amber-800">
                  📅 <strong>Seasonal Buying:</strong> Buy seasonal produce for the freshest quality and lowest prices. Check the Price Forecasts tab.
                </p>
              </div>
              <div className="p-3 bg-purple-50 border border-purple-200 rounded-md">
                <p className="text-sm text-purple-800">
                  ⭐ <strong>Direct from Farm:</strong> Products sourced directly from farmers through FarmPulse are fresher and more affordable.
                </p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Patterns Tab */}
        <TabsContent value="patterns" className="space-y-4">
          {analysis?.patterns ? (
            <div className="grid md:grid-cols-2 gap-4">
              {/* Top Actions */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Top Actions</CardTitle>
                  <CardDescription>Your most frequent activities</CardDescription>
                </CardHeader>
                <CardContent>
                  {Object.entries(analysis.patterns.most_common_actions).length > 0 ? (
                    <div className="space-y-3">
                      {Object.entries(analysis.patterns.most_common_actions).map(([action, count]) => (
                        <div key={action} className="flex items-center justify-between">
                          <span className="text-sm capitalize">{action.replace('_', ' ')}</span>
                          <Badge variant="secondary">{count}</Badge>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-muted-foreground">No activity data yet. Browse products and place orders to see patterns.</p>
                  )}
                </CardContent>
              </Card>

              {/* Peak Hours */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Peak Activity Hours</CardTitle>
                  <CardDescription>When you're most active</CardDescription>
                </CardHeader>
                <CardContent>
                  {analysis.patterns.peak_activity_hours.length > 0 ? (
                    <div className="space-y-3">
                      {analysis.patterns.peak_activity_hours.map(({ hour, count }) => (
                        <div key={hour} className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <Clock className="h-4 w-4 text-muted-foreground" />
                            <span className="text-sm">
                              {hour === 0 ? '12 AM' : hour < 12 ? `${hour} AM` : hour === 12 ? '12 PM' : `${hour - 12} PM`}
                            </span>
                          </div>
                          <Badge variant="secondary">{count} activities</Badge>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-muted-foreground">No data yet</p>
                  )}
                </CardContent>
              </Card>

              {/* Stats Summary */}
              <Card className="md:col-span-2">
                <CardHeader>
                  <CardTitle className="text-lg">Activity Overview</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div className="text-center p-4 bg-muted rounded-lg">
                      <p className="text-2xl font-bold">{analysis.patterns.total_activities}</p>
                      <p className="text-sm text-muted-foreground">Total Activities</p>
                    </div>
                    <div className="text-center p-4 bg-muted rounded-lg">
                      <p className="text-2xl font-bold">{analysis.patterns.unique_action_types}</p>
                      <p className="text-sm text-muted-foreground">Unique Actions</p>
                    </div>
                    <div className="text-center p-4 bg-muted rounded-lg">
                      <p className="text-2xl font-bold">{Object.keys(analysis.patterns.most_visited_pages).length}</p>
                      <p className="text-sm text-muted-foreground">Pages Visited</p>
                    </div>
                    <div className="text-center p-4 bg-muted rounded-lg">
                      <p className="text-2xl font-bold">{analysis.engagement_score}</p>
                      <p className="text-sm text-muted-foreground">Engagement Score</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          ) : (
            <Card>
              <CardContent className="pt-6 text-center">
                <Activity className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <p className="text-muted-foreground">
                  Keep using the platform to build your activity history and see patterns.
                </p>
              </CardContent>
            </Card>
          )}
        </TabsContent>
      </Tabs>

      {/* Insights Section */}
      {analysis?.insights && analysis.insights.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-primary" />
              Your Insights
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-3">
              {analysis.insights.map((insight, index) => (
                <div key={index} className="flex items-center gap-3 p-3 bg-muted/50 rounded-lg">
                  <div className="p-2 bg-primary/10 rounded-full">
                    <Sparkles className="h-4 w-4 text-primary" />
                  </div>
                  <p className="text-sm">{insight.text}</p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Last Updated */}
      {analysis?.generated_at && (
        <p className="text-xs text-muted-foreground text-center">
          Analysis generated: {new Date(analysis.generated_at).toLocaleString()}
        </p>
      )}
    </div>
  );
}
