import { useEffect, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import {
  CheckCircle, XCircle, Clock, User, Phone, MapPin, Truck,
  IndianRupee, Leaf, Package, RefreshCw, CreditCard, ShoppingBag,
  ArrowRight, CircleDot, PackageCheck
} from "lucide-react";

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
  paymentStatus?: string;
  paymentMethod?: string;
  // Delivery fields
  deliveryTaskId?: number | null;
  deliveryStatus?: string | null;
  deliveryPartnerName?: string | null;
  deliveryPartnerPhone?: string | null;
  deliveryAcceptedAt?: string | null;
  deliveryPickedUpAt?: string | null;
  deliveryDeliveredAt?: string | null;
}

// ── Status step definitions ──────────────────────────────────────────
const ORDER_STEPS = [
  { key: "accepted",   label: "Accepted",  icon: CheckCircle,  color: "text-green-600",   bg: "bg-green-100" },
  { key: "confirmed",  label: "Confirmed", icon: CreditCard,   color: "text-blue-600",    bg: "bg-blue-100" },
  { key: "in_transit",  label: "In Transit", icon: Truck,       color: "text-orange-600",  bg: "bg-orange-100" },
  { key: "delivered",  label: "Delivered",  icon: PackageCheck, color: "text-emerald-700", bg: "bg-emerald-100" },
];

/** Maps composite order + delivery state to a step index (0-3). */
function resolveStepIndex(order: ConsumerOrder): number {
  if (order.status === "completed" || order.deliveryStatus === "delivered") return 3;
  if (order.deliveryStatus === "in_transit" || order.deliveryStatus === "picked_up") return 2;
  if (order.status === "confirmed") return 1;
  if (order.status === "accepted") return 0;
  return -1; // pending / rejected / unknown
}

export default function FarmerConsumerOrders() {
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
      const response = await fetch("/api/distributor/consumer-orders", { credentials: "include" });
      if (!response.ok) throw new Error("Failed to fetch orders");
      const data = await response.json();
      setOrders(data);
    } catch (error: any) {
      if (!silent) toast({ variant: "destructive", title: "Error", description: error.message || "Failed to load orders" });
    } finally {
      if (!silent) setLoading(false);
    }
  };

  // ── Actions ──────────────────────────────────────────────────────────
  const handleAccept = async (orderId: number) => {
    setProcessingOrderId(orderId);
    try {
      const response = await fetch(`/api/distributor/consumer-orders/${orderId}/accept`, { method: "POST", credentials: "include" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Failed to accept order");
      toast({ title: "Order Accepted!", description: `Remaining stock: ${data.remainingQuantity} kg` });
      fetchOrders();
    } catch (error: any) {
      toast({ variant: "destructive", title: "Error", description: error.message });
    } finally {
      setProcessingOrderId(null);
    }
  };

  const handleReject = async (orderId: number) => {
    setProcessingOrderId(orderId);
    try {
      const response = await fetch(`/api/distributor/consumer-orders/${orderId}/reject`, { method: "POST", credentials: "include" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Failed to reject order");
      toast({ title: "Order Rejected", description: "Order has been rejected", variant: "destructive" });
      fetchOrders();
    } catch (error: any) {
      toast({ variant: "destructive", title: "Error", description: error.message });
    } finally {
      setProcessingOrderId(null);
    }
  };

  // ── Derived lists ────────────────────────────────────────────────────
  const pendingOrders   = orders.filter(o => o.status === "pending");
  const acceptedOrders  = orders.filter(o => o.status === "accepted" && o.paymentStatus !== "paid");
  const confirmedOrders = orders.filter(o => o.status === "confirmed" || (o.status === "accepted" && o.paymentStatus === "paid"));
  const deliveredOrders = orders.filter(o => o.status === "completed" || o.deliveryStatus === "delivered");
  const rejectedOrders  = orders.filter(o => o.status === "rejected");

  // Recent = last 5 orders that progressed past pending (most recent first)
  const recentOrders = orders
    .filter(o => o.status !== "pending" && o.status !== "rejected")
    .slice(0, 5);

  const totalRevenue = orders
    .filter(o => o.paymentStatus === "paid")
    .reduce((sum, o) => sum + (o.grandTotal || o.totalPrice || (o.quantity * o.pricePerKg)), 0);

  // ── Status stepper component ──────────────────────────────────────
  const StatusStepper = ({ order }: { order: ConsumerOrder }) => {
    const currentStep = resolveStepIndex(order);
    if (currentStep < 0) return null;

    return (
      <div className="flex items-center gap-1 py-3 overflow-x-auto">
        {ORDER_STEPS.map((step, idx) => {
          const StepIcon = step.icon;
          const done = idx <= currentStep;
          const isCurrent = idx === currentStep;
          return (
            <div key={step.key} className="flex items-center">
              <div className="flex flex-col items-center min-w-[72px]">
                <div className={`rounded-full p-1.5 ${done ? step.bg : "bg-gray-100"} ${isCurrent ? "ring-2 ring-offset-1 ring-primary" : ""}`}>
                  <StepIcon className={`h-4 w-4 ${done ? step.color : "text-gray-400"}`} />
                </div>
                <span className={`text-[10px] mt-1 font-medium ${done ? step.color : "text-gray-400"}`}>{step.label}</span>
              </div>
              {idx < ORDER_STEPS.length - 1 && (
                <ArrowRight className={`h-3 w-3 mx-0.5 flex-shrink-0 ${idx < currentStep ? "text-green-400" : "text-gray-300"}`} />
              )}
            </div>
          );
        })}
      </div>
    );
  };

  // ── Compact recent-order row ──────────────────────────────────────
  const renderRecentRow = (order: ConsumerOrder) => {
    const stepIdx = resolveStepIndex(order);
    const step = stepIdx >= 0 ? ORDER_STEPS[stepIdx] : null;
    const StepIcon = step?.icon || Clock;
    const total = order.grandTotal || order.totalPrice || (order.quantity * order.pricePerKg);

    return (
      <div key={order.id} className="flex items-center justify-between py-3 border-b last:border-b-0 gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className={`rounded-full p-2 flex-shrink-0 ${step?.bg || "bg-gray-100"}`}>
            <StepIcon className={`h-4 w-4 ${step?.color || "text-gray-500"}`} />
          </div>
          <div className="min-w-0">
            <p className="font-semibold text-sm truncate">{order.productName || "Product"}</p>
            <p className="text-xs text-muted-foreground truncate">
              {order.consumerName || "Consumer"} &middot; {order.quantity} {order.productUnit || "kg"}
            </p>
          </div>
        </div>
        <div className="flex flex-col items-end flex-shrink-0 gap-0.5">
          <Badge variant="outline" className={`text-[10px] ${step?.color || ""}`}>
            {step?.label || order.status}
          </Badge>
          <span className="text-sm font-bold">₹{total.toFixed(0)}</span>
          <span className="text-[10px] text-muted-foreground">
            {new Date(order.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}
          </span>
        </div>
      </div>
    );
  };

  // ── Full order card ──────────────────────────────────────────────
  const renderOrderCard = (order: ConsumerOrder) => {
    const stepIdx = resolveStepIndex(order);
    const borderClass =
      order.status === "rejected" ? "border-red-200" :
      order.status === "completed" || order.deliveryStatus === "delivered" ? "border-emerald-300" :
      order.status === "confirmed" ? "border-blue-200" :
      order.status === "accepted" ? "border-green-200" :
      "border-orange-200";

    return (
      <Card key={order.id} className={borderClass}>
        <CardHeader className="pb-2">
          <div className="flex justify-between items-start">
            <div>
              <CardTitle className="text-lg">{order.productName || "Product"}</CardTitle>
              <CardDescription>
                {order.productCategory || "Category"} &middot; Order #{order.id}
              </CardDescription>
            </div>
            <div className="flex flex-col items-end gap-1">
              {/* Main status badge */}
              <Badge variant={
                order.status === "rejected" ? "destructive" :
                order.status === "completed" ? "default" : "secondary"
              } className={
                order.status === "completed" || order.deliveryStatus === "delivered" ? "bg-emerald-600" :
                order.status === "confirmed" ? "bg-blue-600 text-white" :
                order.status === "accepted" ? "bg-green-600 text-white" :
                order.status === "pending" ? "bg-orange-100 text-orange-800" : ""
              }>
                {order.status === "pending" && <Clock className="h-3 w-3 mr-1" />}
                {order.status === "accepted" && <CheckCircle className="h-3 w-3 mr-1" />}
                {order.status === "confirmed" && <CreditCard className="h-3 w-3 mr-1" />}
                {(order.status === "completed" || order.deliveryStatus === "delivered") && <PackageCheck className="h-3 w-3 mr-1" />}
                {order.status === "rejected" && <XCircle className="h-3 w-3 mr-1" />}
                {order.status === "completed" ? "Delivered" : order.status.charAt(0).toUpperCase() + order.status.slice(1)}
              </Badge>
              {/* Payment badge */}
              {order.paymentStatus === "paid" && (
                <Badge className="bg-emerald-100 text-emerald-800 border-emerald-200">
                  <IndianRupee className="h-3 w-3 mr-1" /> Paid
                </Badge>
              )}
              {/* Delivery partner status badge */}
              {order.deliveryStatus && order.deliveryStatus !== "delivered" && (
                <Badge variant="outline" className="text-[10px] border-orange-300 text-orange-700">
                  <Truck className="h-3 w-3 mr-1" />
                  {order.deliveryStatus === "available" ? "Awaiting Pickup" :
                   order.deliveryStatus === "accepted" ? "Partner Assigned" :
                   order.deliveryStatus === "picked_up" ? "Picked Up" :
                   order.deliveryStatus === "in_transit" ? "In Transit" :
                   order.deliveryStatus}
                </Badge>
              )}
            </div>
          </div>
        </CardHeader>

        <CardContent className="space-y-3">
          {/* Status progression stepper (for accepted / confirmed / delivered) */}
          {stepIdx >= 0 && <StatusStepper order={order} />}

          {/* Consumer info */}
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-sm">
              <User className="h-4 w-4 text-muted-foreground" />
              <span className="font-semibold">Buyer: {order.consumerName || "Unknown"}</span>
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

          {/* Delivery partner info */}
          {order.deliveryPartnerName && (
            <div className="bg-blue-50 rounded-lg p-2.5 space-y-1">
              <div className="flex items-center gap-2 text-sm font-medium text-blue-800">
                <Truck className="h-4 w-4" />
                Delivery Partner: {order.deliveryPartnerName}
              </div>
              {order.deliveryPartnerPhone && (
                <div className="flex items-center gap-2 text-xs text-blue-600">
                  <Phone className="h-3 w-3" />
                  {order.deliveryPartnerPhone}
                </div>
              )}
            </div>
          )}

          {/* Quantity & price */}
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <p className="text-muted-foreground">Quantity</p>
              <p className="font-semibold">{order.quantity} {order.productUnit || "kg"}</p>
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

          {/* Totals */}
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
                <span className="font-semibold text-blue-600">₹{order.deliveryFee.toFixed(2)}</span>
              </div>
            )}
            <div className="flex justify-between items-center">
              <span className="text-sm text-muted-foreground">Grand Total</span>
              <span className="text-lg font-bold text-primary">
                ₹{order.grandTotal?.toFixed(2) || order.totalPrice?.toFixed(2) || (order.quantity * order.pricePerKg).toFixed(2)}
              </span>
            </div>
          </div>

          {/* Delivered timestamp */}
          {order.deliveryDeliveredAt && (
            <div className="bg-emerald-50 rounded-lg p-2.5 flex items-center gap-2 text-sm text-emerald-700">
              <PackageCheck className="h-4 w-4" />
              Delivered on {new Date(order.deliveryDeliveredAt).toLocaleString("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })}
            </div>
          )}

          {/* Accept / Reject buttons for pending */}
          {order.status === "pending" && (
            <div className="flex gap-2 pt-2">
              <Button onClick={() => handleAccept(order.id)} disabled={processingOrderId === order.id} className="flex-1 bg-green-600 hover:bg-green-700">
                {processingOrderId === order.id ? "Processing..." : "Accept Order"}
              </Button>
              <Button onClick={() => handleReject(order.id)} disabled={processingOrderId === order.id} variant="destructive" className="flex-1">
                {processingOrderId === order.id ? "Processing..." : "Reject Order"}
              </Button>
            </div>
          )}

          <p className="text-xs text-muted-foreground">
            Ordered {new Date(order.createdAt).toLocaleString("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })}
          </p>
        </CardContent>
      </Card>
    );
  };

  // ── Loading state ────────────────────────────────────────────────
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

  // ── Main render ──────────────────────────────────────────────────
  return (
    <div className="container mx-auto p-6 max-w-6xl">
      {/* Header */}
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-2">
            <Leaf className="h-8 w-8 text-green-600" />
            Consumer Orders
          </h1>
          <p className="text-muted-foreground mt-1">
            Track and manage orders from consumers
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={() => fetchOrders()}>
          <RefreshCw className="mr-2 h-4 w-4" /> Refresh
        </Button>
      </div>

      {/* ── Stats cards ─────────────────────────────────────────── */}
      <div className="grid gap-4 grid-cols-2 md:grid-cols-5 mb-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-xs font-medium">Pending</CardTitle>
            <Clock className="h-4 w-4 text-orange-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-orange-600">{pendingOrders.length}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-xs font-medium">Accepted</CardTitle>
            <CheckCircle className="h-4 w-4 text-green-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">{acceptedOrders.length}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-xs font-medium">Confirmed</CardTitle>
            <CreditCard className="h-4 w-4 text-blue-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-600">{confirmedOrders.length}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-xs font-medium">Delivered</CardTitle>
            <PackageCheck className="h-4 w-4 text-emerald-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-emerald-600">{deliveredOrders.length}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-xs font-medium">Revenue</CardTitle>
            <IndianRupee className="h-4 w-4 text-emerald-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-emerald-600">₹{totalRevenue.toFixed(0)}</div>
          </CardContent>
        </Card>
      </div>

      {/* ── Recent Orders ───────────────────────────────────────── */}
      {recentOrders.length > 0 && (
        <Card className="mb-6">
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <ShoppingBag className="h-5 w-5 text-primary" />
              Recent Orders
            </CardTitle>
            <CardDescription>Latest orders and their current status</CardDescription>
          </CardHeader>
          <CardContent className="pt-0">
            {recentOrders.map(renderRecentRow)}
          </CardContent>
        </Card>
      )}

      {/* ── Tabs ────────────────────────────────────────────────── */}
      <Tabs defaultValue="pending" className="w-full">
        <TabsList className="grid w-full grid-cols-5">
          <TabsTrigger value="pending" className="relative text-xs sm:text-sm">
            <Clock className="h-3.5 w-3.5 mr-1 hidden sm:inline" />
            Pending
            {pendingOrders.length > 0 && (
              <Badge variant="secondary" className="ml-1.5 bg-orange-100 text-orange-800 text-[10px] px-1.5">{pendingOrders.length}</Badge>
            )}
          </TabsTrigger>
          <TabsTrigger value="accepted" className="text-xs sm:text-sm">
            <CheckCircle className="h-3.5 w-3.5 mr-1 hidden sm:inline" />
            Accepted
            {acceptedOrders.length > 0 && (
              <Badge variant="secondary" className="ml-1.5 text-[10px] px-1.5">{acceptedOrders.length}</Badge>
            )}
          </TabsTrigger>
          <TabsTrigger value="confirmed" className="text-xs sm:text-sm">
            <CreditCard className="h-3.5 w-3.5 mr-1 hidden sm:inline" />
            Confirmed
            {confirmedOrders.length > 0 && (
              <Badge variant="secondary" className="ml-1.5 text-[10px] px-1.5">{confirmedOrders.length}</Badge>
            )}
          </TabsTrigger>
          <TabsTrigger value="delivered" className="text-xs sm:text-sm">
            <PackageCheck className="h-3.5 w-3.5 mr-1 hidden sm:inline" />
            Delivered
            {deliveredOrders.length > 0 && (
              <Badge variant="secondary" className="ml-1.5 text-[10px] px-1.5">{deliveredOrders.length}</Badge>
            )}
          </TabsTrigger>
          <TabsTrigger value="rejected" className="text-xs sm:text-sm">
            <XCircle className="h-3.5 w-3.5 mr-1 hidden sm:inline" />
            Rejected
            {rejectedOrders.length > 0 && (
              <Badge variant="secondary" className="ml-1.5 text-[10px] px-1.5">{rejectedOrders.length}</Badge>
            )}
          </TabsTrigger>
        </TabsList>

        {/* Pending */}
        <TabsContent value="pending" className="mt-6">
          {pendingOrders.length === 0 ? (
            <Card><CardContent className="pt-6 text-center">
              <Clock className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
              <p className="text-muted-foreground">No pending orders</p>
              <p className="text-sm text-muted-foreground mt-1">New orders from consumers will appear here</p>
            </CardContent></Card>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">{pendingOrders.map(renderOrderCard)}</div>
          )}
        </TabsContent>

        {/* Accepted */}
        <TabsContent value="accepted" className="mt-6">
          {acceptedOrders.length === 0 ? (
            <Card><CardContent className="pt-6 text-center">
              <CheckCircle className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
              <p className="text-muted-foreground">No orders awaiting payment</p>
              <p className="text-sm text-muted-foreground mt-1">Accepted orders will move here until the consumer pays</p>
            </CardContent></Card>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">{acceptedOrders.map(renderOrderCard)}</div>
          )}
        </TabsContent>

        {/* Confirmed */}
        <TabsContent value="confirmed" className="mt-6">
          {confirmedOrders.length === 0 ? (
            <Card><CardContent className="pt-6 text-center">
              <CreditCard className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
              <p className="text-muted-foreground">No confirmed orders</p>
              <p className="text-sm text-muted-foreground mt-1">Orders move here after the consumer completes payment</p>
            </CardContent></Card>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">{confirmedOrders.map(renderOrderCard)}</div>
          )}
        </TabsContent>

        {/* Delivered */}
        <TabsContent value="delivered" className="mt-6">
          {deliveredOrders.length === 0 ? (
            <Card><CardContent className="pt-6 text-center">
              <PackageCheck className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
              <p className="text-muted-foreground">No delivered orders yet</p>
              <p className="text-sm text-muted-foreground mt-1">Completed deliveries will appear here</p>
            </CardContent></Card>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">{deliveredOrders.map(renderOrderCard)}</div>
          )}
        </TabsContent>

        {/* Rejected */}
        <TabsContent value="rejected" className="mt-6">
          {rejectedOrders.length === 0 ? (
            <Card><CardContent className="pt-6 text-center">
              <XCircle className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
              <p className="text-muted-foreground">No rejected orders</p>
            </CardContent></Card>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">{rejectedOrders.map(renderOrderCard)}</div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
