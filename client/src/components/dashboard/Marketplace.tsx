import { useMemo, useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { handleAPIError } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Loader2, Filter, MapPin, ShoppingCart, Store, Leaf, IndianRupee, Sparkles } from "lucide-react";
import { useAuth } from "@/lib/AuthContext";
import { useLocation } from "wouter";

interface MarketplaceProps {
  role: "distributor" | "consumer";
}

const CATEGORIES = ["All", "Vegetables", "Fruits", "Grains", "Pulses", "Oilseeds", "Cash Crops", "Other"];

export function Marketplace({ role }: MarketplaceProps) {
  const { toast } = useToast();
  const { apiClient } = useAuth();
  const [, setLocation] = useLocation();
  const [filters, setFilters] = useState({
    search: "",
    category: "All",
    minPrice: "",
    maxPrice: "",
    location: "",
  });
  const [selectedListing, setSelectedListing] = useState<any | null>(null);
  const [requestQuantity, setRequestQuantity] = useState<string>("1");
  const [requestNote, setRequestNote] = useState<string>("");

  const queryFilters = useMemo(() => {
    const payload: any = {};
    if (filters.search) payload.search = filters.search;
    if (filters.category && filters.category !== "All") payload.category = filters.category;
    if (filters.minPrice) payload.minPrice = Number(filters.minPrice);
    if (filters.maxPrice) payload.maxPrice = Number(filters.maxPrice);
    if (filters.location) payload.location = filters.location;
    return payload;
  }, [filters]);

  const listingsQuery = useQuery({
    queryKey: ["marketplace", queryFilters],
    queryFn: async () => {
      const params = new URLSearchParams();
      Object.entries(queryFilters).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== '') {
          params.append(key, value.toString());
        }
      });
      const url = `/api/marketplace/products${params.toString() ? `?${params.toString()}` : ''}`;
      const res = await apiClient.get(url);
      return await res.json() as any[];
    },
  });

  const listings = listingsQuery.data || [];

  const orderMutation = useMutation({
    mutationFn: (payload: { listingId: number; quantity: number; message?: string }) =>
      apiClient.post('/api/marketplace/orders', payload),
    onSuccess: () => {
      toast({
        title: role === "distributor" ? "Request sent" : "Order placed!",
        description: role === "consumer" ? "Your order is waiting for the farmer to accept. Redirecting to My Orders..." : undefined,
      });
      setSelectedListing(null);
      setRequestQuantity("1");
      setRequestNote("");
      // Navigate consumer to My Orders page so they can track the order
      if (role === "consumer") {
        setTimeout(() => setLocation("/dashboard/consumer/orders"), 1200);
      }
    },
    onError: (error) => {
      const err = handleAPIError(error);
      toast({ title: "Action failed", description: err.message, variant: "destructive" });
    },
  });

  /** Compute distributor bulk discount: 2% per 50 kg, max 10% */
  const getDistributorDiscount = (qty: number) => {
    if (role !== "distributor") return 0;
    const steps = Math.floor(qty / 50);
    return Math.min(steps * 2, 10);
  };

  const handleSubmitRequest = () => {
    if (!selectedListing) return;
    const qty = parseFloat(requestQuantity || "0");
    if (Number.isNaN(qty) || qty <= 0) {
      toast({ title: "Quantity required", description: "Enter a valid quantity", variant: "destructive" });
      return;
    }
    // Consumer: max 5 kg
    if (role === "consumer" && qty > 5) {
      toast({ title: "Maximum limit exceeded", description: "Consumers can order a maximum of 5 kg per order", variant: "destructive" });
      return;
    }
    // Distributor: min 5 kg
    if (role === "distributor" && qty < 5) {
      toast({ title: "Minimum quantity required", description: "Distributors must order at least 5 kg", variant: "destructive" });
      return;
    }
    orderMutation.mutate({
      listingId: selectedListing.id,
      quantity: qty,
      message: requestNote || undefined,
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight flex items-center gap-2">
            {role === "distributor" ? <Store className="h-7 w-7 text-primary" /> : <ShoppingCart className="h-7 w-7 text-primary" />}
            Farmer Marketplace
          </h1>
          <p className="text-muted-foreground">
            Fresh farmer listings with mandatory mandi price guardrails. Browse, filter, and {role === "distributor" ? "send purchase requests" : "place orders"} instantly.
          </p>
        </div>
        {listingsQuery.isFetching && <Loader2 className="h-6 w-6 animate-spin text-primary" />}
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base font-semibold">
            <Filter className="h-4 w-4" /> Filters
          </CardTitle>
        </CardHeader>
        <CardContent className="grid md:grid-cols-5 gap-3">
          <Input
            placeholder="Search product"
            value={filters.search}
            onChange={(e) => setFilters({ ...filters, search: e.target.value })}
            className="md:col-span-2"
          />
          <Select value={filters.category} onValueChange={(v) => setFilters({ ...filters, category: v })}>
            <SelectTrigger>
              <SelectValue placeholder="Category" />
            </SelectTrigger>
            <SelectContent>
              {CATEGORIES.map((cat) => (
                <SelectItem key={cat} value={cat}>{cat}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Input
            placeholder="Min price"
            type="number"
            value={filters.minPrice}
            onChange={(e) => setFilters({ ...filters, minPrice: e.target.value })}
          />
          <Input
            placeholder="Max price"
            type="number"
            value={filters.maxPrice}
            onChange={(e) => setFilters({ ...filters, maxPrice: e.target.value })}
          />
          <Input
            placeholder="Location"
            value={filters.location}
            onChange={(e) => setFilters({ ...filters, location: e.target.value })}
            className="md:col-span-1"
          />
        </CardContent>
      </Card>

      {listings.length === 0 && !listingsQuery.isLoading ? (
        <Card className="border-dashed">
          <CardContent className="py-10 text-center space-y-3">
            <Sparkles className="h-8 w-8 mx-auto text-muted-foreground" />
            <p className="text-sm text-muted-foreground">No listings match your filters. Try broadening the search.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid md:grid-cols-3 gap-4">
          {listings.map((listing: any) => (
            <Card key={listing.id} className="flex flex-col">
              {listing.imageUrl ? (
                <div className="h-40 w-full bg-cover bg-center" style={{ backgroundImage: `url(${listing.imageUrl})` }} />
              ) : (
                <div className="h-40 bg-muted flex items-center justify-center text-muted-foreground">
                  <Leaf className="h-6 w-6" />
                </div>
              )}
              <CardContent className="flex-1 pt-4 space-y-2">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-lg font-semibold">{listing.productName}</p>
                    <p className="text-xs text-muted-foreground">{listing.category}</p>
                  </div>
                  <Badge variant="secondary">{listing.farmerName || "Farmer"}</Badge>
                </div>
                <div className="flex items-center gap-2 text-sm">
                  <IndianRupee className="h-4 w-4 text-primary" />
                  <span className="font-semibold">₹{listing.pricePerKg}/kg</span>
                  <Badge variant="outline" className="text-[11px]">Range ₹{listing.minAllowedPrice} - ₹{listing.maxAllowedPrice}</Badge>
                </div>
                <div className="text-sm text-muted-foreground flex items-center gap-2">
                  <MapPin className="h-4 w-4" />
                  {listing.location || "Location not set"}
                </div>
                <div className="text-xs text-muted-foreground">
                  Qty: {listing.quantity} {listing.unit} {listing.harvestDate ? `• Harvest ${listing.harvestDate}` : ""}
                </div>
                <Button className="w-full mt-2" onClick={() => setSelectedListing(listing)}>
                  {role === "distributor" ? "Send purchase request" : "Order now"}
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={!!selectedListing} onOpenChange={() => setSelectedListing(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{role === "distributor" ? "Send purchase request" : "Order from farmer"}</DialogTitle>
          </DialogHeader>
          {selectedListing && (
            <div className="space-y-4">
              <div className="flex items-center justify-between text-sm">
                <div>
                  <p className="font-semibold">{selectedListing.productName}</p>
                  <p className="text-muted-foreground">₹{selectedListing.pricePerKg}/kg • {selectedListing.quantity} {selectedListing.unit} available</p>
                </div>
                <Badge variant="secondary">{selectedListing.farmerName || "Farmer"}</Badge>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label>Quantity {role === "consumer" ? "(max 5 kg)" : "(min 5 kg)"}</Label>
                  <Input
                    type="number"
                    min={role === "distributor" ? "5" : "0.1"}
                    max={role === "consumer" ? "5" : undefined}
                    value={requestQuantity}
                    onChange={(e) => setRequestQuantity(e.target.value)}
                    placeholder={role === "distributor" ? "e.g., 50" : "e.g., 2"}
                  />
                  {role === "consumer" && parseFloat(requestQuantity) > 5 && (
                    <p className="text-xs text-destructive">Maximum 5 kg per order</p>
                  )}
                  {role === "distributor" && parseFloat(requestQuantity) > 0 && parseFloat(requestQuantity) < 5 && (
                    <p className="text-xs text-destructive">Minimum order is 5 kg for distributors</p>
                  )}
                </div>
                <div className="space-y-2">
                  <Label>Note (optional)</Label>
                  <Input
                    value={requestNote}
                    onChange={(e) => setRequestNote(e.target.value)}
                    placeholder="Delivery window, quality notes..."
                  />
                </div>
              </div>
              {/* Price & discount info */}
              {(() => {
                const qty = parseFloat(requestQuantity || "0");
                const discountPct = getDistributorDiscount(qty);
                const basePrice = qty * selectedListing.pricePerKg;
                const discountAmt = basePrice * discountPct / 100;
                const finalPrice = basePrice - discountAmt;
                return (
                  <div className="space-y-1">
                    <div className="text-xs text-muted-foreground">
                      Allowed price range: ₹{selectedListing.minAllowedPrice} - ₹{selectedListing.maxAllowedPrice} per kg (mandi guarded)
                    </div>
                    {role === "distributor" && qty >= 50 && (
                      <div className="p-2 rounded bg-green-50 border border-green-200 space-y-0.5">
                        <p className="text-xs font-medium text-green-800">🎉 Bulk Discount: {discountPct}% off</p>
                        <p className="text-xs text-green-700">2% per 50 kg, max 10% — Base: ₹{basePrice.toFixed(2)},  Discount: −₹{discountAmt.toFixed(2)}</p>
                        <p className="text-sm font-bold text-green-900">Total: ₹{finalPrice.toFixed(2)}</p>
                      </div>
                    )}
                    {role === "consumer" && qty > 0 && qty <= 5 && (
                      <div className="p-2 rounded bg-primary/10">
                        <p className="text-sm font-semibold">Total: ₹{basePrice.toFixed(2)}</p>
                      </div>
                    )}
                  </div>
                );
              })()}
              <DialogFooter>
                <Button variant="outline" onClick={() => setSelectedListing(null)}>Cancel</Button>
                <Button onClick={handleSubmitRequest} disabled={orderMutation.isPending}>
                  {orderMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : role === "distributor" ? "Send request" : "Place order"}
                </Button>
              </DialogFooter>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
