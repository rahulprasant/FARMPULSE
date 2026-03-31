import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { ShoppingCart, Search, Store, Package } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface DistributorProduct {
  id: number;
  distributor_id: string;
  product_name: string;
  category: string;
  quantity: number;
  unit: string;
  selling_price: number;
  description: string;
  distributor_name: string;
  distributor_location: string;
  distributor_phone: string;
}

export default function ConsumerMarketplace() {
  const [products, setProducts] = useState<DistributorProduct[]>([]);
  const [filteredProducts, setFilteredProducts] = useState<DistributorProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedProduct, setSelectedProduct] = useState<DistributorProduct | null>(null);
  const [orderQuantity, setOrderQuantity] = useState(0);
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [orderNotes, setOrderNotes] = useState("");
  const [orderDialogOpen, setOrderDialogOpen] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    fetchProducts();
  }, []);

  useEffect(() => {
    filterProducts();
  }, [searchTerm, products]);

  const fetchProducts = async () => {
    try {
      const user = JSON.parse(localStorage.getItem('user') || '{}');
      const response = await fetch('/api/marketplace/consumer/products', {
        headers: {
          'X-User-Id': user.id
        }
      });
      
      if (response.ok) {
        const data = await response.json();
        setProducts(data.products);
        setFilteredProducts(data.products);
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to load products",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const filterProducts = () => {
    let filtered = products;

    if (searchTerm) {
      filtered = filtered.filter(p => 
        p.product_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        p.distributor_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        p.category.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    setFilteredProducts(filtered);
  };

  const handleBuyClick = (product: DistributorProduct) => {
    setSelectedProduct(product);
    setOrderQuantity(0);
    setDeliveryAddress("");
    setOrderNotes("");
    setOrderDialogOpen(true);
  };

  const handlePlaceOrder = async () => {
    if (!selectedProduct) return;

    if (!orderQuantity || orderQuantity <= 0) {
      toast({
        title: "Invalid Quantity",
        description: "Please enter a valid quantity",
        variant: "destructive"
      });
      return;
    }

    if (orderQuantity > selectedProduct.quantity) {
      toast({
        title: "Insufficient Stock",
        description: `Only ${selectedProduct.quantity} ${selectedProduct.unit} available`,
        variant: "destructive"
      });
      return;
    }

    if (!deliveryAddress.trim()) {
      toast({
        title: "Missing Address",
        description: "Please provide a delivery address",
        variant: "destructive"
      });
      return;
    }

    try {
      const user = JSON.parse(localStorage.getItem('user') || '{}');
      const response = await fetch('/api/marketplace/consumer/orders', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-User-Id': user.id
        },
        body: JSON.stringify({
          distributorInventoryId: selectedProduct.id,
          quantity: orderQuantity,
          deliveryAddress: deliveryAddress,
          notes: orderNotes
        })
      });

      if (response.ok) {
        const data = await response.json();
        toast({
          title: "Order Placed Successfully",
          description: `Total: ₹${data.totalPrice.toFixed(2)}`,
        });
        setOrderDialogOpen(false);
        fetchProducts();
      } else {
        const error = await response.json();
        toast({
          title: "Order Failed",
          description: error.error,
          variant: "destructive"
        });
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to place order",
        variant: "destructive"
      });
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <Store className="h-12 w-12 animate-pulse mx-auto mb-4 text-primary" />
          <p>Loading products...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6 max-w-7xl">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-primary mb-2">Product Marketplace</h1>
        <p className="text-muted-foreground">Buy fresh products from distributors</p>
      </div>

      {/* Search */}
      <div className="mb-6">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search products, distributors, or categories..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>
      </div>

      {/* Products Grid */}
      {filteredProducts.length === 0 ? (
        <Card>
          <CardContent className="pt-6 text-center">
            <Package className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
            <p className="text-muted-foreground">No products available</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredProducts.map(product => (
            <Card key={product.id} className="hover:shadow-lg transition-shadow">
              <CardHeader>
                <div className="flex justify-between items-start mb-2">
                  <CardTitle className="text-lg">{product.product_name}</CardTitle>
                  <Badge>{product.category}</Badge>
                </div>
                <CardDescription>
                  <Store className="inline h-3 w-3 mr-1" />
                  {product.distributor_name}
                  <br />
                  📍 {product.distributor_location}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {product.description && (
                  <p className="text-sm text-muted-foreground">{product.description}</p>
                )}
                
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-muted-foreground">Available</p>
                    <p className="font-semibold">{product.quantity} {product.unit}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Price</p>
                    <p className="text-xl font-bold text-primary">
                      ₹{product.selling_price}/{product.unit}
                    </p>
                  </div>
                </div>

                <Button 
                  className="w-full"
                  onClick={() => handleBuyClick(product)}
                >
                  <ShoppingCart className="mr-2 h-4 w-4" />
                  Buy Now
                </Button>

                <div className="text-xs text-muted-foreground">
                  📞 {product.distributor_phone}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Order Dialog */}
      <Dialog open={orderDialogOpen} onOpenChange={setOrderDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Place Order</DialogTitle>
            <DialogDescription>
              {selectedProduct?.product_name} from {selectedProduct?.distributor_name}
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="quantity">Quantity ({selectedProduct?.unit})</Label>
              <Input
                id="quantity"
                type="number"
                min="0"
                max={selectedProduct?.quantity}
                value={orderQuantity || ''}
                onChange={(e) => setOrderQuantity(parseFloat(e.target.value) || 0)}
                placeholder="Enter quantity"
              />
              <p className="text-xs text-muted-foreground">
                Available: {selectedProduct?.quantity} {selectedProduct?.unit}
              </p>
            </div>

            {orderQuantity > 0 && selectedProduct && (
              <div className="p-3 bg-primary/10 rounded-lg">
                <p className="text-sm text-muted-foreground">Total Amount</p>
                <p className="text-2xl font-bold text-primary">
                  ₹{(orderQuantity * selectedProduct.selling_price).toFixed(2)}
                </p>
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="address">Delivery Address *</Label>
              <Textarea
                id="address"
                value={deliveryAddress}
                onChange={(e) => setDeliveryAddress(e.target.value)}
                placeholder="Enter your complete delivery address"
                rows={3}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="notes">Order Notes (Optional)</Label>
              <Textarea
                id="notes"
                value={orderNotes}
                onChange={(e) => setOrderNotes(e.target.value)}
                placeholder="Any special instructions or preferences"
                rows={2}
              />
            </div>

            <div className="flex gap-2">
              <Button
                className="flex-1"
                onClick={handlePlaceOrder}
                disabled={!orderQuantity || !deliveryAddress.trim()}
              >
                Confirm Order
              </Button>
              <Button
                variant="outline"
                onClick={() => setOrderDialogOpen(false)}
              >
                Cancel
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
