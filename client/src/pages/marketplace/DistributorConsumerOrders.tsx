import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Check, X, Package, Clock, CheckCircle, XCircle, MapPin } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface ConsumerOrder {
  id: number;
  consumer_id: string;
  distributor_id: string;
  distributor_inventory_id: number;
  quantity: number;
  unit: string;
  price_per_unit: number;
  total_price: number;
  status: string;
  delivery_address: string;
  notes: string;
  consumer_name: string;
  consumer_phone: string;
  product_name: string;
  category: string;
  available_quantity: number;
  created_at: number;
}

export default function DistributorConsumerOrders() {
  const [orders, setOrders] = useState<ConsumerOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [processingOrderId, setProcessingOrderId] = useState<number | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    fetchOrders();
  }, []);

  const fetchOrders = async () => {
    try {
      const user = JSON.parse(localStorage.getItem('user') || '{}');
      const response = await fetch('/api/marketplace/distributor/consumer-orders', {
        headers: {
          'X-User-Id': user.id
        }
      });
      
      if (response.ok) {
        const data = await response.json();
        setOrders(data.orders);
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to load orders",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const handleRespond = async (orderId: number, action: 'accept' | 'reject') => {
    setProcessingOrderId(orderId);
    
    try {
      const user = JSON.parse(localStorage.getItem('user') || '{}');
      const response = await fetch(`/api/marketplace/distributor/consumer-orders/${orderId}/respond`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-User-Id': user.id
        },
        body: JSON.stringify({ action })
      });

      if (response.ok) {
        toast({
          title: action === 'accept' ? "Order Accepted" : "Order Rejected",
          description: action === 'accept' 
            ? "Stock has been reduced from your inventory" 
            : "Order has been rejected",
        });
        fetchOrders();
      } else {
        const error = await response.json();
        toast({
          title: "Action Failed",
          description: error.error,
          variant: "destructive"
        });
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to process order",
        variant: "destructive"
      });
    } finally {
      setProcessingOrderId(null);
    }
  };

  const getStatusBadge = (status: string) => {
    const variants: Record<string, {variant: any, icon: any}> = {
      pending: { variant: "secondary", icon: Clock },
      accepted: { variant: "default", icon: CheckCircle },
      rejected: { variant: "destructive", icon: XCircle },
      completed: { variant: "outline", icon: Package }
    };
    
    const config = variants[status] || variants.pending;
    const Icon = config.icon;
    
    return (
      <Badge variant={config.variant}>
        <Icon className="mr-1 h-3 w-3" />
        {status.charAt(0).toUpperCase() + status.slice(1)}
      </Badge>
    );
  };

  const formatDate = (timestamp: number) => {
    return new Date(timestamp).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const pendingOrders = orders.filter(o => o.status === 'pending');
  const processedOrders = orders.filter(o => o.status !== 'pending');

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <Package className="h-12 w-12 animate-pulse mx-auto mb-4 text-primary" />
          <p>Loading orders...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6 max-w-7xl">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-primary mb-2">Consumer Orders</h1>
        <p className="text-muted-foreground">Manage orders from consumers</p>
      </div>

      {/* Pending Orders */}
      <div className="mb-8">
        <h2 className="text-2xl font-semibold mb-4 flex items-center gap-2">
          <Clock className="h-6 w-6" />
          Pending Orders ({pendingOrders.length})
        </h2>
        
        {pendingOrders.length === 0 ? (
          <Card>
            <CardContent className="pt-6 text-center">
              <Package className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
              <p className="text-muted-foreground">No pending orders</p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid md:grid-cols-2 gap-6">
            {pendingOrders.map(order => (
              <Card key={order.id} className="border-orange-200">
                <CardHeader>
                  <div className="flex justify-between items-start">
                    <div>
                      <CardTitle className="text-lg">{order.product_name}</CardTitle>
                      <CardDescription>
                        Order from {order.consumer_name}
                      </CardDescription>
                    </div>
                    {getStatusBadge(order.status)}
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <p className="text-muted-foreground">Quantity</p>
                      <p className="font-semibold">{order.quantity} {order.unit}</p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">Price/Unit</p>
                      <p className="font-semibold">₹{order.price_per_unit}</p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">Total Amount</p>
                      <p className="font-semibold text-primary">₹{order.total_price.toFixed(2)}</p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">Available Stock</p>
                      <p className={`font-semibold ${order.available_quantity < order.quantity ? 'text-destructive' : 'text-green-600'}`}>
                        {order.available_quantity} {order.unit}
                      </p>
                    </div>
                  </div>

                  <div className="text-sm">
                    <p className="text-muted-foreground flex items-center gap-1">
                      <MapPin className="h-3 w-3" />
                      Delivery Address
                    </p>
                    <p className="mt-1 p-2 bg-muted rounded">{order.delivery_address}</p>
                  </div>

                  <div className="text-sm">
                    <p className="text-muted-foreground">Customer Details</p>
                    <p>📞 {order.consumer_phone}</p>
                  </div>

                  {order.notes && (
                    <div className="text-sm">
                      <p className="text-muted-foreground">Order Notes</p>
                      <p className="italic p-2 bg-muted rounded">{order.notes}</p>
                    </div>
                  )}

                  <div className="text-xs text-muted-foreground">
                    Ordered on {formatDate(order.created_at)}
                  </div>

                  {order.available_quantity < order.quantity && (
                    <div className="p-3 bg-destructive/10 border border-destructive/20 rounded-lg text-sm text-destructive">
                      ⚠️ Insufficient stock available
                    </div>
                  )}

                  <div className="flex gap-2">
                    <Button
                      className="flex-1 bg-green-600 hover:bg-green-700"
                      onClick={() => handleRespond(order.id, 'accept')}
                      disabled={processingOrderId === order.id || order.available_quantity < order.quantity}
                    >
                      <Check className="mr-2 h-4 w-4" />
                      Accept & Fulfill
                    </Button>
                    <Button
                      variant="destructive"
                      className="flex-1"
                      onClick={() => handleRespond(order.id, 'reject')}
                      disabled={processingOrderId === order.id}
                    >
                      <X className="mr-2 h-4 w-4" />
                      Reject
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* Processed Orders */}
      <div>
        <h2 className="text-2xl font-semibold mb-4 flex items-center gap-2">
          <Package className="h-6 w-6" />
          Order History ({processedOrders.length})
        </h2>
        
        {processedOrders.length === 0 ? (
          <Card>
            <CardContent className="pt-6 text-center">
              <Package className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
              <p className="text-muted-foreground">No order history</p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
            {processedOrders.map(order => (
              <Card key={order.id}>
                <CardHeader>
                  <div className="flex justify-between items-start">
                    <div>
                      <CardTitle className="text-base">{order.product_name}</CardTitle>
                      <CardDescription className="text-xs">
                        {order.consumer_name}
                      </CardDescription>
                    </div>
                    {getStatusBadge(order.status)}
                  </div>
                </CardHeader>
                <CardContent className="space-y-2">
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div>
                      <p className="text-muted-foreground">Quantity</p>
                      <p className="font-semibold">{order.quantity} {order.unit}</p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">Amount</p>
                      <p className="font-semibold">₹{order.total_price.toFixed(2)}</p>
                    </div>
                  </div>
                  <div className="text-xs">
                    <p className="text-muted-foreground">Delivery</p>
                    <p className="truncate">{order.delivery_address}</p>
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {formatDate(order.created_at)}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
