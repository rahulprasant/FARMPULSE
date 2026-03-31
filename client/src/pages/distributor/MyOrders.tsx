import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ShoppingCart, CheckCircle, XCircle, Clock, Package, TrendingUp } from "lucide-react";
import { useAuth } from "@/lib/AuthContext";
import { useToast } from "@/hooks/use-toast";

interface DistributorOrder {
  id: number;
  listingId: number;
  buyerId: string;
  buyerRole: string;
  quantity: number;
  pricePerKg: number;
  status: string;
  message?: string;
  createdAt: string;
  listing?: {
    id: number;
    productName: string;
    category: string;
    unit: string;
    quantity: number;
    pricePerKg: number;
    farmerId: string;
    farmerName?: string;
    location?: string;
    imageUrl?: string;
    status: string;
  };
}

export default function MyOrders() {
  const [orders, setOrders] = useState<DistributorOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("pending");
  const { user } = useAuth();
  const { toast } = useToast();

  useEffect(() => {
    fetchOrders();
    const interval = setInterval(() => fetchOrders(true), 15000);
    return () => clearInterval(interval);
  }, []);

  const fetchOrders = async (silent = false) => {
    try {
      const response = await fetch('/api/marketplace/orders', {
        credentials: 'include'
      });
      
      if (response.ok) {
        const data = await response.json();
        console.log('Orders fetched:', data);
        setOrders(data);
      } else {
        if (!silent) toast({
          title: "Error",
          description: "Failed to load orders",
          variant: "destructive"
        });
      }
    } catch (error) {
      console.error('Error fetching orders:', error);
      if (!silent) toast({
        title: "Error",
        description: "Failed to load orders",
        variant: "destructive"
      });
    } finally {
      if (!silent) setLoading(false);
    }
  };

  const pendingOrders = orders.filter(o => o.status === 'pending');
  const acceptedOrders = orders.filter(o => o.status === 'accepted');
  const rejectedOrders = orders.filter(o => o.status === 'rejected');

  const getTotalSpent = (orderList: DistributorOrder[]) => {
    return orderList.reduce((sum, order) => sum + (order.quantity * order.pricePerKg), 0);
  };

  if (loading) {
    return (
      <div className="container mx-auto p-6">
        <div className="text-center py-12">
          <ShoppingCart className="h-12 w-12 animate-pulse mx-auto mb-4 text-primary" />
          <p>Loading your orders...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6 max-w-7xl">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-primary mb-2">My Orders</h1>
        <p className="text-muted-foreground">Track your orders from farmers</p>
      </div>

      {/* Summary Cards */}
      <div className="grid gap-4 md:grid-cols-3 mb-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Pending Orders</CardTitle>
            <Clock className="h-4 w-4 text-orange-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{pendingOrders.length}</div>
            <p className="text-xs text-muted-foreground">
              Total: ₹{getTotalSpent(pendingOrders).toFixed(2)}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Accepted Orders</CardTitle>
            <CheckCircle className="h-4 w-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{acceptedOrders.length}</div>
            <p className="text-xs text-muted-foreground">
              Total: ₹{getTotalSpent(acceptedOrders).toFixed(2)}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Spent</CardTitle>
            <TrendingUp className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">₹{getTotalSpent(orders).toFixed(2)}</div>
            <p className="text-xs text-muted-foreground">
              {orders.length} total orders
            </p>
          </CardContent>
        </Card>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList>
          <TabsTrigger value="pending">
            Pending ({pendingOrders.length})
          </TabsTrigger>
          <TabsTrigger value="accepted">
            Accepted ({acceptedOrders.length})
          </TabsTrigger>
          <TabsTrigger value="rejected">
            Rejected ({rejectedOrders.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="pending" className="mt-6">
          {pendingOrders.length === 0 ? (
            <Card>
              <CardContent className="pt-6 text-center">
                <Clock className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                <p className="text-muted-foreground">No pending orders</p>
                <p className="text-sm text-muted-foreground mt-2">
                  Orders are waiting for farmer approval
                </p>
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {pendingOrders.map((order) => (
                <Card key={order.id} className="border-orange-200">
                  <CardHeader>
                    <div className="flex justify-between items-start">
                      <div>
                        <CardTitle className="text-lg">{order.listing?.productName || 'Product'}</CardTitle>
                        <CardDescription>{order.listing?.category || 'Category'}</CardDescription>
                      </div>
                      <Badge variant="secondary" className="bg-orange-100 text-orange-800">
                        <Clock className="h-3 w-3 mr-1" />
                        Pending
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {order.listing?.farmerName && (
                      <div className="flex items-center gap-2 text-sm">
                        <Package className="h-4 w-4 text-muted-foreground" />
                        <span>From: {order.listing.farmerName}</span>
                      </div>
                    )}
                    
                    {order.listing?.location && (
                      <div className="text-sm text-muted-foreground">
                        📍 {order.listing.location}
                      </div>
                    )}

                    <div className="grid grid-cols-2 gap-4 text-sm">
                      <div>
                        <p className="text-muted-foreground">Quantity</p>
                        <p className="font-semibold">{order.quantity} {order.listing?.unit || 'kg'}</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">Price/kg</p>
                        <p className="font-semibold">₹{order.pricePerKg.toFixed(2)}</p>
                      </div>
                    </div>

                    {order.message && (
                      <div className="bg-muted p-2 rounded text-xs">
                        <p className="text-muted-foreground">Note: {order.message}</p>
                      </div>
                    )}

                    <div className="pt-2 border-t">
                      <div className="flex justify-between items-center">
                        <span className="text-sm text-muted-foreground">Total Amount</span>
                        <span className="text-lg font-bold text-primary">₹{(order.quantity * order.pricePerKg).toFixed(2)}</span>
                      </div>
                    </div>

                    <p className="text-xs text-muted-foreground">
                      Ordered {new Date(order.createdAt).toLocaleString()}
                    </p>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="accepted" className="mt-6">
          {acceptedOrders.length === 0 ? (
            <Card>
              <CardContent className="pt-6 text-center">
                <CheckCircle className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                <p className="text-muted-foreground">No accepted orders</p>
                <p className="text-sm text-muted-foreground mt-2">
                  Accepted orders will appear in your inventory
                </p>
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {acceptedOrders.map((order) => (
                <Card key={order.id} className="border-green-200">
                  <CardHeader>
                    <div className="flex justify-between items-start">
                      <div>
                        <CardTitle className="text-lg">{order.listing?.productName || 'Product'}</CardTitle>
                        <CardDescription>{order.listing?.category || 'Category'}</CardDescription>
                      </div>
                      <Badge variant="default" className="bg-green-600">
                        <CheckCircle className="h-3 w-3 mr-1" />
                        Accepted
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {order.listing?.farmerName && (
                      <div className="flex items-center gap-2 text-sm">
                        <Package className="h-4 w-4 text-muted-foreground" />
                        <span>From: {order.listing.farmerName}</span>
                      </div>
                    )}

                    <div className="bg-green-50 p-3 rounded-md">
                      <p className="text-sm text-green-800">
                        ✓ Added to your inventory
                      </p>
                    </div>

                    {order.listing?.location && (
                      <div className="text-sm text-muted-foreground">
                        📍 {order.listing.location}
                      </div>
                    )}

                    <div className="grid grid-cols-2 gap-4 text-sm">
                      <div>
                        <p className="text-muted-foreground">Quantity</p>
                        <p className="font-semibold">{order.quantity} {order.listing?.unit || 'kg'}</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">Cost/kg</p>
                        <p className="font-semibold">₹{order.pricePerKg.toFixed(2)}</p>
                      </div>
                    </div>

                    {order.message && (
                      <div className="bg-muted p-2 rounded text-xs">
                        <p className="text-muted-foreground">Note: {order.message}</p>
                      </div>
                    )}

                    <div className="pt-2 border-t">
                      <div className="flex justify-between items-center">
                        <span className="text-sm text-muted-foreground">Total Cost</span>
                        <span className="text-lg font-bold">₹{(order.quantity * order.pricePerKg).toFixed(2)}</span>
                      </div>
                    </div>

                    <p className="text-xs text-muted-foreground">
                      Accepted {new Date(order.createdAt).toLocaleString()}
                    </p>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="rejected" className="mt-6">
          {rejectedOrders.length === 0 ? (
            <Card>
              <CardContent className="pt-6 text-center">
                <XCircle className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                <p className="text-muted-foreground">No rejected orders</p>
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {rejectedOrders.map((order) => (
                <Card key={order.id} className="border-red-200">
                  <CardHeader>
                    <div className="flex justify-between items-start">
                      <div>
                        <CardTitle className="text-lg">{order.listing?.productName || 'Product'}</CardTitle>
                        <CardDescription>{order.listing?.category || 'Category'}</CardDescription>
                      </div>
                      <Badge variant="destructive">
                        <XCircle className="h-3 w-3 mr-1" />
                        Rejected
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {order.listing?.farmerName && (
                      <div className="flex items-center gap-2 text-sm">
                        <Package className="h-4 w-4 text-muted-foreground" />
                        <span>From: {order.listing.farmerName}</span>
                      </div>
                    )}

                    <div className="bg-red-50 p-3 rounded-md">
                      <p className="text-sm text-red-800">
                        Order was rejected by the farmer
                      </p>
                    </div>

                    {order.listing?.location && (
                      <div className="text-sm text-muted-foreground">
                        📍 {order.listing.location}
                      </div>
                    )}

                    <div className="grid grid-cols-2 gap-4 text-sm">
                      <div>
                        <p className="text-muted-foreground">Quantity</p>
                        <p className="font-semibold">{order.quantity} {order.listing?.unit || 'kg'}</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">Price/kg</p>
                        <p className="font-semibold">₹{order.pricePerKg.toFixed(2)}</p>
                      </div>
                    </div>

                    {order.message && (
                      <div className="bg-muted p-2 rounded text-xs">
                        <p className="text-muted-foreground">Note: {order.message}</p>
                      </div>
                    )}

                    <p className="text-xs text-muted-foreground mt-2">
                      Rejected {new Date(order.createdAt).toLocaleString()}
                    </p>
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
