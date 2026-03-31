import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Brain, TrendingUp, TrendingDown, Minus, Activity,
  Lightbulb, Target, Clock, BarChart3, RefreshCw,
  Download, Calendar, Zap, AlertCircle, CheckCircle,
  ArrowRight, Sparkles, Package, Truck, DollarSign,
  ShoppingCart, Loader2, AlertTriangle, ChevronRight,
  LayoutGrid, Users, Rocket
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { aiAPI, handleAPIError } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";
import { activityTracker } from "@/lib/activityTracker";

interface Recommendation {
  type: string;
  title: string;
  description: string;
  priority: string;
  action: string;
  product: string | null;
  confidence: number;
  expectedBenefit: string;
}

interface RecommendationSummary {
  total_inventory_items: number;
  low_stock_count: number;
  out_of_stock_count: number;
  pending_orders: number;
  completed_orders: number;
  trending_opportunities: number;
}

interface Insight {
  category: string;
  title: string;
  description: string;
  impact: string;
  icon: string;
  metric: string;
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
  recommendations: Array<{ type: string; title: string; description: string; priority: string }>;
  insights: Array<{ icon: string; text: string }>;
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

export default function DistributorAIInsights() {
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState("recommendations");

  // Activity data (for Activity Patterns tab)
  const [analysis, setAnalysis] = useState<AnalysisData | null>(null);
  const [activitySummary, setActivitySummary] = useState<ActivitySummary | null>(null);
  const [activityLoading, setActivityLoading] = useState(true);

  // Fetch distributor AI recommendations
  const {
    data: recsResponse,
    isLoading: recsLoading,
    error: recsError,
    refetch: refetchRecs
  } = useQuery({
    queryKey: ['distributor-ai-recommendations'],
    queryFn: async () => {
      try {
        const response = await aiAPI.getDistributorRecommendations();
        return response.data.data;
      } catch (error) {
        const errorMessage = handleAPIError(error);
        const errorStr = typeof errorMessage === 'string' ? errorMessage : (errorMessage as any).message || 'Failed to fetch recommendations';
        toast({ title: "Error", description: errorStr, variant: "destructive" });
        throw error;
      }
    },
    staleTime: 5 * 60 * 1000,
    retry: 1,
  });

  // Fetch distributor AI insights
  const {
    data: insightsResponse,
    isLoading: insightsLoading,
    error: insightsError,
    refetch: refetchInsights
  } = useQuery({
    queryKey: ['distributor-ai-insights'],
    queryFn: async () => {
      try {
        const response = await aiAPI.getDistributorInsights();
        return response.data.data;
      } catch (error) {
        const errorMessage = handleAPIError(error);
        const errorStr = typeof errorMessage === 'string' ? errorMessage : (errorMessage as any).message || 'Failed to fetch insights';
        toast({ title: "Error", description: errorStr, variant: "destructive" });
        throw error;
      }
    },
    staleTime: 5 * 60 * 1000,
    retry: 1,
  });

  // Fetch activity analysis
  useEffect(() => {
    const fetchActivityData = async () => {
      try {
        const [analysisRes, summaryRes] = await Promise.all([
          fetch('/api/activity/analysis', { credentials: 'include' }),
          fetch('/api/activity/summary', { credentials: 'include' })
        ]);
        if (analysisRes.ok) setAnalysis(await analysisRes.json());
        if (summaryRes.ok) setActivitySummary(await summaryRes.json());
      } catch (error) {
        console.error('Failed to fetch activity analysis:', error);
      } finally {
        setActivityLoading(false);
      }
    };
    fetchActivityData();
    activityTracker.viewAnalytics();
  }, []);

  const recommendations: Recommendation[] = recsResponse?.recommendations || [];
  const summary: RecommendationSummary = recsResponse?.summary || {};
  const insights: Insight[] = insightsResponse?.insights || [];

  const handleRefreshAll = () => {
    refetchRecs();
    refetchInsights();
    setActivityLoading(true);
    Promise.all([
      fetch('/api/activity/analysis', { credentials: 'include' }).then(r => r.ok ? r.json() : null),
      fetch('/api/activity/summary', { credentials: 'include' }).then(r => r.ok ? r.json() : null),
    ]).then(([a, s]) => {
      if (a) setAnalysis(a);
      if (s) setActivitySummary(s);
    }).finally(() => setActivityLoading(false));
  };

  const getPriorityColor = (priority: string) => {
    switch (priority?.toLowerCase()) {
      case 'high': return 'bg-red-100 text-red-700 border-red-200';
      case 'medium': return 'bg-amber-100 text-amber-700 border-amber-200';
      case 'low': return 'bg-blue-100 text-blue-700 border-blue-200';
      default: return 'bg-gray-100 text-gray-700 border-gray-200';
    }
  };

  const getConfidenceColor = (confidence: number) => {
    if (confidence >= 85) return 'text-green-600';
    if (confidence >= 70) return 'text-amber-600';
    return 'text-red-600';
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'urgent': return <AlertTriangle className="h-5 w-5 text-red-500" />;
      case 'action': return <Target className="h-5 w-5 text-blue-500" />;
      case 'opportunity': return <Zap className="h-5 w-5 text-green-500" />;
      case 'tip': return <Lightbulb className="h-5 w-5 text-yellow-500" />;
      default: return <Sparkles className="h-5 w-5 text-purple-500" />;
    }
  };

  const getInsightIcon = (icon: string) => {
    switch (icon) {
      case 'package': return <Package className="h-5 w-5 text-blue-500" />;
      case 'truck': return <Truck className="h-5 w-5 text-green-500" />;
      case 'alert': return <AlertTriangle className="h-5 w-5 text-red-500" />;
      case 'grid': return <LayoutGrid className="h-5 w-5 text-purple-500" />;
      case 'dollar': return <DollarSign className="h-5 w-5 text-green-600" />;
      case 'calendar': return <Calendar className="h-5 w-5 text-orange-500" />;
      case 'rocket': return <Rocket className="h-5 w-5 text-blue-600" />;
      case 'trending': return <TrendingUp className="h-5 w-5 text-green-500" />;
      case 'users': return <Users className="h-5 w-5 text-indigo-500" />;
      default: return <Sparkles className="h-5 w-5 text-primary" />;
    }
  };

  const getImpactColor = (impact: string) => {
    switch (impact?.toLowerCase()) {
      case 'high': return 'bg-green-100 text-green-800';
      case 'medium': return 'bg-yellow-100 text-yellow-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getTrendIcon = (trend: string) => {
    switch (trend) {
      case 'increasing': return <TrendingUp className="h-4 w-4 text-green-500" />;
      case 'decreasing': return <TrendingDown className="h-4 w-4 text-red-500" />;
      default: return <Minus className="h-4 w-4 text-gray-500" />;
    }
  };

  const isLoading = recsLoading || insightsLoading;

  if (isLoading && activityLoading) {
    return (
      <div className="space-y-6">
        <div className="mb-8 p-6 bg-gradient-to-r from-blue-50 to-purple-50 border-l-4 border-blue-500 rounded-lg">
          <div className="flex items-center gap-3">
            <Brain className="h-8 w-8 text-blue-600" />
            <div>
              <h1 className="text-3xl font-bold tracking-tight text-blue-900">AI INSIGHTS</h1>
              <p className="text-muted-foreground">Distributor Intelligence Dashboard</p>
            </div>
          </div>
        </div>
        <div className="flex items-center justify-center min-h-[400px]">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <span className="ml-3 text-muted-foreground">Analyzing your business data...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="mb-6 p-6 bg-gradient-to-r from-blue-50 to-purple-50 border-l-4 border-blue-500 rounded-lg">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Brain className="h-8 w-8 text-blue-600" />
            <div>
              <h1 className="text-3xl font-bold tracking-tight text-blue-900">AI INSIGHTS</h1>
              <p className="text-muted-foreground">Smart recommendations powered by your business data</p>
            </div>
          </div>
          <Button onClick={handleRefreshAll} variant="outline" size="sm">
            <RefreshCw className="h-4 w-4 mr-2" />
            Refresh
          </Button>
        </div>
      </div>

      {/* Quick Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Inventory Items</p>
                <p className="text-2xl font-bold">{summary.total_inventory_items || 0}</p>
              </div>
              <Package className="h-8 w-8 text-blue-500/50" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Low Stock</p>
                <p className="text-2xl font-bold text-amber-600">{summary.low_stock_count || 0}</p>
              </div>
              <AlertTriangle className="h-8 w-8 text-amber-500/50" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Pending Orders</p>
                <p className="text-2xl font-bold text-orange-600">{summary.pending_orders || 0}</p>
              </div>
              <ShoppingCart className="h-8 w-8 text-orange-500/50" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Opportunities</p>
                <p className="text-2xl font-bold text-green-600">{summary.trending_opportunities || 0}</p>
              </div>
              <TrendingUp className="h-8 w-8 text-green-500/50" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Error alerts */}
      {(recsError || insightsError) && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            Some AI features may be temporarily limited. Data shown may not be up-to-date.
          </AlertDescription>
        </Alert>
      )}

      {/* Main Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="recommendations" className="flex items-center gap-2">
            <Lightbulb className="h-4 w-4" />
            AI Recommendations
          </TabsTrigger>
          <TabsTrigger value="insights" className="flex items-center gap-2">
            <Sparkles className="h-4 w-4" />
            Insights
          </TabsTrigger>
          <TabsTrigger value="patterns" className="flex items-center gap-2">
            <Activity className="h-4 w-4" />
            Activity Patterns
          </TabsTrigger>
        </TabsList>

        {/* ==================== AI RECOMMENDATIONS TAB ==================== */}
        <TabsContent value="recommendations" className="space-y-4 mt-4">
          {recsLoading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="h-6 w-6 animate-spin text-primary" />
              <span className="ml-2 text-muted-foreground">Generating recommendations...</span>
            </div>
          ) : recommendations.length === 0 ? (
            <Card>
              <CardContent className="pt-6">
                <div className="text-center py-12">
                  <CheckCircle className="h-12 w-12 mx-auto mb-4 text-green-500" />
                  <h3 className="text-lg font-semibold mb-2">Everything Looks Good!</h3>
                  <p className="text-muted-foreground">
                    No urgent recommendations right now. Keep managing your inventory and orders.
                  </p>
                </div>
              </CardContent>
            </Card>
          ) : (
            recommendations.map((rec, idx) => (
              <Card key={idx} className={`border-l-4 ${
                rec.priority === 'high' ? 'border-l-red-500' : 
                rec.priority === 'medium' ? 'border-l-amber-500' : 'border-l-blue-500'
              }`}>
                <CardContent className="pt-6">
                  <div className="flex items-start gap-4">
                    <div className="p-2.5 bg-muted rounded-lg shrink-0">
                      {getTypeIcon(rec.type)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1 flex-wrap">
                        <h4 className="font-semibold text-base">{rec.title}</h4>
                        <Badge className={getPriorityColor(rec.priority)} variant="outline">
                          {rec.priority} priority
                        </Badge>
                        <span className={`text-sm font-semibold ${getConfidenceColor(rec.confidence)}`}>
                          {rec.confidence}% confidence
                        </span>
                      </div>
                      <p className="text-sm text-muted-foreground mb-3">{rec.description}</p>
                      {rec.expectedBenefit && (
                        <div className="bg-green-50 rounded-lg p-3 flex items-start gap-2">
                          <ChevronRight className="h-4 w-4 mt-0.5 text-green-600 shrink-0" />
                          <p className="text-sm text-green-800">
                            <span className="font-medium">Expected Benefit:</span> {rec.expectedBenefit}
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </TabsContent>

        {/* ==================== INSIGHTS TAB ==================== */}
        <TabsContent value="insights" className="space-y-4 mt-4">
          {insightsLoading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="h-6 w-6 animate-spin text-primary" />
              <span className="ml-2 text-muted-foreground">Analyzing business data...</span>
            </div>
          ) : insights.length === 0 ? (
            <Card>
              <CardContent className="pt-6">
                <div className="text-center py-12">
                  <Brain className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                  <h3 className="text-lg font-semibold mb-2">No Insights Yet</h3>
                  <p className="text-muted-foreground">
                    Start building your inventory and processing orders to generate business insights.
                  </p>
                </div>
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {insights.map((insight, idx) => (
                <Card key={idx} className="hover:shadow-md transition-shadow">
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-3">
                        <div className="p-2 bg-primary/10 rounded-lg">
                          {getInsightIcon(insight.icon)}
                        </div>
                        <div>
                          <Badge variant="outline" className="mb-1 text-xs">
                            {insight.category}
                          </Badge>
                          <CardTitle className="text-base">{insight.title}</CardTitle>
                        </div>
                      </div>
                      <div className="flex flex-col items-end gap-1">
                        <Badge className={getImpactColor(insight.impact)}>
                          {insight.impact} Impact
                        </Badge>
                        {insight.metric && (
                          <span className="text-lg font-bold text-primary">{insight.metric}</span>
                        )}
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-muted-foreground">{insight.description}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        {/* ==================== ACTIVITY PATTERNS TAB ==================== */}
        <TabsContent value="patterns" className="space-y-4 mt-4">
          {activityLoading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="h-6 w-6 animate-spin text-primary" />
              <span className="ml-2 text-muted-foreground">Loading activity data...</span>
            </div>
          ) : (
            <>
              {/* Activity Quick Stats */}
              {activitySummary && (
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                  <Card>
                    <CardContent className="pt-6">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-sm text-muted-foreground">Today</p>
                          <p className="text-2xl font-bold">{activitySummary.today}</p>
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
                          <p className="text-2xl font-bold">{activitySummary.thisWeek}</p>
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
                          <p className="text-2xl font-bold">{activitySummary.thisMonth}</p>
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

              {/* Engagement Score Bar */}
              {analysis && (
                <Card>
                  <CardHeader className="pb-2">
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-lg">Engagement Score</CardTitle>
                      <div className="flex items-center gap-2">
                        {getTrendIcon(analysis.activity_trend)}
                        <span className="text-sm text-muted-foreground capitalize">
                          {analysis.activity_trend?.replace('_', ' ')}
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

              {/* Activity Patterns Grid */}
              {analysis?.patterns && (
                <div className="grid md:grid-cols-2 gap-4">
                  {/* Top Actions */}
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-lg">Top Actions</CardTitle>
                      <CardDescription>Your most frequent activities</CardDescription>
                    </CardHeader>
                    <CardContent>
                      {Object.entries(analysis.patterns.most_common_actions || {}).length > 0 ? (
                        <div className="space-y-3">
                          {Object.entries(analysis.patterns.most_common_actions).map(([action, count]) => (
                            <div key={action} className="flex items-center justify-between">
                              <span className="text-sm capitalize">{action.replace(/_/g, ' ')}</span>
                              <Badge variant="secondary">{count}</Badge>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="text-sm text-muted-foreground">No activity data yet. Use the platform more to see patterns.</p>
                      )}
                    </CardContent>
                  </Card>

                  {/* Peak Activity Hours */}
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-lg">Peak Activity Hours</CardTitle>
                      <CardDescription>When you're most active</CardDescription>
                    </CardHeader>
                    <CardContent>
                      {(analysis.patterns.peak_activity_hours || []).length > 0 ? (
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
                        <p className="text-sm text-muted-foreground">No peak hours data yet.</p>
                      )}
                    </CardContent>
                  </Card>

                  {/* Most Visited Pages */}
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-lg">Most Visited Pages</CardTitle>
                      <CardDescription>Pages you use the most</CardDescription>
                    </CardHeader>
                    <CardContent>
                      {Object.entries(analysis.patterns.most_visited_pages || {}).length > 0 ? (
                        <div className="space-y-3">
                          {Object.entries(analysis.patterns.most_visited_pages).map(([page, count]) => (
                            <div key={page} className="flex items-center justify-between">
                              <span className="text-sm capitalize">{page.replace(/-/g, ' ').replace(/_/g, ' ')}</span>
                              <Badge variant="secondary">{count} visits</Badge>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="text-sm text-muted-foreground">No page visit data yet.</p>
                      )}
                    </CardContent>
                  </Card>

                  {/* Activity Overview */}
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-lg">Activity Overview</CardTitle>
                      <CardDescription>Your overall platform usage</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="grid grid-cols-2 gap-4">
                        <div className="text-center p-4 bg-muted rounded-lg">
                          <p className="text-2xl font-bold">{analysis.patterns.total_activities || 0}</p>
                          <p className="text-xs text-muted-foreground">Total Activities</p>
                        </div>
                        <div className="text-center p-4 bg-muted rounded-lg">
                          <p className="text-2xl font-bold">{analysis.patterns.unique_action_types || 0}</p>
                          <p className="text-xs text-muted-foreground">Unique Actions</p>
                        </div>
                        <div className="text-center p-4 bg-muted rounded-lg">
                          <p className="text-2xl font-bold">{Object.keys(analysis.patterns.most_visited_pages || {}).length}</p>
                          <p className="text-xs text-muted-foreground">Pages Visited</p>
                        </div>
                        <div className="text-center p-4 bg-muted rounded-lg">
                          <p className="text-2xl font-bold">{analysis.engagement_score || 0}</p>
                          <p className="text-xs text-muted-foreground">Engagement Score</p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              )}

              {/* No activity data fallback */}
              {!analysis?.patterns && (
                <Card>
                  <CardContent className="pt-6">
                    <div className="text-center py-12">
                      <Activity className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                      <h3 className="text-lg font-semibold mb-2">No Activity Data Yet</h3>
                      <p className="text-muted-foreground">
                        Keep using the platform to build your activity history and see patterns.
                      </p>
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
            </>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
