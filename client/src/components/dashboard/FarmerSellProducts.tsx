import { useEffect, useMemo, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { marketplaceAPI, handleAPIError } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/lib/AuthContext";
import useGPS from "@/hooks/useGPS";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Loader2, ShoppingBag, Leaf, MapPin, Image as ImageIcon, CheckCircle2, RefreshCw, Pencil, Trash2 } from "lucide-react";

interface ListingForm {
  productName: string;
  category: string;
  quantity: string;
  unit: string;
  pricePerKg: string;
  pricePercentage: number;
  harvestDate: string;
  imageUrl: string;
}

interface PriceGuard {
  mandiPricePerKg: number;
  minPrice: number;
  maxPrice: number;
  source?: string;
}

const CATEGORIES = [
  "Vegetables",
  "Fruits",
  "Grains",
  "Pulses",
  "Oilseeds",
  "Cash Crops",
  "Other",
];

const UNITS = [
  { value: "kg", label: "Kilograms (kg)" },
  { value: "tonne", label: "Tonnes" },
  { value: "bag", label: "Bags" },
];

function FarmerSellProducts() {
  const { toast } = useToast();
  const { user } = useAuth();
  const queryClient = useQueryClient();

  console.log('[FarmerSellProducts] Component mounted, user:', user?.name);

  const [form, setForm] = useState<ListingForm>({
    productName: "",
    category: "Vegetables",
    quantity: "",
    unit: "kg",
    pricePerKg: "",
    pricePercentage: 0,
    harvestDate: "",
    imageUrl: "",
  });
  const [editingId, setEditingId] = useState<number | null>(null);
  const [priceGuard, setPriceGuard] = useState<PriceGuard | null>(null);
  const [priceError, setPriceError] = useState<string | null>(null);
  const [isPriceLoading, setIsPriceLoading] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [deviceLocation, setDeviceLocation] = useState<string | null>(null);

  // Use GPS hook to capture device location
  const gps = useGPS({
    enableHighAccuracy: true,
    timeout: 8000,
    maximumAge: 600000,
    targetAccuracy: 50,
    maxWaitTime: 3000,
    continuous: false,
  });

  // Convert GPS coordinates to location string
  useEffect(() => {
    if (gps.position) {
      const locationString = `${gps.position.latitude.toFixed(4)}, ${gps.position.longitude.toFixed(4)}`;
      setDeviceLocation(locationString);
    }
  }, [gps.position]);

  const listingsQuery = useQuery({
    queryKey: ["farmerListings"],
    queryFn: async () => {
      console.log('[FarmerSellProducts] Fetching listings...');
      try {
        const res = await marketplaceAPI.getFarmerListings();
        console.log('[FarmerSellProducts] Listings fetched:', res.data);
        return res.data as any[];
      } catch (error) {
        console.error('[FarmerSellProducts] Error fetching listings:', error);
        throw error;
      }
    },
    retry: false,
  });

  const listings = listingsQuery.data || [];

  console.log('[FarmerSellProducts] Query status:', {
    isLoading: listingsQuery.isLoading,
    isError: listingsQuery.isError,
    error: listingsQuery.error,
    listingsCount: listings.length
  });

  // Fetch mandi price guardrail with a small debounce to avoid spamming the API
  useEffect(() => {
    if (!form.productName || form.productName.trim().length < 2) {
      setPriceGuard(null);
      setForm(prev => ({ ...prev, pricePerKg: "" }));
      return;
    }

    const handler = setTimeout(async () => {
      setIsPriceLoading(true);
      try {
        // Extract state from farmer's location if available
        const farmerLocation = user?.location;
        let state: string | undefined;
        if (farmerLocation) {
          // If location is in "City, State" format, extract the state part
          const locationParts = farmerLocation.split(',').map(part => part.trim());
          state = locationParts.length > 1 ? locationParts[1] : locationParts[0];
        }
        
        const res = await marketplaceAPI.getMandiPrice(form.productName.trim(), state);
        const data = res.data;
        setPriceGuard({
          mandiPricePerKg: data.mandiPricePerKg,
          minPrice: data.minPrice,
          maxPrice: data.maxPrice,
          source: data.source,
        });
        // Auto-fill price based on mandi price and current percentage
        const calculatedPrice = data.mandiPricePerKg * (1 + form.pricePercentage / 100);
        setForm(prev => ({ ...prev, pricePerKg: calculatedPrice.toFixed(2) }));
      } catch (error) {
        setPriceGuard(null);
        setForm(prev => ({ ...prev, pricePerKg: "" }));
      } finally {
        setIsPriceLoading(false);
      }
    }, 400);

    return () => clearTimeout(handler);
  }, [form.productName, form.pricePercentage, user?.location]);

  // Validate price against guardrail
  useEffect(() => {
    if (!priceGuard || !form.pricePerKg) {
      setPriceError(null);
      return;
    }
    const value = parseFloat(form.pricePerKg);
    if (Number.isNaN(value)) {
      setPriceError("Enter a valid number");
      return;
    }
    if (value < priceGuard.minPrice || value > priceGuard.maxPrice) {
      setPriceError("You can only set price within ±20% of current mandi price.");
    } else {
      setPriceError(null);
    }
  }, [form.pricePerKg, priceGuard]);

  const resetForm = () => {
    setForm({
      productName: "",
      category: "Vegetables",
      quantity: "",
      unit: "kg",
      pricePerKg: "",
      pricePercentage: 0,
      harvestDate: "",
      imageUrl: "",
    });
    setEditingId(null);
    setPriceGuard(null);
    setPriceError(null);
  };

  const mutateCreate = useMutation({
    mutationFn: (payload: any) => marketplaceAPI.createFarmerListing(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["farmerListings"] });
      toast({ title: "Listing published", description: "Your product is now visible in the marketplace." });
      resetForm();
    },
    onError: (error) => {
      const err = handleAPIError(error);
      toast({ title: "Unable to publish", description: err.message, variant: "destructive" });
    },
  });

  const mutateUpdate = useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: any }) => marketplaceAPI.updateFarmerListing(id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["farmerListings"] });
      toast({ title: "Listing updated", description: "Changes saved." });
      resetForm();
    },
    onError: (error) => {
      const err = handleAPIError(error);
      toast({ title: "Update failed", description: err.message, variant: "destructive" });
    },
  });

  const mutateDelete = useMutation({
    mutationFn: (id: number) => marketplaceAPI.deleteFarmerListing(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["farmerListings"] });
      toast({ title: "Listing removed" });
      setConfirmDeleteId(null);
      if (editingId) resetForm();
    },
    onError: (error) => {
      const err = handleAPIError(error);
      toast({ title: "Delete failed", description: err.message, variant: "destructive" });
    },
  });

  const handleSubmit = () => {
    const payload: any = {
      productName: form.productName.trim(),
      category: form.category,
      quantity: parseFloat(form.quantity),
      unit: form.unit,
      pricePerKg: parseFloat(form.pricePerKg),
      harvestDate: form.harvestDate || undefined,
      imageUrl: form.imageUrl || undefined,
    };

    if (Number.isNaN(payload.quantity) || payload.quantity <= 0) {
      toast({ title: "Quantity required", description: "Enter a valid quantity", variant: "destructive" });
      return;
    }
    if (Number.isNaN(payload.pricePerKg) || payload.pricePerKg <= 0) {
      toast({ title: "Price required", description: "Enter a valid price per kg", variant: "destructive" });
      return;
    }
    if (priceError) {
      toast({ title: "Price outside allowed range", description: priceError, variant: "destructive" });
      return;
    }

    if (editingId) {
      mutateUpdate.mutate({ id: editingId, payload });
    } else {
      mutateCreate.mutate(payload);
    }
  };

  const startEdit = (listing: any) => {
    setEditingId(listing.id);
    const mandiPrice = listing.mandiPricePerKg || listing.pricePerKg;
    const currentPrice = listing.pricePerKg;
    const percentage = ((currentPrice - mandiPrice) / mandiPrice) * 100;
    setForm({
      productName: listing.productName,
      category: listing.category,
      quantity: listing.quantity?.toString() || "",
      unit: listing.unit,
      pricePerKg: listing.pricePerKg?.toString() || "",
      pricePercentage: Math.round(percentage) || 0,
      harvestDate: listing.harvestDate ? listing.harvestDate.slice(0, 10) : "",
      imageUrl: listing.imageUrl || "",
    });
    setPriceGuard({
      mandiPricePerKg: listing.mandiPricePerKg,
      minPrice: listing.minAllowedPrice,
      maxPrice: listing.maxAllowedPrice,
      source: "stored",
    });
  };

  const markSoldOut = (listingId: number) => {
    mutateUpdate.mutate({ id: listingId, payload: { status: "sold_out" } });
  };

  const priceBadge = useMemo(() => {
    if (!priceGuard) return null;
    return (
      <div className="flex flex-wrap gap-2 text-xs text-muted-foreground">
        <Badge variant="secondary">Mandi: ₹{priceGuard.mandiPricePerKg?.toFixed(2)}/kg</Badge>
        <Badge variant="secondary">Allowed: ₹{priceGuard.minPrice?.toFixed(2)} - ₹{priceGuard.maxPrice?.toFixed(2)}</Badge>
        {priceGuard.source && <Badge variant="outline">Source: {priceGuard.source}</Badge>}
      </div>
    );
  }, [priceGuard]);

  if (listingsQuery.isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
        <span className="ml-2">Loading your products...</span>
      </div>
    );
  }

  if (listingsQuery.isError) {
    return (
      <div className="text-center py-12">
        <p className="text-destructive">Failed to load products: {String(listingsQuery.error)}</p>
        <Button onClick={() => listingsQuery.refetch()} className="mt-4">
          Retry
        </Button>
      </div>
    );
  }

  return (
    <div className="p-4">
      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-1 space-y-4">
          <Card className="border-l-4 border-green-500">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <ShoppingBag className="h-5 w-5 text-green-600" />
                Farmer Product Selling
              </CardTitle>
            </CardHeader>
          <CardContent className="space-y-4">
            <div className="bg-green-50 border border-green-200 rounded-xl p-3 text-sm text-green-800 flex gap-2">
              <Leaf className="h-4 w-4 mt-0.5" />
              <div>
                Set your product price within ±20% of the mandi price. Buyers will see this listing instantly in the marketplace.
              </div>
            </div>
            <div className="space-y-2">
              <Label>Product name</Label>
              <Input
                placeholder="e.g., Tomato"
                value={form.productName}
                onChange={(e) => setForm({ ...form, productName: e.target.value })}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label>Category</Label>
                <Select value={form.category} onValueChange={(v) => setForm({ ...form, category: v })}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select category" />
                  </SelectTrigger>
                  <SelectContent>
                    {CATEGORIES.map((cat) => (
                      <SelectItem key={cat} value={cat}>{cat}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Unit</Label>
                <Select value={form.unit} onValueChange={(v) => setForm({ ...form, unit: v })}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select unit" />
                  </SelectTrigger>
                  <SelectContent>
                    {UNITS.map((u) => (
                      <SelectItem key={u.value} value={u.value}>{u.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-2">
              <Label>Quantity</Label>
              <Input
                type="number"
                min="0"
                placeholder="e.g., 500"
                value={form.quantity}
                onChange={(e) => setForm({ ...form, quantity: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label>Price per kg (Auto-calculated)</Label>
              <div className="relative">
                <Input
                  type="text"
                  value={form.pricePerKg ? `₹${form.pricePerKg}/kg` : ''}
                  placeholder="Select product first"
                  disabled
                  className="bg-gray-50 font-semibold text-lg text-green-600 cursor-not-allowed"
                />
                {isPriceLoading && (
                  <Loader2 className="absolute right-3 top-3 h-4 w-4 animate-spin text-muted-foreground" />
                )}
              </div>
              {priceGuard && (
                <p className="text-xs text-muted-foreground">
                  Based on mandi price ₹{priceGuard.mandiPricePerKg.toFixed(2)}/kg {form.pricePercentage !== 0 && `(${form.pricePercentage > 0 ? '+' : ''}${form.pricePercentage}%)`}
                </p>
              )}
            </div>
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <Label>Price Adjustment</Label>
                <span className="text-sm font-semibold text-primary">{form.pricePercentage > 0 ? '+' : ''}{form.pricePercentage}%</span>
              </div>
              <div className="space-y-2">
                <input
                  type="range"
                  min="-20"
                  max="20"
                  step="1"
                  value={form.pricePercentage}
                  onChange={(e) => setForm({ ...form, pricePercentage: Number(e.target.value) })}
                  className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-green-600"
                  disabled={!priceGuard}
                />
                <div className="flex justify-between text-xs text-muted-foreground">
                  <span>-20%</span>
                  <span>0%</span>
                  <span>+20%</span>
                </div>
              </div>
              {!priceGuard && form.productName && (
                <p className="text-xs text-muted-foreground">Enter product name to load mandi price</p>
              )}
              {priceError && <p className="text-xs text-red-600">{priceError}</p>}
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label>Harvest date</Label>
                <Input
                  type="date"
                  value={form.harvestDate}
                  onChange={(e) => setForm({ ...form, harvestDate: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label>Image URL</Label>
                <div className="flex gap-2">
                  <Input
                    placeholder="https://..."
                    value={form.imageUrl}
                    onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
                  />
                  <ImageIcon className="h-4 w-4 text-muted-foreground mt-3" />
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <MapPin className="h-4 w-4" />
              {gps.loading ? (
                <span className="flex items-center gap-1">
                  <Loader2 className="h-3 w-3 animate-spin" />
                  Getting your location...
                </span>
              ) : deviceLocation ? (
                <span>Using device location: {deviceLocation}</span>
              ) : user?.location ? (
                <span>Using profile location: {user.location}</span>
              ) : (
                <span>Location not available</span>
              )}
            </div>
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              {isPriceLoading && <Loader2 className="h-4 w-4 animate-spin" />}
              {priceBadge}
            </div>
            <div className="flex gap-2 pt-2">
              <Button className="flex-1" onClick={handleSubmit} disabled={mutateCreate.isPending || mutateUpdate.isPending}>
                {editingId ? (
                  <>
                    <Pencil className="h-4 w-4 mr-2" />
                    Update Listing
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="h-4 w-4 mr-2" />
                    Publish Listing
                  </>
                )}
              </Button>
              <Button variant="outline" onClick={resetForm} className="flex-1">
                <RefreshCw className="h-4 w-4 mr-2" />
                Reset
              </Button>
            </div>
          </CardContent>
          </Card>
        </div>

        <div className="lg:col-span-2 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-xl font-semibold">Your Listings</h3>
            <p className="text-sm text-muted-foreground">Edit, mark sold out, or remove listings.</p>
          </div>
          {listingsQuery.isLoading && <Loader2 className="h-5 w-5 animate-spin text-primary" />}
        </div>

        {listings.length === 0 && !listingsQuery.isLoading ? (
          <Card className="border-dashed">
            <CardContent className="py-10 text-center space-y-3">
              <ShoppingBag className="h-10 w-10 mx-auto text-muted-foreground" />
              <p className="text-sm text-muted-foreground">No listings yet. Publish your first product to start selling.</p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid md:grid-cols-2 gap-4">
            {listings.map((listing: any) => (
              <Card key={listing.id} className="relative overflow-hidden">
                {listing.imageUrl && (
                  <div className="h-32 w-full bg-cover bg-center" style={{ backgroundImage: `url(${listing.imageUrl})` }} />
                )}
                <CardContent className="pt-4 space-y-2">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-lg font-semibold">{listing.productName}</p>
                      <p className="text-xs text-muted-foreground">{listing.category}</p>
                    </div>
                    <Badge variant={listing.status === "available" ? "default" : "secondary"}>
                      {listing.status.replace("_", " ")}
                    </Badge>
                  </div>
                  <div className="grid grid-cols-2 gap-3 text-sm">
                    <div>
                      <p className="text-muted-foreground">Price</p>
                      <p className="font-semibold">₹{listing.pricePerKg}/kg</p>
                      <p className="text-xs text-muted-foreground">Allowed ₹{listing.minAllowedPrice} - ₹{listing.maxAllowedPrice}</p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">Quantity</p>
                      <p className="font-semibold">{listing.quantity} {listing.unit}</p>
                      {listing.harvestDate && <p className="text-xs text-muted-foreground">Harvest: {listing.harvestDate}</p>}
                    </div>
                  </div>
                  {listing.location && (
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <MapPin className="h-4 w-4" />
                      {listing.location}
                    </div>
                  )}
                  <div className="flex gap-2 pt-2">
                    <Button variant="outline" size="sm" className="flex-1" onClick={() => startEdit(listing)}>
                      <Pencil className="h-4 w-4 mr-1" /> Edit
                    </Button>
                    <Button variant="secondary" size="sm" className="flex-1" onClick={() => markSoldOut(listing.id)} disabled={listing.status === "sold_out"}>
                      <CheckCircle2 className="h-4 w-4 mr-1" /> Sold out
                    </Button>
                    <Button variant="destructive" size="sm" className="flex-1" onClick={() => setConfirmDeleteId(listing.id)}>
                      <Trash2 className="h-4 w-4 mr-1" /> Delete
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
        </div>
      </div>

      <Dialog open={confirmDeleteId !== null} onOpenChange={() => setConfirmDeleteId(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete listing?</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">This will remove the listing and any pending requests linked to it.</p>
          <DialogFooter className="pt-4">
            <Button variant="outline" onClick={() => setConfirmDeleteId(null)}>Cancel</Button>
            <Button
              variant="destructive"
              onClick={() => confirmDeleteId && mutateDelete.mutate(confirmDeleteId)}
              disabled={mutateDelete.isPending}
            >
              {mutateDelete.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : "Delete"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default FarmerSellProducts;
