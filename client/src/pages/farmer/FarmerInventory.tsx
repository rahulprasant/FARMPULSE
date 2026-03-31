import { useEffect, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Package, Plus, Edit2, CheckCircle, XCircle, ShoppingCart, Leaf } from "lucide-react";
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

export default function FarmerInventory() {
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const { toast } = useToast();

  const [newProduct, setNewProduct] = useState({
    productName: '',
    category: 'Vegetables',
    quantity: '',
    unit: 'kg',
    costPerKg: '',
    sellingPricePerKg: '',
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
    if (!newProduct.productName.trim()) {
      toast({ variant: "destructive", title: "Validation Error", description: "Product name is required" });
      return;
    }
    if (!newProduct.quantity || parseFloat(newProduct.quantity) <= 0) {
      toast({ variant: "destructive", title: "Validation Error", description: "Quantity must be greater than 0" });
      return;
    }
    if (!newProduct.sellingPricePerKg || parseFloat(newProduct.sellingPricePerKg) <= 0) {
      toast({ variant: "destructive", title: "Validation Error", description: "Selling price must be greater than 0" });
      return;
    }

    try {
      const costPerKg = parseFloat(newProduct.costPerKg) || 0;
      const sellingPricePerKg = parseFloat(newProduct.sellingPricePerKg);
      const productData = {
        productName: newProduct.productName.trim(),
        category: newProduct.category,
        quantity: parseFloat(newProduct.quantity),
        unit: newProduct.unit,
        costPerKg: costPerKg > 0 ? costPerKg : sellingPricePerKg * 0.7,
        sellingPricePerKg: sellingPricePerKg,
      };

      const response = await fetch('/api/distributor/inventory', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(productData),
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.message || 'Failed to add product');

      toast({
        title: "Product Added!",
        description: `${newProduct.productName} is now available for sale to consumers and distributors.`,
      });

      setIsAddDialogOpen(false);
      setNewProduct({
        productName: '', category: 'Vegetables', quantity: '', unit: 'kg',
        costPerKg: '', sellingPricePerKg: '',
      });
      fetchInventory();
    } catch (error: any) {
      toast({ variant: "destructive", title: "Error", description: error.message || "Failed to add product" });
    }
  };

  const handleUpdateProduct = async (id: number, updates: Partial<InventoryItem>) => {
    try {
      const response = await fetch(`/api/distributor/inventory/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(updates),
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.message || 'Failed to update product');

      toast({ title: "Product Updated", description: "Product details updated successfully" });
      setEditDialogOpen(false);
      setEditingProduct(null);
      fetchInventory();
    } catch (error: any) {
      toast({ variant: "destructive", title: "Error", description: error.message || "Failed to update product" });
    }
  };

  const handleToggleStatus = (item: InventoryItem) => {
    const newStatus = item.status === 'available' ? 'out_of_stock' : 'available';
    handleUpdateProduct(item.id, { status: newStatus });
  };

  const totalValue = inventory.reduce((sum, item) => sum + (item.quantity * item.sellingPricePerKg), 0);
  const availableItems = inventory.filter(item => item.status === 'available').length;

  if (loading) {
    return (
      <div className="container mx-auto p-6">
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
            <p className="mt-4 text-muted-foreground">Loading your products...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6">
      <div className="flex justify-between items-start mb-6">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-2">
            <Leaf className="h-8 w-8 text-green-600" />
            My Products for Sale
          </h1>
          <p className="text-muted-foreground mt-2">
            Add your farm products here to sell directly to consumers and distributors
          </p>
        </div>
        <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
          <DialogTrigger asChild>
            <Button className="bg-green-600 hover:bg-green-700">
              <Plus className="h-4 w-4 mr-2" />
              Add Product
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add New Product for Sale</DialogTitle>
              <DialogDescription>
                List your farm product for consumers and distributors to purchase
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="productName">Product Name</Label>
                <Input
                  id="productName"
                  value={newProduct.productName}
                  onChange={(e) => setNewProduct({ ...newProduct, productName: e.target.value })}
                  placeholder="e.g., Fresh Tomatoes, Organic Rice"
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
                    <SelectItem value="Oilseeds">Oilseeds</SelectItem>
                    <SelectItem value="Cash Crops">Cash Crops</SelectItem>
                    <SelectItem value="Other">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="quantity">Quantity</Label>
                  <Input
                    id="quantity"
                    type="number"
                    step="0.1"
                    value={newProduct.quantity}
                    onChange={(e) => setNewProduct({ ...newProduct, quantity: e.target.value })}
                    placeholder="e.g., 100"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="unit">Unit</Label>
                  <Select
                    value={newProduct.unit}
                    onValueChange={(value) => setNewProduct({ ...newProduct, unit: value })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="kg">Kilograms (kg)</SelectItem>
                      <SelectItem value="tonne">Tonnes</SelectItem>
                      <SelectItem value="bag">Bags</SelectItem>
                      <SelectItem value="dozen">Dozen</SelectItem>
                      <SelectItem value="litre">Litres</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="sellingPrice">Selling Price per {newProduct.unit} (₹)</Label>
                <Input
                  id="sellingPrice"
                  type="number"
                  step="0.01"
                  value={newProduct.sellingPricePerKg}
                  onChange={(e) => setNewProduct({ ...newProduct, sellingPricePerKg: e.target.value })}
                  placeholder="0.00"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="costPerKg">Production Cost per {newProduct.unit} (₹, optional)</Label>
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
              <Button variant="outline" onClick={() => setIsAddDialogOpen(false)}>Cancel</Button>
              <Button onClick={handleAddProduct} className="bg-green-600 hover:bg-green-700">
                <ShoppingCart className="h-4 w-4 mr-2" />
                Add & Publish
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {/* Stats Cards */}
      <div className="grid gap-4 md:grid-cols-3 mb-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Products</CardTitle>
            <Package className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{inventory.length}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Available for Sale</CardTitle>
            <CheckCircle className="h-4 w-4 text-green-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">{availableItems}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Value</CardTitle>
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
            <Leaf className="h-12 w-12 mx-auto mb-4 text-green-300" />
            <p className="text-muted-foreground text-lg font-semibold">No products listed yet</p>
            <p className="text-sm text-muted-foreground mt-2">
              Add your farm products to start selling directly to consumers and distributors
            </p>
            <Button className="mt-4 bg-green-600 hover:bg-green-700" onClick={() => setIsAddDialogOpen(true)}>
              <Plus className="h-4 w-4 mr-2" /> Add Your First Product
            </Button>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>Your Products</CardTitle>
            <CardDescription>Products available for consumers and distributors to buy</CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Product</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>Stock</TableHead>
                  <TableHead>Selling Price</TableHead>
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
                    <TableCell className="text-green-700 font-semibold">₹{item.sellingPricePerKg.toFixed(2)}/{item.unit}</TableCell>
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
                          onClick={() => { setEditingProduct(item); setEditDialogOpen(true); }}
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
            <DialogTitle>Update Product</DialogTitle>
            <DialogDescription>
              Update details for {editingProduct?.productName}
            </DialogDescription>
          </DialogHeader>
          {editingProduct && (
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label>Quantity ({editingProduct.unit})</Label>
                <Input
                  type="number"
                  value={editingProduct.quantity}
                  onChange={(e) => setEditingProduct({ ...editingProduct, quantity: parseFloat(e.target.value) || 0 })}
                />
              </div>
              <div className="space-y-2">
                <Label>Selling Price per {editingProduct.unit} (₹)</Label>
                <Input
                  type="number"
                  step="0.01"
                  value={editingProduct.sellingPricePerKg}
                  onChange={(e) => setEditingProduct({ ...editingProduct, sellingPricePerKg: parseFloat(e.target.value) || 0 })}
                />
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditDialogOpen(false)}>Cancel</Button>
            <Button
              onClick={() => {
                if (editingProduct) {
                  handleUpdateProduct(editingProduct.id, {
                    quantity: editingProduct.quantity,
                    sellingPricePerKg: editingProduct.sellingPricePerKg,
                    status: 'available',
                  });
                }
              }}
              className="bg-green-600 hover:bg-green-700"
              disabled={!editingProduct || editingProduct.quantity <= 0 || editingProduct.sellingPricePerKg <= 0}
            >
              <ShoppingCart className="h-4 w-4 mr-2" />
              Update & Publish
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
