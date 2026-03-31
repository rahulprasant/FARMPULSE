import { useQuery } from "@tanstack/react-query";
import { marketplaceAPI, handleAPIError } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  ShoppingCart, 
  Loader2, 
  Package, 
  Calendar,
  RefreshCw,
  AlertCircle,
  CheckCircle2,
  XCircle,
  Clock
} from "lucide-react";

interface Order {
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
    pricePerKg: number;
    location?: string;
    farmerName?: string;
  };
}

const STATUS_CONFIG = {
  pending: {
    label: "Pending",
    color: "bg-yellow-100 text-yellow-800 border-yellow-300",
    icon: Clock,
    description: "Awaiting farmer approval"
  },
  accepted: {
    label: "Accepted",
    color: "bg-green-100 text-green-800 border-green-300",
    icon: CheckCircle2,
    description: "Order confirmed by farmer"
  },
  rejected: {
    label: "Rejected",
    color: "bg-red-100 text-red-800 border-red-300",
    icon: XCircle,
    description: "Order declined by farmer"
  },
  completed: {
    label: "Completed",
    color: "bg-blue-100 text-blue-800 border-blue-300",
    icon: CheckCircle2,
    description: "Order completed"
  },
  cancelled: {
    label: "Cancelled",
    color: "bg-gray-100 text-gray-800 border-gray-300",
    icon: XCircle,
    description: "Order cancelled"
  }
};

export function ConsumerOrders() {
  const { toast } = useToast();

  // Fetch orders
  const ordersQuery = useQuery({
    queryKey: ["myOrders"],
    queryFn: async () => {
      try {
        const res = await marketplaceAPI.getMyMarketplaceOrders();
        return res.data as Order[];
      } catch (error: any) {
        console.error('Error fetching orders:', error);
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
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
        <span className="ml-3 text-lg">Loading your orders...</span>
      </div>
    );
  }

  if (ordersQuery.isError) {
    return (
      <div className="flex flex-col items-center justify-center py-12 space-y-4">
        <AlertCircle className="h-12 w-12 text-destructive" />
        <h3 className="text-lg font-semibold">Failed to Load Orders</h3>
        <p className="text-muted-foreground text-center max-w-md">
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
          <h1 className="text-3xl font-bold text-gray-900">My Orders</h1>
          <p className="text-muted-foreground mt-1">
            Track your order history and status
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
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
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

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Pending</p>
                <p className="text-2xl font-bold">{pendingOrders.length}</p>
              </div>
              <div className="h-12 w-12 rounded-full bg-yellow-100 flex items-center justify-center">
                <Clock className="h-6 w-6 text-yellow-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Accepted</p>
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
                <p className="text-sm font-medium text-muted-foreground">Rejected</p>
                <p className="text-2xl font-bold">{rejectedOrders.length}</p>
              </div>
              <div className="h-12 w-12 rounded-full bg-red-100 flex items-center justify-center">
                <XCircle className="h-6 w-6 text-red-600" />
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
                Start shopping in the marketplace to place your first order!
              </p>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-6">
          {/* Pending Orders */}
          {pendingOrders.length > 0 && (
            <div>
              <h2 className="text-xl font-semibold mb-3 flex items-center gap-2 text-yellow-700">
                <Clock className="h-5 w-5" />
                Pending Orders ({pendingOrders.length})
              </h2>
              <div className="space-y-3">
                {pendingOrders.map((order) => (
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

          {/* Accepted Orders */}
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

          {/* Rejected Orders */}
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
    </div>
  );
}

// Order Card Component
interface OrderCardProps {
  order: Order;
  formatDate: (date: string) => string;
  formatCurrency: (amount: number) => string;
}

function OrderCard({ order, formatDate, formatCurrency }: OrderCardProps) {
  const statusConfig = STATUS_CONFIG[order.status as keyof typeof STATUS_CONFIG] || STATUS_CONFIG.pending;
  const StatusIcon = statusConfig.icon;
  const totalPrice = order.quantity * order.pricePerKg;

  return (
    <Card className={order.status === 'pending' ? 'border-yellow-200 bg-yellow-50/30' : ''}>
      <CardContent className="p-6">
        <div className="space-y-4">
          {/* Header */}
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <div className="flex items-center gap-3 mb-2">
                <Package className="h-5 w-5 text-primary" />
                <h3 className="text-lg font-semibold">
                  {order.listing?.productName || 'Unknown Product'}
                </h3>
              </div>
              
              {order.listing?.category && (
                <Badge variant="outline" className="text-xs mb-2">
                  {order.listing.category}
                </Badge>
              )}
              
              {order.listing?.farmerName && (
                <p className="text-sm text-muted-foreground">
                  Seller: {order.listing.farmerName}
                </p>
              )}
            </div>

            {/* Status Badge */}
            <div className="flex flex-col items-end gap-2">
              <Badge className={statusConfig.color}>
                <StatusIcon className="h-3 w-3 mr-1" />
                {statusConfig.label}
              </Badge>
              <p className="text-xs text-muted-foreground text-right">
                {statusConfig.description}
              </p>
            </div>
          </div>

          {/* Order Details */}
          <div className="flex items-center gap-6 text-sm bg-muted/50 p-4 rounded-md">
            <div>
              <p className="text-muted-foreground">Quantity</p>
              <p className="font-semibold text-base">
                {order.quantity} {order.listing?.unit || 'kg'}
              </p>
            </div>
            <div className="h-8 w-px bg-border" />
            <div>
              <p className="text-muted-foreground">Price per {order.listing?.unit || 'kg'}</p>
              <p className="font-semibold text-base">{formatCurrency(order.pricePerKg)}</p>
            </div>
            <div className="h-8 w-px bg-border" />
            <div>
              <p className="text-muted-foreground">Total Amount</p>
              <p className="font-bold text-lg text-primary">
                {formatCurrency(totalPrice)}
              </p>
            </div>
          </div>

          {/* Message */}
          {order.message && (
            <div className="bg-muted p-3 rounded-md text-sm">
              <p className="font-medium mb-1">Your Message:</p>
              <p className="text-muted-foreground italic">"{order.message}"</p>
            </div>
          )}

          {/* Footer */}
          <div className="flex items-center justify-between text-sm text-muted-foreground pt-2 border-t">
            <div className="flex items-center gap-2">
              <Calendar className="h-4 w-4" />
              <span>Ordered on {formatDate(order.createdAt)}</span>
            </div>
            <span className="text-xs">Order #{order.id}</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
