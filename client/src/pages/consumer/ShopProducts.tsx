import { useEffect, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { ShoppingCart, Store, Package, Search, Leaf, Truck } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

interface DistributorProduct {
  id: number;
  productName: string;
  category: string;
  quantity: number;
  unit: string;
  sellingPricePerKg: number;
  status: string;
  distributorId: number;
  distributorName?: string;
  sellerType?: string;
  sellerLabel?: string;
}

export default function ShopProducts() {
  const [products, setProducts] = useState<DistributorProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [orderDialogOpen, setOrderDialogOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<DistributorProduct | null>(null);
  const [orderQuantity, setOrderQuantity] = useState("5");
  const [orderMessage, setOrderMessage] = useState("");
  const [orderLoading, setOrderLoading] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    fetchProducts();
  }, []);

  const fetchProducts = async () => {
    setLoading(true);
    try {
      console.log('Fetching distributor products...');
      const response = await fetch('/api/consumer/distributor-products', {
        credentials: 'include',
      });

      console.log('Response status:', response.status);
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to fetch products');
      }

      const data = await response.json();
      console.log('Fetched products:', data);
      setProducts(data);
      
      if (data.length === 0) {
        toast({
          title: "No Products Available",
          description: "Distributors haven't published any products yet. Check back later!",
        });
      }
    } catch (error: any) {
      console.error('Error fetching products:', error);
      toast({
        variant: "destructive",
        title: "Error",
        description: error.message || "Failed to load products",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleOrder = async (product: DistributorProduct) => {
    setSelectedProduct(product);
    setOrderQuantity("5");
    setOrderMessage("");
    setOrderDialogOpen(true);
  };

  const handlePlaceOrder = async () => {
    if (!selectedProduct || !orderQuantity) {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Please enter a quantity",
      });
      return;
    }

    const quantity = parseFloat(orderQuantity);
    if (isNaN(quantity) || quantity < 5) {
      toast({
        variant: "destructive",
        title: "Invalid Quantity",
        description: "Please enter a valid quantity of at least 5 kg",
      });
      return;
    }

    if (quantity > selectedProduct.quantity) {
      toast({
        variant: "destructive",
        title: "Insufficient Stock",
        description: `Only ${selectedProduct.quantity} ${selectedProduct.unit} available`,
      });
      return;
    }

    setOrderLoading(true);
    try {
      const response = await fetch('/api/consumer/place-order', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify({
          inventoryId: selectedProduct.id,
          quantity: quantity,
          message: orderMessage,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to place order');
      }

      const data = await response.json();
      
      toast({
        title: "Order Placed Successfully!",
        description: `Your order for ${quantity} ${selectedProduct.unit} of ${selectedProduct.productName} has been placed. Total: ₹${data.totalPrice.toFixed(2)}`,
      });

      setOrderDialogOpen(false);
      fetchProducts(); // Refresh products to update stock
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Order Failed",
        description: error.message || "Failed to place order",
      });
    } finally {
      setOrderLoading(false);
    }
  };

  const filteredProducts = products.filter(product => {
    const matchesSearch = product.productName.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = selectedCategory === "all" || product.category === selectedCategory;
    return matchesSearch && matchesCategory && product.status === 'available';
  });

  const categories = ["all", ...Array.from(new Set(products.map(p => p.category)))];

  if (loading) {
    return (
      <div className="container mx-auto p-6">
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
            <p className="mt-4 text-muted-foreground">Loading products...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6">
      <div className="mb-6">
        <h1 className="text-3xl font-bold flex items-center gap-2">
          <Store className="h-8 w-8 text-primary" />
          Shop Products
        </h1>
        <p className="text-muted-foreground mt-2">
          Browse and purchase products from farmers and distributors
        </p>
      </div>

      {/* Filters */}
      <div className="grid gap-4 md:grid-cols-2 mb-6">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search products..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
          />
        </div>
        <Select value={selectedCategory} onValueChange={setSelectedCategory}>
          <SelectTrigger>
            <SelectValue placeholder="All Categories" />
          </SelectTrigger>
          <SelectContent>
            {categories.map(category => (
              <SelectItem key={category} value={category}>
                {category === "all" ? "All Categories" : category}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Stats Cards */}
      <div className="grid gap-4 md:grid-cols-3 mb-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Available Products</CardTitle>
            <Package className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{filteredProducts.length}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Categories</CardTitle>
            <Store className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{categories.length - 1}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Sellers</CardTitle>
            <Store className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {new Set(products.map(p => p.distributorId)).size}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              {products.filter(p => p.sellerType === 'farmer').length > 0 && (
                <span className="text-green-600">{new Set(products.filter(p => p.sellerType === 'farmer').map(p => p.distributorId)).size} Farmers</span>
              )}
              {products.filter(p => p.sellerType === 'farmer').length > 0 && products.filter(p => p.sellerType !== 'farmer').length > 0 && ' • '}
              {products.filter(p => p.sellerType !== 'farmer').length > 0 && (
                <span className="text-blue-600">{new Set(products.filter(p => p.sellerType !== 'farmer').map(p => p.distributorId)).size} Distributors</span>
              )}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Products Grid */}
      {filteredProducts.length === 0 ? (
        <Card>
          <CardContent className="pt-6 text-center">
            <Package className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
            <p className="text-muted-foreground">No products available</p>
            <p className="text-sm text-muted-foreground mt-2">
              Check back later for new products from farmers and distributors
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filteredProducts.map((product) => (
            <Card key={product.id} className="hover:shadow-lg transition-shadow">
              <CardHeader>
                <div className="flex justify-between items-start">
                  <div>
                    <CardTitle className="text-lg">{product.productName}</CardTitle>
                    <CardDescription>{product.category}</CardDescription>
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    <Badge variant="default">Available</Badge>
                    {product.sellerType === 'farmer' ? (
                      <Badge className="bg-green-100 text-green-800 text-xs">
                        <Leaf className="h-3 w-3 mr-1" /> Farm Fresh
                      </Badge>
                    ) : (
                      <Badge className="bg-blue-100 text-blue-800 text-xs">
                        <Truck className="h-3 w-3 mr-1" /> Distributor
                      </Badge>
                    )}
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <p className="text-muted-foreground">In Stock</p>
                    <p className="font-semibold text-lg">{product.quantity} {product.unit}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Price</p>
                    <p className="font-semibold text-lg text-primary">₹{product.sellingPricePerKg}/kg</p>
                  </div>
                </div>

                {product.distributorName && (
                  <div className="text-sm">
                    <p className="text-muted-foreground">Sold by</p>
                    <p className="font-medium">
                      {product.sellerType === 'farmer' ? (
                        <span className="text-green-700">🌾 {product.distributorName}</span>
                      ) : (
                        <span>{product.distributorName}</span>
                      )}
                    </p>
                  </div>
                )}

                <Button 
                  className="w-full"
                  onClick={() => handleOrder(product)}
                >
                  <ShoppingCart className="h-4 w-4 mr-2" />
                  Order Now
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Order Dialog */}
      <Dialog open={orderDialogOpen} onOpenChange={setOrderDialogOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Place Order</DialogTitle>
            <DialogDescription>
              Order {selectedProduct?.productName} from {selectedProduct?.sellerType === 'farmer' ? '🌾 ' : ''}{selectedProduct?.distributorName}
              {selectedProduct?.sellerType === 'farmer' && <Badge className="ml-2 bg-green-100 text-green-800 text-xs">Farm Fresh</Badge>}
            </DialogDescription>
          </DialogHeader>
          
          {selectedProduct && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4 p-4 bg-muted rounded-lg">
                <div>
                  <p className="text-sm text-muted-foreground">Available Stock</p>
                  <p className="font-semibold">{selectedProduct.quantity} {selectedProduct.unit}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Price per kg</p>
                  <p className="font-semibold text-primary">₹{selectedProduct.sellingPricePerKg}</p>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="quantity">Quantity ({selectedProduct.unit}) — min 5 kg</Label>
                <Input
                  id="quantity"
                  type="number"
                  placeholder="Enter quantity (min 5 kg)"
                  value={orderQuantity}
                  onChange={(e) => {
                    const val = e.target.value;
                    setOrderQuantity(val);
                  }}
                  min="5"
                  max={selectedProduct.quantity}
                  step="1"
                />
                {orderQuantity && parseFloat(orderQuantity) < 5 && (
                  <p className="text-xs text-destructive">Minimum 5 kg per order</p>
                )}
              </div>

              {orderQuantity && !isNaN(parseFloat(orderQuantity)) && parseFloat(orderQuantity) >= 5 && (
                <div className="p-3 bg-primary/10 rounded-lg">
                  <p className="text-sm text-muted-foreground">Total Price</p>
                  <p className="text-2xl font-bold text-primary">
                    ₹{(parseFloat(orderQuantity) * selectedProduct.sellingPricePerKg).toFixed(2)}
                  </p>
                </div>
              )}

              <div className="space-y-2">
                <Label htmlFor="message">Message (Optional)</Label>
                <Textarea
                  id="message"
                  placeholder="Add a note for the seller..."
                  value={orderMessage}
                  onChange={(e) => setOrderMessage(e.target.value)}
                  rows={3}
                />
              </div>
            </div>
          )}

          <DialogFooter>
            <Button variant="outline" onClick={() => setOrderDialogOpen(false)} disabled={orderLoading}>
              Cancel
            </Button>
            <Button onClick={handlePlaceOrder} disabled={orderLoading}>
              {orderLoading ? "Placing Order..." : "Place Order"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
