import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Store, Package, DollarSign, TrendingUp, AlertCircle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/lib/AuthContext";

interface InventoryItem {
  id: number;
  productName: string;
  category: string;
  quantity: number;
  unit: string;
  costPerKg: number;
  sellingPricePerKg: number;
  status: string;
  sourceOrderId?: number;
  createdAt: string;
  updatedAt: string;
}

export default function AddProducts() {
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [prices, setPrices] = useState<Record<number, number>>({});
  const { toast } = useToast();
  const { user } = useAuth();

  useEffect(() => {
    fetchInventory();
  }, []);

  const fetchInventory = async () => {
    try {
      const response = await fetch('/api/distributor/inventory', {
        credentials: 'include'
      });
      
      if (response.ok) {
        const data = await response.json();
        setInventory(data);
        
        // Initialize prices
        const initialPrices: Record<number, number> = {};
        data.forEach((item: InventoryItem) => {
          initialPrices[item.id] = item.sellingPricePerKg || item.costPerKg * 1.2;
        });
        setPrices(initialPrices);
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to load inventory",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const handlePublish = async (itemId: number) => {
    const sellingPrice = prices[itemId];
    const item = inventory.find(i => i.id === itemId);
    
    if (!sellingPrice || !item) return;

    if (sellingPrice <= item.costPerKg) {
      toast({
        title: "Invalid Price",
        description: "Selling price must be higher than purchase price",
        variant: "destructive"
      });
      return;
    }

    try {
      const response = await fetch(`/api/distributor/inventory/${itemId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json'
        },
        credentials: 'include',
        body: JSON.stringify({
          sellingPricePerKg: sellingPrice,
          status: 'available'
        })
      });

      if (response.ok) {
        toast({
          title: "Success",
          description: "Product published to marketplace"
        });
        fetchInventory();
        setEditingId(null);
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to publish product",
        variant: "destructive"
      });
    }
  };

  const handleToggleActive = async (itemId: number, currentStatus: string) => {
    try {
      const response = await fetch(`/api/distributor/inventory/${itemId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json'
        },
        credentials: 'include',
        body: JSON.stringify({
          status: currentStatus === 'available' ? 'out_of_stock' : 'available'
        })
      });

      if (response.ok) {
        toast({
          title: "Success",
          description: currentStatus === 'available' ? "Product removed from marketplace" : "Product activated"
        });
        fetchInventory();
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to update status",
        variant: "destructive"
      });
    }
  };

  const calculateProfit = (purchasePrice: number, sellingPrice: number) => {
    return ((sellingPrice - purchasePrice) / purchasePrice * 100).toFixed(1);
  };

  if (loading) {
    return (
      <div className="container mx-auto p-6">
        <div className="text-center py-12">
          <Package className="h-12 w-12 animate-pulse mx-auto mb-4 text-primary" />
          <p>Loading inventory...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6 max-w-7xl">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-primary mb-2">Add Products</h1>
        <p className="text-muted-foreground">Publish products from your inventory to the marketplace</p>
      </div>

      {inventory.length === 0 ? (
        <Card>
          <CardContent className="pt-6 text-center">
            <Store className="h-16 w-16 mx-auto mb-4 text-muted-foreground opacity-50" />
            <h3 className="text-lg font-semibold mb-2">No Inventory Yet</h3>
            <p className="text-muted-foreground mb-4">
              Purchase products from farmers first to add them to marketplace
            </p>
            <Button variant="outline">Go to Farmers Marketplace</Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {inventory.map((item) => (
            <Card key={item.id} className={item.status === 'available' ? "border-primary" : ""}>
              <CardHeader>
                <div className="flex justify-between items-start">
                  <div>
                    <CardTitle className="text-lg">{item.productName}</CardTitle>
                    <CardDescription>{item.category}</CardDescription>
                  </div>
                  <Badge variant={item.status === 'available' ? "default" : "secondary"}>
                    {item.status === 'available' ? "Active" : "Inactive"}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <p className="text-muted-foreground">Stock</p>
                    <p className="font-semibold">{item.quantity} {item.unit}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Purchase Price</p>
                    <p className="font-semibold text-green-600">₹{item.costPerKg}/{item.unit}</p>
                  </div>
                </div>

                {editingId === item.id ? (
                  <div className="space-y-3">
                    <div>
                      <Label>Selling Price (₹/{item.unit})</Label>
                      <Input
                        type="number"
                        value={prices[item.id]}
                        onChange={(e) => setPrices({...prices, [item.id]: parseFloat(e.target.value)})}
                        min={item.costPerKg}
                        step="0.01"
                      />
                    </div>
                    
                    {prices[item.id] > item.costPerKg && (
                      <div className="p-3 bg-green-50 border border-green-200 rounded-lg">
                        <div className="flex items-center gap-2 text-green-700">
                          <TrendingUp className="h-4 w-4" />
                          <span className="text-sm font-medium">
                            Profit: {calculateProfit(item.costPerKg, prices[item.id])}%
                          </span>
                        </div>
                        <p className="text-xs text-green-600 mt-1">
                          ₹{(prices[item.id] - item.costPerKg).toFixed(2)} per {item.unit}
                        </p>
                      </div>
                    )}

                    <div className="flex gap-2">
                      <Button 
                        className="flex-1" 
                        onClick={() => handlePublish(item.id)}
                        disabled={!prices[item.id] || prices[item.id] <= item.costPerKg}
                      >
                        Publish
                      </Button>
                      <Button variant="outline" onClick={() => setEditingId(null)}>
                        Cancel
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {item.sellingPricePerKg ? (
                      <div className="p-3 bg-muted rounded-lg">
                        <div className="flex justify-between items-center">
                          <span className="text-sm text-muted-foreground">Selling Price</span>
                          <span className="font-bold text-primary">₹{item.sellingPricePerKg}/{item.unit}</span>
                        </div>
                        <div className="flex justify-between items-center mt-1">
                          <span className="text-sm text-muted-foreground">Profit Margin</span>
                          <span className="text-sm font-semibold text-green-600">
                            {calculateProfit(item.costPerKg, item.sellingPricePerKg)}%
                          </span>
                        </div>
                      </div>
                    ) : null}

                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Switch
                          checked={item.status === 'available'}
                          onCheckedChange={() => handleToggleActive(item.id, item.status)}
                        />
                        <Label className="text-sm">
                          {item.status === 'available' ? "Visible to consumers" : "Hidden"}
                        </Label>
                      </div>
                    </div>

                    {!item.sellingPricePerKg || editingId !== item.id ? (
                      <Button 
                        variant="outline" 
                        className="w-full"
                        onClick={() => setEditingId(item.id)}
                      >
                        <DollarSign className="h-4 w-4 mr-2" />
                        Set Price
                      </Button>
                    ) : null}
                  </div>
                )}

                {item.quantity < 10 && (
                  <div className="flex items-center gap-2 text-orange-600 text-sm">
                    <AlertCircle className="h-4 w-4" />
                    Low stock warning
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
