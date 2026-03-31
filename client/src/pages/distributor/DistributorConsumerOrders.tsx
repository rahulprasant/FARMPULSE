import { useEffect, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { CheckCircle, XCircle, Clock, User, Phone, MapPin, Truck } from "lucide-react";

interface ConsumerOrder {
  id: number;
  inventoryId: number;
  consumerId: string;
  consumerName?: string;
  consumerPhone?: string;
  consumerLocation?: string;
  quantity: number;
  pricePerKg: number;
  status: string;
  message?: string;
  createdAt: string;
  productName?: string;
  productCategory?: string;
  productUnit?: string;
  totalPrice?: number;
  deliveryFee?: number;
  grandTotal?: number;
}

export default function DistributorConsumerOrders() {
  const [orders, setOrders] = useState<ConsumerOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [processingOrderId, setProcessingOrderId] = useState<number | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    fetchOrders();
    const interval = setInterval(() => fetchOrders(true), 15000);
    return () => clearInterval(interval);
  }, []);

  const fetchOrders = async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const response = await fetch('/api/distributor/consumer-orders', {
        credentials: 'include',
      });

      if (!response.ok) throw new Error('Failed to fetch orders');

      const data = await response.json();
      setOrders(data);
    } catch (error: any) {
      if (!silent) toast({
        variant: "destructive",
        title: "Error",
        description: error.message || "Failed to load orders",
      });
    } finally {
      if (!silent) setLoading(false);
    }
  };

  const handleAccept = async (orderId: number) => {
    setProcessingOrderId(orderId);
    try {
      const response = await fetch(`/api/distributor/consumer-orders/${orderId}/accept`, {
        method: 'POST',
        credentials: 'include',
      });

      const data = await response.json();

      if (!response.ok) throw new Error(data.message || 'Failed to accept order');

      toast({
        title: "Order Accepted",
        description: `Order accepted successfully. Remaining inventory: ${data.remainingQuantity} kg`,
      });

      fetchOrders();
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error",
        description: error.message || "Failed to accept order",
      });
    } finally {
      setProcessingOrderId(null);
    }
  };

  const handleReject = async (orderId: number) => {
    setProcessingOrderId(orderId);
    try {
      const response = await fetch(`/api/distributor/consumer-orders/${orderId}/reject`, {
        method: 'POST',
        credentials: 'include',
      });

      const data = await response.json();

      if (!response.ok) throw new Error(data.message || 'Failed to reject order');

      toast({
        title: "Order Rejected",
        description: "Order has been rejected",
        variant: "destructive",
      });

      fetchOrders();
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error",
        description: error.message || "Failed to reject order",
      });
    } finally {
      setProcessingOrderId(null);
    }
  };

  const pendingOrders = orders.filter(o => o.status === 'pending');
  const acceptedOrders = orders.filter(o => o.status === 'accepted');
  const rejectedOrders = orders.filter(o => o.status === 'rejected');

  const renderOrderCard = (order: ConsumerOrder) => (
    <Card key={order.id} className={
      order.status === 'accepted' ? 'border-green-200' :
      order.status === 'rejected' ? 'border-red-200' :
      'border-orange-200'
    }>
      <CardHeader>
        <div className="flex justify-between items-start">
          <div>
            <CardTitle className="text-lg">{order.productName || 'Product'}</CardTitle>
            <CardDescription>{order.productCategory || 'Category'}</CardDescription>
          </div>
          <Badge variant={
            order.status === 'accepted' ? 'default' :
            order.status === 'rejected' ? 'destructive' :
            'secondary'
          } className={
            order.status === 'accepted' ? 'bg-green-600' :
            order.status === 'rejected' ? '' :
            'bg-orange-100 text-orange-800'
          }>
            {order.status === 'accepted' && <CheckCircle className="h-3 w-3 mr-1" />}
            {order.status === 'rejected' && <XCircle className="h-3 w-3 mr-1" />}
            {order.status === 'pending' && <Clock className="h-3 w-3 mr-1" />}
            {order.status.charAt(0).toUpperCase() + order.status.slice(1)}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-sm">
            <User className="h-4 w-4 text-muted-foreground" />
            <span className="font-semibold">Consumer: {order.consumerName || 'Unknown'}</span>
          </div>

          {order.consumerPhone && (
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Phone className="h-4 w-4" />
              <span>{order.consumerPhone}</span>
            </div>
          )}

          {order.consumerLocation && (
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <MapPin className="h-4 w-4" />
              <span>{order.consumerLocation}</span>
            </div>
          )}
        </div>

        <div className="grid grid-cols-2 gap-4 text-sm">
          <div>
            <p className="text-muted-foreground">Quantity</p>
            <p className="font-semibold">{order.quantity} {order.productUnit || 'kg'}</p>
          </div>
          <div>
            <p className="text-muted-foreground">Price/kg</p>
            <p className="font-semibold">₹{order.pricePerKg.toFixed(2)}</p>
          </div>
        </div>

        {order.message && (
          <div className="bg-muted p-2 rounded text-xs">
            <p className="text-muted-foreground">{order.message}</p>
          </div>
        )}

        <div className="pt-2 border-t space-y-1">
          <div className="flex justify-between items-center text-sm">
            <span className="text-muted-foreground">Product Total</span>
            <span className="font-semibold">
              ₹{order.totalPrice?.toFixed(2) || (order.quantity * order.pricePerKg).toFixed(2)}
            </span>
          </div>
          {(order.deliveryFee != null && order.deliveryFee > 0) && (
            <div className="flex justify-between items-center text-sm">
              <span className="text-muted-foreground flex items-center gap-1">
                <Truck className="h-3 w-3" /> Delivery Charge
              </span>
              <span className="font-semibold text-blue-600">
                ₹{order.deliveryFee.toFixed(2)}
              </span>
            </div>
          )}
          <div className="flex justify-between items-center">
            <span className="text-sm text-muted-foreground">Grand Total</span>
            <span className="text-lg font-bold text-primary">
              ₹{order.grandTotal?.toFixed(2) || order.totalPrice?.toFixed(2) || (order.quantity * order.pricePerKg).toFixed(2)}
            </span>
          </div>
        </div>

        {order.status === 'pending' && (
          <div className="flex gap-2 pt-2">
            <Button
              onClick={() => handleAccept(order.id)}
              disabled={processingOrderId === order.id}
              className="flex-1 bg-green-600 hover:bg-green-700"
            >
              {processingOrderId === order.id ? 'Processing...' : 'Accept Order'}
            </Button>
            <Button
              onClick={() => handleReject(order.id)}
              disabled={processingOrderId === order.id}
              variant="destructive"
              className="flex-1"
            >
              {processingOrderId === order.id ? 'Processing...' : 'Reject Order'}
            </Button>
          </div>
        )}

        <p className="text-xs text-muted-foreground">
          {order.status === 'pending' ? 'Ordered' : order.status.charAt(0).toUpperCase() + order.status.slice(1)} {new Date(order.createdAt).toLocaleString()}
        </p>
      </CardContent>
    </Card>
  );

  if (loading) {
    return (
      <div className="container mx-auto p-6">
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
            <p className="mt-4 text-muted-foreground">Loading orders...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6">
      <div className="mb-6">
        <h1 className="text-3xl font-bold">Consumer Orders</h1>
        <p className="text-muted-foreground mt-2">
          Manage orders from consumers
        </p>
      </div>

      <Tabs defaultValue="pending" className="w-full">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="pending" className="relative">
            Pending
            {pendingOrders.length > 0 && (
              <Badge variant="secondary" className="ml-2 bg-orange-100 text-orange-800">
                {pendingOrders.length}
              </Badge>
            )}
          </TabsTrigger>
          <TabsTrigger value="accepted">
            Accepted
            {acceptedOrders.length > 0 && (
              <Badge variant="secondary" className="ml-2">
                {acceptedOrders.length}
              </Badge>
            )}
          </TabsTrigger>
          <TabsTrigger value="rejected">
            Rejected
            {rejectedOrders.length > 0 && (
              <Badge variant="secondary" className="ml-2">
                {rejectedOrders.length}
              </Badge>
            )}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="pending" className="mt-6">
          {pendingOrders.length === 0 ? (
            <Card>
              <CardContent className="pt-6 text-center">
                <Clock className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                <p className="text-muted-foreground">No pending orders</p>
                <p className="text-sm text-muted-foreground mt-2">
                  New consumer orders will appear here
                </p>
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {pendingOrders.map(renderOrderCard)}
            </div>
          )}
        </TabsContent>

        <TabsContent value="accepted" className="mt-6">
          {acceptedOrders.length === 0 ? (
            <Card>
              <CardContent className="pt-6 text-center">
                <CheckCircle className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                <p className="text-muted-foreground">No accepted orders</p>
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {acceptedOrders.map(renderOrderCard)}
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
              {rejectedOrders.map(renderOrderCard)}
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
