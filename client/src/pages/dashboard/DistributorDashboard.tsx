import { useEffect, useState, lazy, Suspense } from "react";
import { useRoute } from "wouter";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { StatCard } from "@/components/dashboard/StatCard";
import DistributorAIInsights from "@/components/dashboard/DistributorAIInsights";
import UserProfile from "@/components/dashboard/UserProfile";
import { Package, Truck, AlertTriangle, TrendingUp, Plus, Loader2 } from "lucide-react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { activityTracker } from "@/lib/activityTracker";
import { useAuth } from "@/lib/AuthContext";

// Lazy load marketplace pages
const AddProducts = lazy(() => import("@/pages/distributor/AddProducts"));
const ConsumerOrders = lazy(() => import("@/pages/distributor/ConsumerOrders"));
const DistributorInventory = lazy(() => import("@/pages/marketplace/DistributorInventory"));
const DistributorInventoryPage = lazy(() => import("@/pages/distributor/DistributorInventory"));
const DistributorConsumerOrdersPage = lazy(() => import("@/pages/distributor/DistributorConsumerOrders"));
const FarmerMarketplace = lazy(() => import("@/pages/marketplace/FarmerMarketplace"));
const MyOrders = lazy(() => import("@/pages/distributor/MyOrders"));
const Analytics = lazy(() => import("@/pages/distributor/Analytics"));

interface DistributorStats {
  totalItems: number;
  totalQuantity: number;
  totalValue: number;
  lowStock: number;
  outOfStock: number;
  pendingOrders: number;
  processingOrders: number;
  totalOrders: number;
  inventory: Array<{
    id: number;
    productId: number;
    product: string;
    quantity: number;
    status: string;
    price: number;
  }>;
}

interface Order {
  id: string;
  client: string;
  items: string;
  status: string;
}

export default function DistributorDashboard() {
  const [, params] = useRoute("/dashboard/distributor/:subpage");
  const subpage = params?.subpage;
  const { user, apiClient } = useAuth();

  const [stats, setStats] = useState<DistributorStats | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddStock, setShowAddStock] = useState(false);
  const [products, setProducts] = useState<Array<{ id: number; name: string; price: number }>>([]);
  const [newStock, setNewStock] = useState({ productId: '', quantity: 0 });

  useEffect(() => {
    const fetchData = async () => {
      try {
        // Fetch stats - this includes inventory info
        const statsRes = await apiClient.get('/api/distributor/stats');
        const statsData = await statsRes.json();
        setStats(statsData);

        // Fetch products for the add stock dropdown
        try {
          const productsRes = await apiClient.get('/api/products');
          const productsData = await productsRes.json();
          setProducts(productsData.map((p: any) => ({ id: p.id, name: p.name, price: p.currentPrice || 0 })));
        } catch (err) {
          console.error('Error fetching products:', err);
          setProducts([]);
        }

        // Fetch consumer orders
        try {
          const ordersRes = await apiClient.get('/api/distributor/consumer-orders');
          const ordersData = await ordersRes.json();
          setOrders(ordersData.map((o: any) => ({
            id: `ORD-${o.id.toString().padStart(3, '0')}`,
            client: o.consumerName || o.customerName || o.customer?.name || 'Unknown Customer',
            items: `${o.quantity || 0} ${o.productUnit || 'kg'} ${o.productName || o.product?.name || 'items'}`,
            status: o.status || 'pending'
          })));
        } catch (err) {
          console.error('Error fetching orders:', err);
          setOrders([]);
        }
      } catch (error) {
        console.error('Error fetching distributor data:', error);
        // Set empty defaults if stats fail
        setStats({
          totalItems: 0,
          totalQuantity: 0,
          totalValue: 0,
          lowStock: 0,
          outOfStock: 0,
          pendingOrders: 0,
          processingOrders: 0,
          totalOrders: 0,
          inventory: []
        });
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [apiClient]);

  useEffect(() => {
    activityTracker.setAuthenticated(true);
    activityTracker.pageView(`distributor-dashboard${subpage ? `-${subpage}` : ''}`);
  }, [subpage]);

  const handleAddStock = async () => {
    if (!newStock.productId || newStock.quantity <= 0) return;

    try {
      const res = await apiClient.post('/api/distributor/inventory', {
        productId: parseInt(newStock.productId),
        quantity: newStock.quantity
      });

      // Refresh stats
      const statsRes = await apiClient.get('/api/distributor/stats');
      setStats(await statsRes.json());
      setNewStock({ productId: '', quantity: 0 });
      setShowAddStock(false);
    } catch (error) {
      console.error('Error adding stock:', error);
    }
  };

  if (subpage === "add-products") {
    return (
      <DashboardLayout role="distributor">
        <Suspense fallback={<div className="flex items-center justify-center py-12"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>}>
          <AddProducts />
        </Suspense>
      </DashboardLayout>
    );
  }

  if (subpage === "orders") {
    return (
      <DashboardLayout role="distributor">
        <Suspense fallback={<div className="flex items-center justify-center py-12"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>}>
          <DistributorConsumerOrdersPage />
        </Suspense>
      </DashboardLayout>
    );
  }

  if (subpage === "inventory") {
    return (
      <DashboardLayout role="distributor">
        <Suspense fallback={<div className="flex items-center justify-center py-12"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>}>
          <DistributorInventoryPage />
        </Suspense>
      </DashboardLayout>
    );
  }

  if (subpage === "farmers-marketplace") {
    return (
      <DashboardLayout role="distributor">
        <Suspense fallback={<div className="flex items-center justify-center py-12"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>}>
          <FarmerMarketplace />
        </Suspense>
      </DashboardLayout>
    );
  }

  if (subpage === "my-orders") {
    return (
      <DashboardLayout role="distributor">
        <Suspense fallback={<div className="flex items-center justify-center py-12"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>}>
          <MyOrders />
        </Suspense>
      </DashboardLayout>
    );
  }

  if (subpage === "analytics") {
    return (
      <DashboardLayout role="distributor">
        <Suspense fallback={<div className="flex items-center justify-center py-12"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>}>
          <Analytics />
        </Suspense>
      </DashboardLayout>
    );
  }

  // Render AI Insights page
  if (subpage === "ai-insights") {
    return (
      <DashboardLayout role="distributor">
        <DistributorAIInsights />
      </DashboardLayout>
    );
  }

  // Render Profile page
  if (subpage === "profile") {
    return (
      <DashboardLayout role="distributor">
        <UserProfile />
      </DashboardLayout>
    );
  }

  if (loading) {
    return (
      <DashboardLayout role="distributor">
        <div className="flex items-center justify-center min-h-[400px]">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <span className="ml-2">Loading your inventory data...</span>
        </div>
      </DashboardLayout>
    );
  }

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good Morning';
    if (hour < 17) return 'Good Afternoon';
    return 'Good Evening';
  };

  return (
    <DashboardLayout role="distributor">
      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight mb-2">
          {getGreeting()}, {user?.name || 'Distributor'} 🚚
        </h1>
        <p className="text-muted-foreground">Manage inventory, orders, and supply chain.</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4 mb-8">
        <StatCard 
          title="Active Shipments" 
          value={stats?.processingOrders?.toString() || "0"} 
          description={stats?.pendingOrders ? `${stats.pendingOrders} pending` : "No pending orders"}
          icon={Truck}
          color="primary"
        />
        <StatCard 
          title="Total Stock Value" 
          value={stats?.totalValue ? (stats.totalValue >= 100000 ? `₹${(stats.totalValue / 100000).toFixed(1)}L` : `₹${stats.totalValue.toLocaleString()}`) : "₹0"}
          trend={`${stats?.totalItems || 0} products`}
          trendUp={true}
          icon={Package}
        />
        <StatCard 
          title="Low Stock Alerts" 
          value={`${(stats?.lowStock || 0) + (stats?.outOfStock || 0)}`} 
          description={stats?.outOfStock ? `${stats.outOfStock} out of stock` : "All stocked"}
          icon={AlertTriangle}
          color="secondary"
        />
        <StatCard 
          title="Total Orders" 
          value={stats?.totalOrders?.toString() || "0"} 
          description="All time"
          icon={TrendingUp}
        />
      </div>

      <div className="grid md:grid-cols-3 gap-8">
        <Card className="md:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Inventory Status</CardTitle>
            <Dialog open={showAddStock} onOpenChange={setShowAddStock}>
              <DialogTrigger asChild>
                <Button size="sm">
                  <Plus className="h-4 w-4 mr-2" />
                  Add Stock
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Add New Stock</DialogTitle>
                </DialogHeader>
                <div className="space-y-4 py-4">
                  <div>
                    <Label>Product</Label>
                    <Select value={newStock.productId} onValueChange={(v) => setNewStock({...newStock, productId: v})}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select a product" />
                      </SelectTrigger>
                      <SelectContent>
                        {products.map(p => (
                          <SelectItem key={p.id} value={p.id.toString()}>{p.name} - ₹{p.price}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label>Quantity</Label>
                    <Input 
                      type="number" 
                      value={newStock.quantity}
                      onChange={e => setNewStock({...newStock, quantity: parseInt(e.target.value) || 0})}
                      placeholder="Enter quantity"
                    />
                  </div>
                  <Button onClick={handleAddStock} className="w-full">Add to Inventory</Button>
                </div>
              </DialogContent>
            </Dialog>
          </CardHeader>
          <CardContent>
            <div className="rounded-md border">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b bg-muted/50">
                    <th className="p-4 text-left font-medium">Product ID</th>
                    <th className="p-4 text-left font-medium">Product Name</th>
                    <th className="p-4 text-left font-medium">Stock Level</th>
                    <th className="p-4 text-left font-medium">Status</th>
                    <th className="p-4 text-right font-medium">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {stats?.inventory && stats.inventory.length > 0 ? (
                    stats.inventory.map((item) => (
                      <tr key={item.id} className="border-b last:border-0 hover:bg-muted/10">
                        <td className="p-4 font-mono text-muted-foreground">#{item.id.toString().padStart(4, '0')}</td>
                        <td className="p-4 font-medium">{item.product}</td>
                        <td className="p-4">{item.quantity} {item.quantity === 1 ? 'unit' : 'units'}</td>
                        <td className="p-4">
                          <Badge 
                            variant={item.quantity > 5 ? "default" : item.quantity > 0 ? "secondary" : "destructive"}
                            className="font-normal"
                          >
                            {item.quantity > 5 ? "Available" : item.quantity > 0 ? "Low Stock" : "Out of Stock"}
                          </Badge>
                        </td>
                        <td className="p-4 text-right">
                          <Button variant="ghost" size="sm" className="h-8">Update</Button>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={5} className="p-8 text-center text-muted-foreground">
                        <Package className="h-12 w-12 mx-auto mb-2 opacity-30" />
                        <p>No inventory yet</p>
                        <Button variant="link" className="mt-2" onClick={() => setShowAddStock(true)}>
                          Add your first stock
                        </Button>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Recent Orders</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-6">
              {orders.length > 0 ? (
                orders.slice(0, 5).map((order, i) => (
                  <div key={i} className="flex justify-between items-start pb-4 border-b last:border-0 last:pb-0">
                    <div>
                      <div className="font-bold text-sm">{order.id}</div>
                      <div className="text-sm font-medium">{order.client}</div>
                      <div className="text-xs text-muted-foreground">{order.items}</div>
                    </div>
                    <Badge 
                      variant={order.status === 'delivered' ? 'default' : order.status === 'processing' ? 'secondary' : 'outline'} 
                      className="text-xs capitalize"
                    >
                      {order.status}
                    </Badge>
                  </div>
                ))
              ) : (
                <div className="text-center py-8">
                  <Truck className="h-12 w-12 mx-auto mb-2 opacity-30" />
                  <p className="text-muted-foreground">No orders yet</p>
                  <p className="text-xs text-muted-foreground mt-1">Orders will appear here when customers place them</p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
