import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { marketplaceAPI, handleAPIError } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  ShoppingCart, 
  Loader2, 
  CheckCircle2, 
  XCircle, 
  User, 
  Package, 
  MapPin, 
  Phone,
  Calendar,
  AlertCircle,
  RefreshCw
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface Order {
  id: number;
  listingId: number;
  buyerId: string;
  buyerName?: string;
  buyerRole: string;
  buyerPhone?: string;
  buyerLocation?: string;
  productName?: string;
  productCategory?: string;
  productUnit?: string;
  quantity: number;
  pricePerKg: number;
  totalPrice?: number;
  status: string;
  message?: string;
  createdAt: string;
}

const STATUS_COLORS = {
  pending: "bg-yellow-100 text-yellow-800 border-yellow-300",
  accepted: "bg-green-100 text-green-800 border-green-300",
  rejected: "bg-red-100 text-red-800 border-red-300",
  completed: "bg-blue-100 text-blue-800 border-blue-300",
  cancelled: "bg-gray-100 text-gray-800 border-gray-300",
};

const ROLE_LABELS = {
  distributor: "Distributor",
  consumer: "Consumer",
  farmer: "Farmer",
};

export function FarmerOrders() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [confirmDialog, setConfirmDialog] = useState<{
    open: boolean;
    action: 'accept' | 'reject' | null;
    orderId: number | null;
    orderDetails?: Order;
  }>({
    open: false,
    action: null,
    orderId: null,
  });

  // Fetch farmer orders
  const ordersQuery = useQuery({
    queryKey: ["farmerOrders"],
    queryFn: async () => {
      try {
        const res = await marketplaceAPI.getFarmerOrders();
        return res.data as Order[];
      } catch (error: any) {
        console.error('Error fetching farmer orders:', error);
        const errorMsg = handleAPIError(error);
        toast({
          title: "Failed to Load Orders",
          description: errorMsg.message || 'An error occurred while loading orders',
          variant: "destructive",
        });
        throw error;
      }
    },
    refetchInterval: 30000, // Refresh every 30 seconds
    retry: 2,
  });

  const orders = ordersQuery.data || [];
  const pendingOrders = orders.filter(o => o.status === 'pending');
  const acceptedOrders = orders.filter(o => o.status === 'accepted');
  const rejectedOrders = orders.filter(o => o.status === 'rejected');

  // Accept order mutation
  const acceptMutation = useMutation({
    mutationFn: (orderId: number) => marketplaceAPI.acceptFarmerOrder(orderId),
    onSuccess: (res) => {
      toast({
        title: "Order Accepted",
        description: "The order has been accepted successfully. Product quantity has been updated.",
      });
      queryClient.invalidateQueries({ queryKey: ["farmerOrders"] });
      queryClient.invalidateQueries({ queryKey: ["farmerListings"] });
      setConfirmDialog({ open: false, action: null, orderId: null });
    },
    onError: (error: any) => {
      const errorMsg = handleAPIError(error);
      toast({
        title: "Failed to Accept Order",
        description: errorMsg.message || 'An error occurred',
        variant: "destructive",
      });
    },
  });

  // Reject order mutation
  const rejectMutation = useMutation({
    mutationFn: (orderId: number) => marketplaceAPI.rejectFarmerOrder(orderId),
    onSuccess: () => {
      toast({
        title: "Order Rejected",
        description: "The order has been rejected.",
      });
      queryClient.invalidateQueries({ queryKey: ["farmerOrders"] });
      setConfirmDialog({ open: false, action: null, orderId: null });
    },
    onError: (error: any) => {
      const errorMsg = handleAPIError(error);
      toast({
        title: "Failed to Reject Order",
        description: errorMsg.message || 'An error occurred',
        variant: "destructive",
      });
    },
  });

  const handleAccept = (order: Order) => {
    setConfirmDialog({
      open: true,
      action: 'accept',
      orderId: order.id,
      orderDetails: order,
    });
  };

  const handleReject = (order: Order) => {
    setConfirmDialog({
      open: true,
      action: 'reject',
      orderId: order.id,
      orderDetails: order,
    });
  };

  const confirmAction = () => {
    if (!confirmDialog.orderId) return;

    if (confirmDialog.action === 'accept') {
      acceptMutation.mutate(confirmDialog.orderId);
    } else if (confirmDialog.action === 'reject') {
      rejectMutation.mutate(confirmDialog.orderId);
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(amount);
  };

  if (ordersQuery.isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
        <span className="ml-2 text-muted-foreground">Loading orders...</span>
      </div>
    );
  }

  if (ordersQuery.isError) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px]">
        <AlertCircle className="h-12 w-12 text-destructive mb-4" />
        <h3 className="text-lg font-semibold mb-2">Failed to Load Orders</h3>
        <p className="text-muted-foreground mb-4">
          There was an error loading your orders. Please try again.
        </p>
        <Button onClick={() => ordersQuery.refetch()}>
          <RefreshCw className="h-4 w-4 mr-2" />
          Retry
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Order Management</h1>
          <p className="text-muted-foreground mt-1">
            Manage incoming orders from distributors and consumers
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => ordersQuery.refetch()}
          disabled={ordersQuery.isRefetching}
        >
          {ordersQuery.isRefetching ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <RefreshCw className="h-4 w-4" />
          )}
          <span className="ml-2">Refresh</span>
        </Button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Pending Orders</p>
                <p className="text-2xl font-bold">{pendingOrders.length}</p>
              </div>
              <div className="h-12 w-12 rounded-full bg-yellow-100 flex items-center justify-center">
                <AlertCircle className="h-6 w-6 text-yellow-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Accepted Orders</p>
                <p className="text-2xl font-bold">{acceptedOrders.length}</p>
              </div>
              <div className="h-12 w-12 rounded-full bg-green-100 flex items-center justify-center">
                <CheckCircle2 className="h-6 w-6 text-green-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Total Orders</p>
                <p className="text-2xl font-bold">{orders.length}</p>
              </div>
              <div className="h-12 w-12 rounded-full bg-blue-100 flex items-center justify-center">
                <ShoppingCart className="h-6 w-6 text-blue-600" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Orders List */}
      {orders.length === 0 ? (
        <Card>
          <CardContent className="py-12">
            <div className="text-center">
              <ShoppingCart className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-semibold mb-2">No Orders Yet</h3>
              <p className="text-muted-foreground">
                Orders from buyers will appear here. Make sure your products are listed in the marketplace.
              </p>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {/* Pending Orders Section */}
          {pendingOrders.length > 0 && (
            <div>
              <h2 className="text-xl font-semibold mb-3 flex items-center gap-2">
                <AlertCircle className="h-5 w-5 text-yellow-600" />
                Pending Orders ({pendingOrders.length})
              </h2>
              <div className="space-y-3">
                {pendingOrders.map((order) => (
                  <OrderCard
                    key={order.id}
                    order={order}
                    onAccept={handleAccept}
                    onReject={handleReject}
                    formatDate={formatDate}
                    formatCurrency={formatCurrency}
                  />
                ))}
              </div>
            </div>
          )}

          {/* Accepted Orders Section */}
          {acceptedOrders.length > 0 && (
            <div>
              <h2 className="text-xl font-semibold mb-3 flex items-center gap-2 text-green-700">
                <CheckCircle2 className="h-5 w-5" />
                Accepted Orders ({acceptedOrders.length})
              </h2>
              <div className="space-y-3">
                {acceptedOrders.map((order) => (
                  <OrderCard
                    key={order.id}
                    order={order}
                    formatDate={formatDate}
                    formatCurrency={formatCurrency}
                  />
                ))}
              </div>
            </div>
          )}

          {/* Rejected Orders Section */}
          {rejectedOrders.length > 0 && (
            <div>
              <h2 className="text-xl font-semibold mb-3 flex items-center gap-2 text-red-700">
                <XCircle className="h-5 w-5" />
                Rejected Orders ({rejectedOrders.length})
              </h2>
              <div className="space-y-3">
                {rejectedOrders.map((order) => (
                  <OrderCard
                    key={order.id}
                    order={order}
                    formatDate={formatDate}
                    formatCurrency={formatCurrency}
                  />
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Confirmation Dialog */}
      <Dialog open={confirmDialog.open} onOpenChange={(open) => setConfirmDialog({ ...confirmDialog, open })}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {confirmDialog.action === 'accept' ? 'Accept Order' : 'Reject Order'}
            </DialogTitle>
            <DialogDescription>
              {confirmDialog.action === 'accept' ? (
                <div className="space-y-2 mt-4">
                  <p>Are you sure you want to accept this order?</p>
                  {confirmDialog.orderDetails && (
                    <div className="bg-muted p-3 rounded-md text-sm space-y-1">
                      <p><strong>Product:</strong> {confirmDialog.orderDetails.productName}</p>
                      <p><strong>Quantity:</strong> {confirmDialog.orderDetails.quantity} {confirmDialog.orderDetails.productUnit}</p>
                      <p><strong>Total:</strong> {formatCurrency(confirmDialog.orderDetails.totalPrice || 0)}</p>
                    </div>
                  )}
                  <p className="text-yellow-600 font-medium">
                    ⚠️ This will reduce your product quantity by {confirmDialog.orderDetails?.quantity} {confirmDialog.orderDetails?.productUnit}.
                  </p>
                </div>
              ) : (
                <div className="mt-4">
                  <p>Are you sure you want to reject this order?</p>
                  <p className="text-muted-foreground text-sm mt-2">
                    The buyer will be notified that their order was not accepted.
                  </p>
                </div>
              )}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setConfirmDialog({ open: false, action: null, orderId: null })}
              disabled={acceptMutation.isPending || rejectMutation.isPending}
            >
              Cancel
            </Button>
            <Button
              variant={confirmDialog.action === 'accept' ? 'default' : 'destructive'}
              onClick={confirmAction}
              disabled={acceptMutation.isPending || rejectMutation.isPending}
            >
              {(acceptMutation.isPending || rejectMutation.isPending) && (
                <Loader2 className="h-4 w-4 animate-spin mr-2" />
              )}
              {confirmDialog.action === 'accept' ? 'Accept Order' : 'Reject Order'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

// Order Card Component
interface OrderCardProps {
  order: Order;
  onAccept?: (order: Order) => void;
  onReject?: (order: Order) => void;
  formatDate: (date: string) => string;
  formatCurrency: (amount: number) => string;
}

function OrderCard({ order, onAccept, onReject, formatDate, formatCurrency }: OrderCardProps) {
  const isPending = order.status === 'pending';

  return (
    <Card className={isPending ? 'border-yellow-200 bg-yellow-50/30' : ''}>
      <CardContent className="p-6">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          {/* Order Details */}
          <div className="flex-1 space-y-3">
            {/* Header Row */}
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-lg font-semibold flex items-center gap-2">
                  <Package className="h-5 w-5 text-primary" />
                  {order.productName || 'Unknown Product'}
                </h3>
                <div className="flex items-center gap-2 mt-1">
                  <Badge variant="outline" className="text-xs">
                    {order.productCategory}
                  </Badge>
                  <Badge className={STATUS_COLORS[order.status as keyof typeof STATUS_COLORS]}>
                    {order.status.charAt(0).toUpperCase() + order.status.slice(1)}
                  </Badge>
                </div>
              </div>
            </div>

            {/* Buyer Information */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
              <div className="flex items-center gap-2">
                <User className="h-4 w-4 text-muted-foreground" />
                <div>
                  <span className="font-medium">{order.buyerName || 'Unknown Buyer'}</span>
                  <span className="text-muted-foreground ml-2">
                    ({ROLE_LABELS[order.buyerRole as keyof typeof ROLE_LABELS]})
                  </span>
                </div>
              </div>

              {order.buyerPhone && (
                <div className="flex items-center gap-2">
                  <Phone className="h-4 w-4 text-muted-foreground" />
                  <span>{order.buyerPhone}</span>
                </div>
              )}

              {order.buyerLocation && (
                <div className="flex items-center gap-2">
                  <MapPin className="h-4 w-4 text-muted-foreground" />
                  <span className="text-muted-foreground">{order.buyerLocation}</span>
                </div>
              )}

              <div className="flex items-center gap-2">
                <Calendar className="h-4 w-4 text-muted-foreground" />
                <span className="text-muted-foreground">{formatDate(order.createdAt)}</span>
              </div>
            </div>

            {/* Order Message */}
            {order.message && (
              <div className="bg-muted p-3 rounded-md text-sm">
                <p className="font-medium mb-1">Buyer Message:</p>
                <p className="text-muted-foreground italic">"{order.message}"</p>
              </div>
            )}

            {/* Order Summary */}
            <div className="flex items-center gap-6 text-sm bg-muted/50 p-3 rounded-md">
              <div>
                <p className="text-muted-foreground">Quantity</p>
                <p className="font-semibold">
                  {order.quantity} {order.productUnit}
                </p>
              </div>
              <div>
                <p className="text-muted-foreground">Price per {order.productUnit}</p>
                <p className="font-semibold">{formatCurrency(order.pricePerKg)}</p>
              </div>
              <div>
                <p className="text-muted-foreground">Total Amount</p>
                <p className="font-bold text-lg text-primary">
                  {formatCurrency(order.totalPrice || (order.quantity * order.pricePerKg))}
                </p>
              </div>
            </div>
          </div>

          {/* Action Buttons (only for pending orders) */}
          {isPending && onAccept && onReject && (
            <div className="flex flex-col gap-2 lg:w-40">
              <Button
                onClick={() => onAccept(order)}
                className="w-full"
                size="sm"
              >
                <CheckCircle2 className="h-4 w-4 mr-2" />
                Accept
              </Button>
              <Button
                onClick={() => onReject(order)}
                variant="outline"
                className="w-full border-red-200 text-red-600 hover:bg-red-50"
                size="sm"
              >
                <XCircle className="h-4 w-4 mr-2" />
                Reject
              </Button>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
