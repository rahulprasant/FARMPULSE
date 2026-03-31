import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { TrendingUp, TrendingDown, DollarSign, Package, ShoppingCart, Percent } from "lucide-react";
import { useAuth } from "@/lib/AuthContext";
import { useToast } from "@/hooks/use-toast";

interface AnalyticsData {
  totalSales: number;
  totalPurchases: number;
  totalProfit: number;
  profitMargin: number;
  activeProducts: number;
  pendingConsumerOrders: number;
  acceptedConsumerOrders: number;
  pendingFarmerOrders: number;
  acceptedFarmerOrders: number;
  inventoryValue: number;
  topProducts: Array<{
    product_name: string;
    total_sold: number;
    revenue: number;
  }>;
  recentSales: Array<{
    product_name: string;
    quantity: number;
    total_price: number;
    created_at: string | number;
  }>;
}

export default function Analytics() {
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();
  const { toast } = useToast();

  useEffect(() => {
    fetchAnalytics();
  }, []);

  const fetchAnalytics = async () => {
    try {
      // Use the dedicated analytics endpoint that uses the correct ORM queries
      const response = await fetch('/api/distributor/analytics', {
        credentials: 'include'
      });

      if (response.ok) {
        const data = await response.json();
        setAnalytics({
          totalSales: data.totalSales || 0,
          totalPurchases: data.totalPurchases || 0,
          totalProfit: data.totalProfit || 0,
          profitMargin: data.profitMargin || 0,
          activeProducts: data.activeProducts || 0,
          pendingConsumerOrders: data.pendingConsumerOrders || 0,
          acceptedConsumerOrders: data.acceptedConsumerOrders || 0,
          pendingFarmerOrders: data.pendingFarmerOrders || 0,
          acceptedFarmerOrders: data.acceptedFarmerOrders || 0,
          inventoryValue: data.inventoryValue || 0,
          topProducts: data.topProducts || [],
          recentSales: data.recentSales || []
        });
      } else {
        console.error('Analytics API returned:', response.status);
        // Set empty analytics so UI still renders
        setAnalytics({
          totalSales: 0,
          totalPurchases: 0,
          totalProfit: 0,
          profitMargin: 0,
          activeProducts: 0,
          pendingConsumerOrders: 0,
          acceptedConsumerOrders: 0,
          pendingFarmerOrders: 0,
          acceptedFarmerOrders: 0,
          inventoryValue: 0,
          topProducts: [],
          recentSales: []
        });
      }
    } catch (error) {
      console.error('Analytics fetch error:', error);
      // Even on error, set empty analytics so the page renders
      setAnalytics({
        totalSales: 0,
        totalPurchases: 0,
        totalProfit: 0,
        profitMargin: 0,
        activeProducts: 0,
        pendingConsumerOrders: 0,
        acceptedConsumerOrders: 0,
        pendingFarmerOrders: 0,
        acceptedFarmerOrders: 0,
        inventoryValue: 0,
        topProducts: [],
        recentSales: []
      });
      toast({
        title: "Warning",
        description: "Analytics data could not be loaded",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="container mx-auto p-6">
        <div className="text-center py-12">
          <TrendingUp className="h-12 w-12 animate-pulse mx-auto mb-4 text-primary" />
          <p>Loading analytics...</p>
        </div>
      </div>
    );
  }

  if (!analytics) {
    return (
      <div className="container mx-auto p-6">
        <Card>
          <CardContent className="pt-6 text-center">
            <Package className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
            <p className="text-muted-foreground mb-2">Analytics could not be loaded</p>
            <p className="text-sm text-muted-foreground">Please try refreshing the page or check your connection.</p>
            <button 
              onClick={() => { setLoading(true); fetchAnalytics(); }}
              className="mt-4 px-4 py-2 bg-primary text-white rounded-md hover:bg-primary/90 text-sm"
            >
              Retry
            </button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6 max-w-7xl">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-primary mb-2">Analytics</h1>
        <p className="text-muted-foreground">Track your business performance and insights</p>
      </div>

      {/* Key Metrics */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4 mb-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Sales</CardTitle>
            <DollarSign className="h-4 w-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">₹{analytics.totalSales.toFixed(2)}</div>
            <p className="text-xs text-muted-foreground">
              {analytics.acceptedConsumerOrders} orders completed
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Purchases</CardTitle>
            <ShoppingCart className="h-4 w-4 text-orange-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-orange-600">₹{analytics.totalPurchases.toFixed(2)}</div>
            <p className="text-xs text-muted-foreground">
              {analytics.acceptedFarmerOrders} from farmers
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Net Profit</CardTitle>
            {analytics.totalProfit >= 0 ? (
              <TrendingUp className="h-4 w-4 text-primary" />
            ) : (
              <TrendingDown className="h-4 w-4 text-red-500" />
            )}
          </CardHeader>
          <CardContent>
            <div className={`text-2xl font-bold ${analytics.totalProfit >= 0 ? 'text-primary' : 'text-red-600'}`}>
              ₹{analytics.totalProfit.toFixed(2)}
            </div>
            <p className="text-xs text-muted-foreground">
              Sales - Purchases
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Profit Margin</CardTitle>
            <Percent className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{analytics.profitMargin.toFixed(1)}%</div>
            <p className="text-xs text-muted-foreground">
              Average margin
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Secondary Metrics */}
      <div className="grid gap-4 md:grid-cols-3 mb-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Products</CardTitle>
            <Package className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{analytics.activeProducts}</div>
            <p className="text-xs text-muted-foreground">
              In marketplace
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Inventory Value</CardTitle>
            <DollarSign className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">₹{analytics.inventoryValue.toFixed(2)}</div>
            <p className="text-xs text-muted-foreground">
              Current stock value
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Pending Actions</CardTitle>
            <Package className="h-4 w-4 text-orange-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{analytics.pendingConsumerOrders}</div>
            <p className="text-xs text-muted-foreground">
              Consumer orders to process
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {/* Top Products */}
        <Card>
          <CardHeader>
            <CardTitle>Top Products</CardTitle>
            <CardDescription>Best performing products by revenue</CardDescription>
          </CardHeader>
          <CardContent>
            {analytics.topProducts.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-4">No sales data yet</p>
            ) : (
              <div className="space-y-4">
                {analytics.topProducts.map((product, index) => (
                  <div key={index} className="flex items-center justify-between">
                    <div className="flex-1">
                      <p className="font-medium">{product.product_name}</p>
                      <p className="text-sm text-muted-foreground">
                        {product.total_sold} units sold
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold text-green-600">₹{product.revenue.toFixed(2)}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Recent Sales */}
        <Card>
          <CardHeader>
            <CardTitle>Recent Sales</CardTitle>
            <CardDescription>Latest completed orders</CardDescription>
          </CardHeader>
          <CardContent>
            {analytics.recentSales.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-4">No recent sales</p>
            ) : (
              <div className="space-y-4">
                {analytics.recentSales.map((sale, index) => (
                  <div key={index} className="flex items-center justify-between">
                    <div className="flex-1">
                      <p className="font-medium">{sale.product_name}</p>
                      <p className="text-sm text-muted-foreground">
                        {sale.quantity} units • {new Date(sale.created_at).toLocaleDateString()}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold">₹{sale.total_price.toFixed(2)}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Business Insights */}
      <Card className="mt-6">
        <CardHeader>
          <CardTitle>Business Insights</CardTitle>
          <CardDescription>Key observations and recommendations</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {analytics.profitMargin < 10 && (
            <div className="p-3 bg-orange-50 border border-orange-200 rounded-md">
              <p className="text-sm text-orange-800">
                ⚠️ Your profit margin is {analytics.profitMargin.toFixed(1)}%. Consider reviewing your pricing strategy to improve profitability.
              </p>
            </div>
          )}
          
          {analytics.activeProducts === 0 && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-md">
              <p className="text-sm text-red-800">
                ⚠️ You have no active products. Add products to start selling to consumers.
              </p>
            </div>
          )}

          {analytics.pendingConsumerOrders > 0 && (
            <div className="p-3 bg-blue-50 border border-blue-200 rounded-md">
              <p className="text-sm text-blue-800">
                📦 You have {analytics.pendingConsumerOrders} pending consumer order{analytics.pendingConsumerOrders > 1 ? 's' : ''} waiting for your response.
              </p>
            </div>
          )}

          {analytics.profitMargin >= 20 && (
            <div className="p-3 bg-green-50 border border-green-200 rounded-md">
              <p className="text-sm text-green-800">
                ✓ Great job! Your profit margin of {analytics.profitMargin.toFixed(1)}% is healthy. Keep maintaining good pricing.
              </p>
            </div>
          )}

          {analytics.inventoryValue > analytics.totalSales && analytics.totalSales > 0 && (
            <div className="p-3 bg-yellow-50 border border-yellow-200 rounded-md">
              <p className="text-sm text-yellow-800">
                💡 Your inventory value (₹{analytics.inventoryValue.toFixed(2)}) exceeds your sales. Consider focusing on moving existing inventory before purchasing more.
              </p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
