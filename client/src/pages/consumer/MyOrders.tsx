import { useEffect, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/lib/AuthContext";
import { 
  ShoppingBag, Package, Clock, CheckCircle, XCircle, CreditCard, RefreshCw,
  IndianRupee, Wallet, AlertTriangle, Store, Smartphone, Copy, ExternalLink,
  QrCode, ScanLine, Download, MapPin, Truck
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

// Razorpay Checkout types (loaded via script tag in index.html)
declare global {
  interface Window {
    Razorpay: any;
  }
}

interface Order {
  id: number | string;
  productName: string;
  category: string;
  quantity: number;
  unit: string;
  pricePerKg: number;
  totalPrice: number;
  deliveryFee: number;
  grandTotal: number;
  status: string;
  paymentStatus: string | null;
  paymentMethod?: string;
  paymentId?: string;
  distributorName: string;
  distributorPhone?: string;
  distributorLocation?: string;
  distributorUpiId?: string;
  sellerType?: string;
  sellerLabel?: string;
  createdAt: string;
  paymentTimestamp?: string;
  deliveryAddress?: string;
  pickupAddress?: string;
  isMarketplaceOrder?: boolean;
  marketplaceOrderId?: number;
}

export default function MyOrders() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [processingPayment, setProcessingPayment] = useState<number | string | null>(null);
  // UPI Payment Dialog
  const [upiDialogOpen, setUpiDialogOpen] = useState(false);
  const [upiPaymentData, setUpiPaymentData] = useState<any>(null);
  const [upiTransactionId, setUpiTransactionId] = useState("");
  const [confirmingPayment, setConfirmingPayment] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [qrCode, setQrCode] = useState<string | null>(null);
  const [qrLoading, setQrLoading] = useState(false);
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [deliveryLat, setDeliveryLat] = useState<number | null>(null);
  const [deliveryLng, setDeliveryLng] = useState<number | null>(null);
  const { toast } = useToast();
  const { user } = useAuth();

  useEffect(() => {
    fetchOrders();
    const interval = setInterval(() => fetchOrders(true), 15000);
    return () => clearInterval(interval);
  }, []);

  const fetchOrders = async (silent = false) => {
    if (!silent) setLoading(true);
    if (!silent) setError(null);
    try {
      const response = await fetch('/api/consumer/my-orders', {
        credentials: 'include',
      });

      if (!response.ok) {
        let errorMsg = 'Failed to fetch orders';
        try {
          const errorData = await response.json();
          errorMsg = errorData.message || errorMsg;
        } catch {
          // response wasn't JSON
        }
        throw new Error(errorMsg);
      }

      const data = await response.json();
      // Normalize paymentStatus — treat null/undefined as 'pending'
      const normalized = (data.orders || []).map((o: any) => ({
        ...o,
        paymentStatus: o.paymentStatus || 'pending',
        totalPrice: o.totalPrice || (o.quantity * o.pricePerKg) || 0,
        deliveryFee: o.deliveryFee != null ? o.deliveryFee : 0,
        grandTotal: o.grandTotal != null ? o.grandTotal : ((o.totalPrice || (o.quantity * o.pricePerKg) || 0) + (o.deliveryFee != null ? o.deliveryFee : 0)),
        unit: o.unit || 'kg',
      }));
      setOrders(normalized);
    } catch (error: any) {
      console.error('Error fetching orders:', error);
      if (!silent) {
        setError(error.message || 'Failed to load orders');
        toast({
          variant: "destructive",
          title: "Error",
          description: error.message || "Failed to load orders",
        });
      }
    } finally {
      if (!silent) setLoading(false);
    }
  };

  // Determine if order is eligible for payment
  const canPay = (order: Order) => {
    if (order.isMarketplaceOrder) return false; // marketplace orders are not yet accepted
    const status = order.status?.toLowerCase();
    const payStatus = (order.paymentStatus || 'pending').toLowerCase();
    return status === 'accepted' && (payStatus === 'pending' || payStatus === 'failed');
  };

  /**
   * Direct UPI Payment Flow — money goes straight to seller's UPI ID:
   * 1) Fetch profile for delivery coords, estimate delivery fee
   * 2) Backend returns seller's UPI ID + generates a upi:// deep link
   * 3) User opens their UPI app (GPay / PhonePe / Paytm) via the link
   * 4) User completes payment in their UPI app
   * 5) User confirms — backend marks order as paid
   */
  const handlePayNow = async (order: Order) => {
    setProcessingPayment(order.id);
    setSelectedOrder(order);

    // Fetch profile to get delivery address and GPS
    let lat: number | null = null;
    let lng: number | null = null;
    let addr = user?.deliveryAddress || user?.location || "";
    try {
      const profileRes = await fetch('/api/user/profile', { credentials: 'include' });
      if (profileRes.ok) {
        const profile = await profileRes.json();
        lat = profile.deliveryLat ?? profile.locationLat ?? null;
        lng = profile.deliveryLng ?? profile.locationLng ?? null;
        addr = profile.deliveryAddress || profile.location || addr;
      }
    } catch { /* use defaults */ }
    setDeliveryAddress(addr);
    setDeliveryLat(lat);
    setDeliveryLng(lng);

    // Estimate delivery fee so order amounts are up-to-date
    let updatedOrder = order;
    try {
      const feeRes = await fetch(`/api/consumer/order/${order.id}/estimate-delivery-fee`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ deliveryLat: lat, deliveryLng: lng }),
      });
      if (feeRes.ok) {
        const feeData = await feeRes.json();
        const fee = feeData.deliveryFee || 0;
        const gt = feeData.grandTotal || (order.totalPrice + fee);
        updatedOrder = { ...order, deliveryFee: fee, grandTotal: gt };
        setOrders(prev => prev.map(o => o.id === order.id ? { ...o, deliveryFee: fee, grandTotal: gt } : o));
      }
    } catch (err) {
      console.warn('Fee estimate failed, using minimum:', err);
    }

    try {
      // Get UPI payment details from backend
      const res = await fetch('/api/consumer/payment/upi-pay', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ orderId: updatedOrder.id }),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.message || 'Failed to generate UPI payment link');
      }

      const data = await res.json();
      setUpiPaymentData(data);
      setUpiTransactionId("");
      setQrCode(null);
      setUpiDialogOpen(true);

      // Fetch QR code in parallel
      fetchQrCode(updatedOrder.id as number);
    } catch (err: any) {
      console.error('UPI payment error:', err);
      toast({
        variant: "destructive",
        title: "Payment Error",
        description: err.message || "Could not start payment. Try again.",
      });
    } finally {
      setProcessingPayment(null);
    }
  };

  const fetchQrCode = async (orderId: number) => {
    setQrLoading(true);
    try {
      const res = await fetch('/api/consumer/payment/qr-code', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ orderId }),
      });
      if (res.ok) {
        const data = await res.json();
        setQrCode(data.qrCode);
        // Also update payment data amounts from QR response (ensures consistency)
        if (data.amount) {
          setUpiPaymentData((prev: any) => prev ? {
            ...prev,
            amount: data.amount,
            productTotal: data.productTotal ?? prev.productTotal,
            deliveryFee: data.deliveryFee ?? prev.deliveryFee,
          } : prev);
        }
      }
    } catch (err) {
      console.error('QR code fetch error:', err);
    } finally {
      setQrLoading(false);
    }
  };

  const handleDownloadQr = () => {
    if (!qrCode) return;
    const link = document.createElement('a');
    link.href = qrCode;
    link.download = `upi-payment-order-${selectedOrder?.id || 'unknown'}.png`;
    link.click();
  };

  const handleOpenUpiApp = () => {
    if (upiPaymentData?.upiLink) {
      window.open(upiPaymentData.upiLink, '_blank');
    }
  };

  const handleCopyUpiId = () => {
    if (upiPaymentData?.upiId) {
      navigator.clipboard.writeText(upiPaymentData.upiId);
      toast({ title: "UPI ID copied!", description: upiPaymentData.upiId });
    }
  };

  const handleCopyAmount = () => {
    if (upiPaymentData?.amount) {
      navigator.clipboard.writeText(upiPaymentData.amount.toFixed(2));
      toast({ title: "Amount copied!", description: `Rs.${upiPaymentData.amount.toFixed(2)}` });
    }
  };

  const handleConfirmPayment = async () => {
    if (!selectedOrder) return;
    setConfirmingPayment(true);
    try {
      const res = await fetch('/api/consumer/payment/upi-confirm', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          orderId: selectedOrder.id,
          upiTransactionId: upiTransactionId.trim(),
          deliveryAddress: deliveryAddress.trim(),
          deliveryLat,
          deliveryLng,
        }),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.message || 'Failed to confirm payment');
      }

      toast({
        title: "Payment Confirmed! ✅",
        description: "Your order is confirmed and a delivery partner will be assigned soon.",
      });
      setUpiDialogOpen(false);
      // Refresh orders (order auto-confirms with profile locations)
      await fetchOrders();
    } catch (err: any) {
      toast({
        variant: "destructive",
        title: "Confirmation Failed",
        description: err.message || "Could not confirm payment. Try again.",
      });
    } finally {
      setConfirmingPayment(false);
    }
  };

  const getStatusBadge = (status: string) => {
    const config: Record<string, { variant: "default" | "secondary" | "destructive" | "outline"; icon: any; label: string }> = {
      pending: { variant: "secondary", icon: Clock, label: "Waiting for Seller" },
      accepted: { variant: "default", icon: CheckCircle, label: "Accepted" },
      paid: { variant: "default", icon: Wallet, label: "Paid" },
      confirmed: { variant: "default", icon: Truck, label: "Confirmed" },
      rejected: { variant: "destructive", icon: XCircle, label: "Rejected" },
      completed: { variant: "default", icon: CheckCircle, label: "Completed" },
      cancelled: { variant: "destructive", icon: XCircle, label: "Cancelled" },
    };

    const statusConfig = config[status?.toLowerCase()] || { variant: "outline" as const, icon: Package, label: status || "Unknown" };
    const Icon = statusConfig.icon;

    return (
      <Badge variant={statusConfig.variant} className="flex items-center gap-1">
        <Icon className="h-3 w-3" />
        {statusConfig.label}
      </Badge>
    );
  };

  const getPaymentBadge = (paymentStatus: string | null) => {
    const ps = (paymentStatus || 'pending').toLowerCase();
    const config: Record<string, { variant: "default" | "secondary" | "destructive" | "outline"; label: string }> = {
      pending: { variant: "outline", label: "Payment Pending" },
      awaiting_acceptance: { variant: "secondary", label: "Awaiting Acceptance" },
      paid: { variant: "default", label: "Paid" },
      failed: { variant: "destructive", label: "Payment Failed" },
      cancelled: { variant: "destructive", label: "Cancelled" },
    };

    const c = config[ps] || { variant: "outline" as const, label: ps };

    return (
      <Badge variant={c.variant}>
        {c.label}
      </Badge>
    );
  };

  // === LOADING STATE ===
  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <RefreshCw className="h-8 w-8 animate-spin mx-auto mb-4 text-primary" />
          <p className="text-muted-foreground">Loading your orders...</p>
        </div>
      </div>
    );
  }

  // === ERROR STATE ===
  if (error) {
    return (
      <div className="container mx-auto p-6">
        <div className="mb-6">
          <h1 className="text-3xl font-bold flex items-center gap-2">
            <CreditCard className="h-8 w-8" />
            My Orders & Payments
          </h1>
        </div>
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <AlertTriangle className="h-16 w-16 text-destructive mb-4" />
            <h3 className="text-xl font-semibold mb-2">Failed to Load Orders</h3>
            <p className="text-muted-foreground mb-4">{error}</p>
            <Button onClick={() => fetchOrders()}>
              <RefreshCw className="mr-2 h-4 w-4" />
              Try Again
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Count orders by payment eligibility
  const payableOrders = orders.filter(canPay);
  const pendingMarketplaceOrders = orders.filter(o => o.isMarketplaceOrder && o.status === 'pending');
  const paidOrders = orders.filter(o => (o.paymentStatus || '').toLowerCase() === 'paid');

  return (
    <div className="container mx-auto p-6">
      {/* Header */}
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-2">
            <CreditCard className="h-8 w-8" />
            My Orders & Payments
          </h1>
          <p className="text-muted-foreground mt-2">
            View your orders and complete payments
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={() => fetchOrders()}>
          <RefreshCw className="mr-2 h-4 w-4" />
          Refresh
        </Button>
      </div>

      {/* Stats Summary */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <Card>
          <CardContent className="pt-4 pb-4">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-full bg-blue-100 flex items-center justify-center">
                <ShoppingBag className="h-5 w-5 text-blue-600" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Total Orders</p>
                <p className="text-2xl font-bold">{orders.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4 pb-4">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-full bg-orange-100 flex items-center justify-center">
                <Wallet className="h-5 w-5 text-orange-600" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Awaiting Payment</p>
                <p className="text-2xl font-bold">{payableOrders.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4 pb-4">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-full bg-green-100 flex items-center justify-center">
                <CheckCircle className="h-5 w-5 text-green-600" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Paid</p>
                <p className="text-2xl font-bold">{paidOrders.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4 pb-4">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-full bg-purple-100 flex items-center justify-center">
                <IndianRupee className="h-5 w-5 text-purple-600" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Total Spent</p>
                <p className="text-2xl font-bold">
                  Rs.{paidOrders.reduce((sum, o) => sum + (o.grandTotal || o.totalPrice || 0), 0).toFixed(0)}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Pending Marketplace Orders Banner */}
      {pendingMarketplaceOrders.length > 0 && (
        <Card className="mb-6 border-blue-300 bg-blue-50">
          <CardContent className="py-4">
            <div className="flex items-center gap-3">
              <Clock className="h-6 w-6 text-blue-600" />
              <div className="flex-1">
                <p className="font-semibold text-blue-800">
                  {pendingMarketplaceOrders.length} order{pendingMarketplaceOrders.length > 1 ? 's' : ''} waiting for farmer acceptance
                </p>
                <p className="text-sm text-blue-600">
                  Once the farmer accepts, you'll be able to complete payment and a delivery partner will be assigned.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Payment Alert Banner */}
      {payableOrders.length > 0 && (
        <Card className="mb-6 border-orange-300 bg-orange-50">
          <CardContent className="py-4">
            <div className="flex items-center gap-3">
              <Wallet className="h-6 w-6 text-orange-600" />
              <div className="flex-1">
                <p className="font-semibold text-orange-800">
                  {payableOrders.length} order{payableOrders.length > 1 ? 's' : ''} awaiting payment
                </p>
                <p className="text-sm text-orange-600">
                  Complete payment to confirm your orders. Scroll down to find the "Pay Now" buttons.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Orders List */}
      {orders.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Package className="h-16 w-16 text-muted-foreground mb-4" />
            <h3 className="text-xl font-semibold mb-2">No Orders Yet</h3>
            <p className="text-muted-foreground text-center">
              You haven't placed any orders yet. Visit the "Farmer Marketplace" or "Shop Products" to start ordering!
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4">
          {orders.map((order) => {
            const isPayable = canPay(order);
            const isPaid = (order.paymentStatus || '').toLowerCase() === 'paid';
            const isFailed = (order.paymentStatus || '').toLowerCase() === 'failed';
            const isMarketplace = order.isMarketplaceOrder;
            const isRejected = order.status?.toLowerCase() === 'rejected';

            return (
              <Card 
                key={order.id} 
                className={
                  isMarketplace && !isRejected ? "border-blue-200 bg-blue-50/30" :
                  isRejected ? "border-red-200 bg-red-50/30" :
                  isPayable ? "border-orange-300 shadow-md" : 
                  isPaid ? "border-green-200" : ""
                }
              >
                {/* Marketplace order banner */}
                {isMarketplace && !isRejected && (
                  <div className="bg-blue-100 px-6 py-2 rounded-t-lg border-b border-blue-200">
                    <div className="flex items-center gap-2 text-blue-800 text-sm font-medium">
                      <Clock className="h-4 w-4" />
                      Waiting for the farmer to accept your order. You'll be able to pay once accepted.
                    </div>
                  </div>
                )}
                {isMarketplace && isRejected && (
                  <div className="bg-red-100 px-6 py-2 rounded-t-lg border-b border-red-200">
                    <div className="flex items-center gap-2 text-red-800 text-sm font-medium">
                      <XCircle className="h-4 w-4" />
                      This order was rejected by the farmer.
                    </div>
                  </div>
                )}
                <CardHeader>
                  <div className="flex justify-between items-start">
                    <div>
                      <CardTitle className="text-xl flex items-center gap-2">
                        <Store className="h-5 w-5 text-muted-foreground" />
                        {order.productName}
                      </CardTitle>
                      <CardDescription className="mt-1">
                        Order #{order.id} {order.createdAt ? (" - " + new Date(order.createdAt).toLocaleDateString('en-IN', {
                          day: 'numeric', month: 'short', year: 'numeric'
                        })) : ''}
                      </CardDescription>
                    </div>
                    <div className="flex flex-col gap-2 items-end">
                      {getStatusBadge(order.status)}
                      {getPaymentBadge(order.paymentStatus)}
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="grid md:grid-cols-2 gap-4">
                    {/* Order Details */}
                    <div className="space-y-2">
                      <div className="flex justify-between">
                        <span className="text-sm text-muted-foreground">Quantity:</span>
                        <span className="font-medium">{order.quantity} {order.unit}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-sm text-muted-foreground">Price per {order.unit}:</span>
                        <span className="font-medium">Rs.{(order.pricePerKg || 0).toFixed(2)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-sm text-muted-foreground">Product Total:</span>
                        <span className="font-medium">Rs.{(order.totalPrice || 0).toFixed(2)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-sm text-muted-foreground flex items-center gap-1">
                          <Truck className="h-3 w-3" /> Delivery Charge:
                        </span>
                        <span className="font-medium text-blue-600">
                          {order.deliveryFee > 0 ? `Rs.${order.deliveryFee.toFixed(2)}` : 'TBD'}
                        </span>
                      </div>
                      <div className="flex justify-between pt-2 border-t">
                        <span className="text-sm font-semibold">Grand Total:</span>
                        <span className="font-bold text-lg text-primary">Rs.{(order.grandTotal || order.totalPrice || 0).toFixed(2)}</span>
                      </div>
                    </div>

                    {/* Seller Info */}
                    <div className="space-y-2">
                      <div className="flex justify-between">
                        <span className="text-sm text-muted-foreground">{order.sellerLabel || 'Seller'}:</span>
                        <span className="font-medium">{order.distributorName}</span>
                      </div>
                      {order.distributorPhone && (
                        <div className="flex justify-between">
                          <span className="text-sm text-muted-foreground">Phone:</span>
                          <span className="font-medium">{order.distributorPhone}</span>
                        </div>
                      )}
                      {order.distributorLocation && (
                        <div className="flex justify-between">
                          <span className="text-sm text-muted-foreground">Location:</span>
                          <span className="font-medium">{order.distributorLocation}</span>
                        </div>
                      )}
                      {order.paymentMethod && (
                        <div className="flex justify-between">
                          <span className="text-sm text-muted-foreground">Paid via:</span>
                          <span className="font-medium">{order.paymentMethod.toUpperCase()}</span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* === PAY NOW BUTTON === */}
                  {isPayable && (
                    <div className="mt-4 pt-4 border-t bg-gradient-to-r from-orange-50 to-yellow-50 -mx-6 -mb-6 px-6 py-4 rounded-b-lg">
                      <div className="flex items-center justify-between flex-wrap gap-3">
                        <div className="flex items-center gap-2">
                          <Wallet className="h-5 w-5 text-orange-600" />
                          <span className="font-medium text-orange-800">
                            {isFailed ? "Payment failed. Please retry" : "Order accepted! Complete payment to confirm"}
                          </span>
                        </div>
                        <Button 
                          onClick={() => handlePayNow(order)}
                          size="lg"
                          disabled={processingPayment === order.id}
                          className="bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 text-white shadow-lg"
                        >
                          {processingPayment === order.id ? (
                            <>
                              <RefreshCw className="mr-2 h-5 w-5 animate-spin" />
                              Loading...
                            </>
                          ) : (
                            <>
                              <Smartphone className="mr-2 h-5 w-5" />
                              {isFailed ? "Retry UPI Payment" : "Pay via UPI"} - Rs.{(order.grandTotal || order.totalPrice || 0).toFixed(2)}
                            </>
                          )}
                        </Button>
                      </div>
                    </div>
                  )}

                  {/* Paid confirmation */}
                  {isPaid && order.status?.toLowerCase() === 'confirmed' && (
                    <div className="mt-4 pt-4 border-t bg-green-50 -mx-6 -mb-6 px-6 py-3 rounded-b-lg">
                      <div className="flex items-center gap-2 text-green-700">
                        <CheckCircle className="h-5 w-5" />
                        <span className="font-medium">Order confirmed — delivery partner will be assigned</span>
                        {order.paymentTimestamp && (
                          <span className="text-sm text-green-600 ml-auto">
                            {new Date(order.paymentTimestamp).toLocaleString('en-IN')}
                          </span>
                        )}
                      </div>
                      {order.deliveryAddress && (
                        <div className="flex items-center gap-2 text-green-600 mt-2 text-sm">
                          <MapPin className="h-4 w-4" />
                          <span>Delivery: {order.deliveryAddress}</span>
                        </div>
                      )}
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* ====== UPI PAYMENT DIALOG ====== */}
      <Dialog open={upiDialogOpen} onOpenChange={(open) => { if (!confirmingPayment) setUpiDialogOpen(open); }}>
        <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Smartphone className="h-5 w-5 text-green-600" />
              Pay via UPI
            </DialogTitle>
            <DialogDescription>
              Scan the QR code or pay directly to the seller's UPI ID
            </DialogDescription>
          </DialogHeader>

          {upiPaymentData && (
            <div className="space-y-4">
              {/* Order Summary */}
              <div className="p-4 bg-muted rounded-lg">
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span className="text-sm text-muted-foreground">Product</span>
                    <span className="font-medium">{upiPaymentData.productName}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-muted-foreground">Seller</span>
                    <span className="font-medium">{upiPaymentData.sellerName}</span>
                  </div>
                  {upiPaymentData.productTotal != null && (
                    <div className="flex justify-between">
                      <span className="text-sm text-muted-foreground">Product Total</span>
                      <span className="font-medium">Rs.{upiPaymentData.productTotal.toFixed(2)}</span>
                    </div>
                  )}
                  {upiPaymentData.deliveryFee != null && upiPaymentData.deliveryFee > 0 && (
                    <div className="flex justify-between">
                      <span className="text-sm text-muted-foreground flex items-center gap-1">
                        <Truck className="h-3 w-3" /> Delivery Charge
                      </span>
                      <span className="font-medium text-blue-600">Rs.{upiPaymentData.deliveryFee.toFixed(2)}</span>
                    </div>
                  )}
                  <div className="flex justify-between pt-2 border-t">
                    <span className="font-bold">Total Amount</span>
                    <span className="font-bold text-xl text-green-700">Rs.{(upiPaymentData.amount || 0).toFixed(2)}</span>
                  </div>
                </div>
              </div>

              {/* ===== QR CODE SECTION ===== */}
              <div className="p-4 bg-white border-2 border-dashed border-green-300 rounded-xl">
                <div className="flex items-center justify-center gap-2 mb-3">
                  <ScanLine className="h-5 w-5 text-green-600" />
                  <p className="font-semibold text-green-800">Scan & Pay Total Amount</p>
                </div>
                <div className="flex flex-col items-center">
                  {qrLoading ? (
                    <div className="w-48 h-48 flex items-center justify-center bg-gray-50 rounded-lg">
                      <RefreshCw className="h-8 w-8 animate-spin text-muted-foreground" />
                    </div>
                  ) : qrCode ? (
                    <>
                      <div className="bg-white p-2 rounded-lg shadow-md border">
                        <img 
                          src={qrCode} 
                          alt="UPI Payment QR Code" 
                          className="w-48 h-48 object-contain"
                        />
                      </div>
                      <div className="flex items-center gap-2 mt-2">
                        <Button variant="outline" size="sm" onClick={handleDownloadQr}>
                          <Download className="h-3 w-3 mr-1" /> Save QR
                        </Button>
                      </div>
                    </>
                  ) : (
                    <div className="w-48 h-48 flex flex-col items-center justify-center bg-gray-50 rounded-lg border">
                      <QrCode className="h-12 w-12 text-muted-foreground mb-2" />
                      <p className="text-xs text-muted-foreground">QR code unavailable</p>
                    </div>
                  )}
                  <p className="text-xs text-muted-foreground mt-2 text-center">Open any UPI app and scan this QR code to pay</p>
                  <p className="text-lg font-bold text-green-700 mt-1">Total Payable: Rs.{(upiPaymentData.amount || 0).toFixed(2)}</p>
                  {/* Breakdown under QR */}
                  <div className="flex items-center gap-2 mt-1 text-xs text-muted-foreground">
                    <span>Product: Rs.{(upiPaymentData.productTotal || 0).toFixed(2)}</span>
                    {upiPaymentData.deliveryFee != null && upiPaymentData.deliveryFee > 0 && (
                      <>
                        <span>+</span>
                        <span className="flex items-center gap-0.5">
                          <Truck className="h-3 w-3" /> Delivery: Rs.{upiPaymentData.deliveryFee.toFixed(2)}
                        </span>
                      </>
                    )}
                  </div>
                </div>
              </div>

              {/* Divider */}
              <div className="flex items-center gap-3">
                <div className="flex-1 border-t" />
                <span className="text-xs text-muted-foreground font-medium">OR PAY MANUALLY</span>
                <div className="flex-1 border-t" />
              </div>

              {/* UPI ID Display */}
              <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
                <p className="text-sm font-semibold text-green-800 mb-2">Send payment to this UPI ID:</p>
                <div className="flex items-center gap-2">
                  <code className="flex-1 bg-white px-4 py-3 rounded-md border text-lg font-mono font-bold text-center">
                    {upiPaymentData.upiId}
                  </code>
                  <Button variant="outline" size="icon" onClick={handleCopyUpiId} title="Copy UPI ID">
                    <Copy className="h-4 w-4" />
                  </Button>
                </div>
                <div className="flex items-center gap-2 mt-2">
                  <span className="text-sm text-green-700">Amount:</span>
                  <code className="bg-white px-3 py-1 rounded border font-mono font-bold">
                    Rs.{(upiPaymentData.amount || 0).toFixed(2)}
                  </code>
                  <Button variant="outline" size="sm" onClick={handleCopyAmount}>
                    <Copy className="h-3 w-3 mr-1" /> Copy
                  </Button>
                </div>
              </div>

              {/* Open UPI App Button */}
              <Button 
                onClick={handleOpenUpiApp}
                className="w-full bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white"
                size="lg"
              >
                <ExternalLink className="mr-2 h-5 w-5" />
                Open UPI App to Pay Rs.{(upiPaymentData.amount || 0).toFixed(2)}
              </Button>

              <p className="text-xs text-muted-foreground text-center">Works with Google Pay, PhonePe, Paytm, BHIM & all UPI apps</p>

              {/* Transaction ID Input */}
              <div className="pt-3 border-t">
                <Label htmlFor="upi-txn" className="text-sm font-semibold">UPI Transaction ID (optional but recommended)</Label>
                <Input
                  id="upi-txn"
                  placeholder="e.g. 406117XXXXXX or UTR number"
                  value={upiTransactionId}
                  onChange={(e) => setUpiTransactionId(e.target.value)}
                  className="mt-1"
                />
                <p className="text-xs text-muted-foreground mt-1">You can find this in your UPI app under transaction history</p>
              </div>
            </div>
          )}

          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              variant="outline"
              onClick={() => setUpiDialogOpen(false)}
              disabled={confirmingPayment}
            >
              Cancel
            </Button>
            <Button
              onClick={handleConfirmPayment}
              disabled={confirmingPayment}
              className="bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700"
            >
              {confirmingPayment ? (
                <>
                  <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                  Confirming...
                </>
              ) : (
                <>
                  <CheckCircle className="mr-2 h-4 w-4" />
                  I Have Paid - Confirm Payment
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
