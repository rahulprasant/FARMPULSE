import { useEffect, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Package, Plus, Edit2, CheckCircle, XCircle, ShoppingCart } from "lucide-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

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

export default function DistributorInventory() {
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<InventoryItem | null>(null);
  const { toast } = useToast();

  const [newProduct, setNewProduct] = useState({
    productName: '',
    category: 'Vegetables',
    quantity: '0',
    unit: 'kg',
    costPerKg: '',
    sellingPricePerKg: '0',
  });

  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<InventoryItem | null>(null);

  useEffect(() => {
    fetchInventory();
  }, []);

  const fetchInventory = async () => {
    setLoading(true);
    try {
      const response = await fetch('/api/distributor/inventory', {
        credentials: 'include',
      });

      if (!response.ok) throw new Error('Failed to fetch inventory');

      const data = await response.json();
      setInventory(data);
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error",
        description: error.message || "Failed to load inventory",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleAddProduct = async () => {
    // Validation
    if (!newProduct.productName.trim()) {
      toast({
        variant: "destructive",
        title: "Validation Error",
        description: "Product name is required",
      });
      return;
    }

    if (!newProduct.category) {
      toast({
        variant: "destructive",
        title: "Validation Error",
        description: "Please select a category",
      });
      return;
    }

    if (!newProduct.costPerKg || parseFloat(newProduct.costPerKg) <= 0) {
      toast({
        variant: "destructive",
        title: "Validation Error",
        description: "Purchase cost must be greater than 0",
      });
      return;
    }

    try {
      const costPerKg = parseFloat(newProduct.costPerKg);
      const productData = {
        productName: newProduct.productName.trim(),
        category: newProduct.category,
        quantity: 1, // Default to 1 as a placeholder
        unit: newProduct.unit,
        costPerKg: costPerKg,
        sellingPricePerKg: costPerKg * 1.15, // Default 15% markup
      };

      console.log('Sending product data:', productData);

      const response = await fetch('/api/distributor/inventory', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(productData),
      });

      const data = await response.json();
      console.log('Response:', response.status, data);

      if (!response.ok) throw new Error(data.message || 'Failed to add product');

      toast({
        title: "Product Added Successfully",
        description: "You can now update quantity and selling price by clicking Edit.",
      });

      setIsAddDialogOpen(false);
      setNewProduct({
        productName: '',
        category: 'Vegetables',
        quantity: '0',
        unit: 'kg',
        costPerKg: '',
        sellingPricePerKg: '0',
      });
      fetchInventory();
    } catch (error: any) {
      console.error('Add product error:', error);
      toast({
        variant: "destructive",
        title: "Error",
        description: error.message || "Failed to add product",
      });
    }
  };

  const handleUpdateProduct = async (id: number, updates: Partial<InventoryItem>) => {
    try {
      console.log('Updating product:', id, updates);
      
      const response = await fetch(`/api/distributor/inventory/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(updates),
      });

      const data = await response.json();
      console.log('Update response:', response.status, data);

      if (!response.ok) throw new Error(data.message || 'Failed to update product');

      toast({
        title: "Product Published Successfully",
        description: "Product is now available for sale to consumers",
      });

      setEditDialogOpen(false);
      setEditingProduct(null);
      fetchInventory();
    } catch (error: any) {
      console.error('Update error:', error);
      toast({
        variant: "destructive",
        title: "Error",
        description: error.message || "Failed to update product",
      });
    }
  };

  const handleToggleStatus = (item: InventoryItem) => {
    const newStatus = item.status === 'available' ? 'out_of_stock' : 'available';
    handleUpdateProduct(item.id, { status: newStatus });
  };

  const totalValue = inventory.reduce((sum, item) => sum + (item.quantity * item.costPerKg), 0);
  const availableItems = inventory.filter(item => item.status === 'available').length;

  if (loading) {
    return (
      <div className="container mx-auto p-6">
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
            <p className="mt-4 text-muted-foreground">Loading inventory...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6">
      <div className="flex justify-between items-start mb-6">
        <div>
          <h1 className="text-3xl font-bold">My Inventory</h1>
          <p className="text-muted-foreground mt-2">
            Manage your product inventory
          </p>
        </div>
        <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              Add Product
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add New Product</DialogTitle>
              <DialogDescription>
                Add a product to your inventory with purchase cost
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="productName">Product Name</Label>
                <Input
                  id="productName"
                  value={newProduct.productName}
                  onChange={(e) => setNewProduct({ ...newProduct, productName: e.target.value })}
                  placeholder="e.g., Tomatoes"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="category">Category</Label>
                <Select
                  value={newProduct.category}
                  onValueChange={(value) => setNewProduct({ ...newProduct, category: value })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select category" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Vegetables">Vegetables</SelectItem>
                    <SelectItem value="Fruits">Fruits</SelectItem>
                    <SelectItem value="Grains">Grains</SelectItem>
                    <SelectItem value="Pulses">Pulses</SelectItem>
                    <SelectItem value="Spices">Spices</SelectItem>
                    <SelectItem value="Dairy">Dairy</SelectItem>
                    <SelectItem value="Other">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="costPerKg">Purchase Cost per kg (₹)</Label>
                <Input
                  id="costPerKg"
                  type="number"
                  step="0.01"
                  value={newProduct.costPerKg}
                  onChange={(e) => setNewProduct({ ...newProduct, costPerKg: e.target.value })}
                  placeholder="0.00"
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsAddDialogOpen(false)}>
                Cancel
              </Button>
              <Button onClick={handleAddProduct}>Add Product</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {/* Stats Cards */}
      <div className="grid gap-4 md:grid-cols-3 mb-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Items</CardTitle>
            <Package className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{inventory.length}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Available Items</CardTitle>
            <CheckCircle className="h-4 w-4 text-green-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">{availableItems}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Inventory Value</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">₹{totalValue.toFixed(2)}</div>
          </CardContent>
        </Card>
      </div>

      {/* Inventory List */}
      {inventory.length === 0 ? (
        <Card>
          <CardContent className="pt-6 text-center">
            <Package className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
            <p className="text-muted-foreground">No products in inventory</p>
            <p className="text-sm text-muted-foreground mt-2">
              Add products manually or accept farmer orders
            </p>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>Inventory Items</CardTitle>
            <CardDescription>Manage your product inventory and set selling prices</CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Product Name</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>Stock</TableHead>
                  <TableHead>Purchase Cost</TableHead>
                  <TableHead>Selling Price</TableHead>
                  <TableHead>Profit</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {inventory.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell className="font-medium">{item.productName}</TableCell>
                    <TableCell>{item.category}</TableCell>
                    <TableCell>{item.quantity} {item.unit}</TableCell>
                    <TableCell>₹{item.costPerKg.toFixed(2)}/kg</TableCell>
                    <TableCell>₹{item.sellingPricePerKg.toFixed(2)}/kg</TableCell>
                    <TableCell className="text-green-600">
                      ₹{(item.sellingPricePerKg - item.costPerKg).toFixed(2)}
                      <span className="text-xs ml-1">
                        ({((item.sellingPricePerKg - item.costPerKg) / item.costPerKg * 100).toFixed(1)}%)
                      </span>
                    </TableCell>
                    <TableCell>
                      <Badge variant={item.status === 'available' ? 'default' : 'destructive'}>
                        {item.status === 'available' ? 'Available' : 'Out of Stock'}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setEditingProduct(item);
                            setEditDialogOpen(true);
                          }}
                        >
                          <Edit2 className="h-3 w-3" />
                        </Button>
                        <Button
                          variant={item.status === 'available' ? 'destructive' : 'default'}
                          size="sm"
                          onClick={() => handleToggleStatus(item)}
                        >
                          {item.status === 'available' ? <XCircle className="h-3 w-3" /> : <CheckCircle className="h-3 w-3" />}
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      {/* Edit Product Dialog */}
      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Update Product for Sale</DialogTitle>
            <DialogDescription>
              Set selling price and quantity for {editingProduct?.productName}
            </DialogDescription>
          </DialogHeader>
          {editingProduct && (
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label>Purchase Cost per kg</Label>
                <Input
                  type="number"
                  value={editingProduct.costPerKg}
                  disabled
                  className="bg-muted"
                />
              </div>
              <div className="space-y-2">
                <Label>Quantity ({editingProduct.unit})</Label>
                <Input
                  type="number"
                  value={editingProduct.quantity}
                  onChange={(e) => setEditingProduct({ ...editingProduct, quantity: parseFloat(e.target.value) || 0 })}
                />
              </div>
              <div className="space-y-2">
                <Label>Selling Price per kg (₹)</Label>
                <Input
                  type="number"
                  step="0.01"
                  value={editingProduct.sellingPricePerKg}
                  onChange={(e) => setEditingProduct({ ...editingProduct, sellingPricePerKg: parseFloat(e.target.value) || 0 })}
                />
              </div>
              <div className="rounded-lg bg-muted p-4">
                <div className="text-sm text-muted-foreground mb-1">Profit Margin</div>
                <div className="text-2xl font-bold text-green-600">
                  ₹{(editingProduct.sellingPricePerKg - editingProduct.costPerKg).toFixed(2)}/kg
                  <span className="text-sm ml-2">
                    ({editingProduct.costPerKg > 0 ? ((editingProduct.sellingPricePerKg - editingProduct.costPerKg) / editingProduct.costPerKg * 100).toFixed(1) : 0}%)
                  </span>
                </div>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditDialogOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={() => {
                if (editingProduct) {
                  // Validation
                  if (!editingProduct.quantity || editingProduct.quantity <= 0) {
                    toast({
                      variant: "destructive",
                      title: "Validation Error",
                      description: "Quantity must be greater than 0",
                    });
                    return;
                  }
                  if (!editingProduct.sellingPricePerKg || editingProduct.sellingPricePerKg <= 0) {
                    toast({
                      variant: "destructive",
                      title: "Validation Error",
                      description: "Selling price must be greater than 0",
                    });
                    return;
                  }
                  if (editingProduct.sellingPricePerKg <= editingProduct.costPerKg) {
                    toast({
                      variant: "destructive",
                      title: "Warning",
                      description: "Selling price is lower than or equal to cost. Are you sure?",
                    });
                  }
                  
                  handleUpdateProduct(editingProduct.id, {
                    quantity: editingProduct.quantity,
                    sellingPricePerKg: editingProduct.sellingPricePerKg,
                    status: 'available',
                  });
                }
              }}
              className="hover-elevate active-elevate-2 bg-primary text-primary-foreground border border-primary-border"
              disabled={!editingProduct || editingProduct.quantity <= 0 || editingProduct.sellingPricePerKg <= 0}
            >
              <ShoppingCart className="h-4 w-4 mr-2" />
              Publish
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
