import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Package, DollarSign, Edit2, Save, X } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface InventoryItem {
  id: number;
  distributor_id: string;
  product_name: string;
  category: string;
  quantity: number;
  unit: string;
  cost_price: number;
  selling_price: number;
  is_active: number;
  description: string;
  image_url: string;
}

export default function DistributorInventory() {
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editData, setEditData] = useState<Partial<InventoryItem>>({});
  const { toast } = useToast();

  useEffect(() => {
    fetchInventory();
  }, []);

  const fetchInventory = async () => {
    try {
      const user = JSON.parse(localStorage.getItem('user') || '{}');
      const response = await fetch('/api/marketplace/distributor/inventory', {
        headers: {
          'X-User-Id': user.id
        }
      });
      
      if (response.ok) {
        const data = await response.json();
        setInventory(data.inventory);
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

  const handleEdit = (item: InventoryItem) => {
    setEditingId(item.id);
    setEditData({
      selling_price: item.selling_price,
      is_active: item.is_active,
      description: item.description
    });
  };

  const handleSave = async (itemId: number) => {
    try {
      const user = JSON.parse(localStorage.getItem('user') || '{}');
      const response = await fetch(`/api/marketplace/distributor/inventory/${itemId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'X-User-Id': user.id
        },
        body: JSON.stringify({
          sellingPrice: editData.selling_price,
          isActive: editData.is_active,
          description: editData.description
        })
      });

      if (response.ok) {
        toast({
          title: "Updated Successfully",
          description: "Inventory item has been updated",
        });
        setEditingId(null);
        fetchInventory();
      } else {
        const error = await response.json();
        toast({
          title: "Update Failed",
          description: error.error,
          variant: "destructive"
        });
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to update inventory",
        variant: "destructive"
      });
    }
  };

  const handleCancel = () => {
    setEditingId(null);
    setEditData({});
  };

  const calculateProfit = (costPrice: number, sellingPrice: number) => {
    const profit = sellingPrice - costPrice;
    const profitPercent = (profit / costPrice) * 100;
    return { profit, profitPercent };
  };

  const totalValue = inventory.reduce((sum, item) => sum + (item.quantity * item.selling_price), 0);
  const totalCost = inventory.reduce((sum, item) => sum + (item.quantity * item.cost_price), 0);
  const potentialProfit = totalValue - totalCost;

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <Package className="h-12 w-12 animate-pulse mx-auto mb-4 text-primary" />
          <p>Loading inventory...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6 max-w-7xl">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-primary mb-2">Inventory Management</h1>
        <p className="text-muted-foreground">Manage your product stock and pricing</p>
      </div>

      {/* Summary Cards */}
      <div className="grid md:grid-cols-3 gap-4 mb-8">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium">Total Items</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{inventory.length}</div>
            <p className="text-xs text-muted-foreground mt-1">
              {inventory.filter(i => i.is_active).length} active
            </p>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium">Inventory Value</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-primary">₹{totalValue.toFixed(2)}</div>
            <p className="text-xs text-muted-foreground mt-1">
              Cost: ₹{totalCost.toFixed(2)}
            </p>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium">Potential Profit</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">₹{potentialProfit.toFixed(2)}</div>
            <p className="text-xs text-muted-foreground mt-1">
              {((potentialProfit / totalCost) * 100).toFixed(1)}% margin
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Inventory Items */}
      {inventory.length === 0 ? (
        <Card>
          <CardContent className="pt-6 text-center">
            <Package className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
            <p className="text-muted-foreground">No items in inventory</p>
            <p className="text-sm text-muted-foreground mt-2">
              Orders from farmers will appear here once accepted
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {inventory.map(item => {
            const isEditing = editingId === item.id;
            const { profit, profitPercent } = calculateProfit(
              item.cost_price,
              isEditing ? (editData.selling_price || item.selling_price) : item.selling_price
            );

            return (
              <Card key={item.id}>
                <CardHeader>
                  <div className="flex justify-between items-start">
                    <div>
                      <CardTitle className="text-lg">{item.product_name}</CardTitle>
                      <CardDescription>
                        <Badge variant="outline">{item.category}</Badge>
                      </CardDescription>
                    </div>
                    <Badge variant={item.is_active ? "default" : "secondary"}>
                      {item.is_active ? "Active" : "Inactive"}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="grid md:grid-cols-2 gap-6">
                    {/* Left Column - Info */}
                    <div className="space-y-4">
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <p className="text-sm text-muted-foreground">Stock</p>
                          <p className="text-lg font-semibold">{item.quantity} {item.unit}</p>
                        </div>
                        <div>
                          <p className="text-sm text-muted-foreground">Cost Price</p>
                          <p className="text-lg font-semibold">₹{item.cost_price}</p>
                        </div>
                      </div>

                      {!isEditing && (
                        <>
                          <div>
                            <p className="text-sm text-muted-foreground">Selling Price</p>
                            <p className="text-2xl font-bold text-primary">
                              ₹{item.selling_price}/{item.unit}
                            </p>
                          </div>

                          <div className="p-3 bg-green-50 dark:bg-green-950 rounded-lg">
                            <p className="text-sm text-muted-foreground">Profit per unit</p>
                            <p className="text-lg font-bold text-green-600">
                              ₹{profit.toFixed(2)} ({profitPercent.toFixed(1)}%)
                            </p>
                          </div>

                          <div className="p-3 bg-primary/10 rounded-lg">
                            <p className="text-sm text-muted-foreground">Total Value</p>
                            <p className="text-lg font-bold">
                              ₹{(item.quantity * item.selling_price).toFixed(2)}
                            </p>
                          </div>
                        </>
                      )}
                    </div>

                    {/* Right Column - Edit Controls */}
                    <div className="space-y-4">
                      {isEditing ? (
                        <>
                          <div className="space-y-2">
                            <Label htmlFor={`price-${item.id}`}>Selling Price (₹/{item.unit})</Label>
                            <Input
                              id={`price-${item.id}`}
                              type="number"
                              step="0.01"
                              min={item.cost_price}
                              value={editData.selling_price || ''}
                              onChange={(e) => setEditData({
                                ...editData,
                                selling_price: parseFloat(e.target.value) || 0
                              })}
                            />
                            <p className="text-xs text-muted-foreground">
                              Min: ₹{item.cost_price} (cost price)
                            </p>
                          </div>

                          <div className="p-3 bg-muted rounded-lg">
                            <p className="text-sm text-muted-foreground">New Profit</p>
                            <p className="text-lg font-bold text-green-600">
                              ₹{profit.toFixed(2)} ({profitPercent.toFixed(1)}%)
                            </p>
                          </div>

                          <div className="space-y-2">
                            <Label htmlFor={`desc-${item.id}`}>Description</Label>
                            <Input
                              id={`desc-${item.id}`}
                              value={editData.description || ''}
                              onChange={(e) => setEditData({
                                ...editData,
                                description: e.target.value
                              })}
                              placeholder="Add product description"
                            />
                          </div>

                          <div className="flex items-center justify-between p-3 bg-muted rounded-lg">
                            <Label htmlFor={`active-${item.id}`}>Available for Sale</Label>
                            <Switch
                              id={`active-${item.id}`}
                              checked={!!editData.is_active}
                              onCheckedChange={(checked) => setEditData({
                                ...editData,
                                is_active: checked ? 1 : 0
                              })}
                            />
                          </div>

                          <div className="flex gap-2">
                            <Button
                              className="flex-1"
                              onClick={() => handleSave(item.id)}
                            >
                              <Save className="mr-2 h-4 w-4" />
                              Save
                            </Button>
                            <Button
                              variant="outline"
                              onClick={handleCancel}
                            >
                              <X className="h-4 w-4" />
                            </Button>
                          </div>
                        </>
                      ) : (
                        <>
                          {item.description && (
                            <div>
                              <p className="text-sm text-muted-foreground">Description</p>
                              <p className="text-sm">{item.description}</p>
                            </div>
                          )}

                          <Button
                            className="w-full"
                            variant="outline"
                            onClick={() => handleEdit(item)}
                          >
                            <Edit2 className="mr-2 h-4 w-4" />
                            Edit Item
                          </Button>
                        </>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
