import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { ShoppingCart, Search, Filter, PackageOpen } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface FarmerProduct {
  id: number;
  farmerId: string;
  productName: string;
  category: string;
  quantity: number;
  unit: string;
  pricePerKg: number;
  harvestDate?: string;
  imageUrl?: string;
  location?: string;
  farmerName?: string;
  status: string;
  mandiPricePerKg: number;
  minAllowedPrice: number;
  maxAllowedPrice: number;
}

export default function FarmerMarketplace() {
  const [products, setProducts] = useState<FarmerProduct[]>([]);
  const [filteredProducts, setFilteredProducts] = useState<FarmerProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [orderQuantities, setOrderQuantities] = useState<Record<number, number>>({});
  const { toast } = useToast();

  useEffect(() => {
    fetchProducts();
  }, []);

  useEffect(() => {
    filterProducts();
  }, [searchTerm, selectedCategory, products]);

  const fetchProducts = async () => {
    try {
      const response = await fetch('/api/marketplace/products', {
        credentials: 'include'
      });
      
      if (response.ok) {
        const data = await response.json();
        // data is already an array, not wrapped in { products: [] }
        setProducts(data);
        setFilteredProducts(data);
      } else {
        toast({
          title: "Error",
          description: "Failed to load farmer products",
          variant: "destructive"
        });
      }
    } catch (error) {
      console.error('Error fetching products:', error);
      toast({
        title: "Error",
        description: "Failed to load farmer products",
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
        p.productName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (p.farmerName && p.farmerName.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (p.location && p.location.toLowerCase().includes(searchTerm.toLowerCase()))
      );
    }

    if (selectedCategory !== "all") {
      filtered = filtered.filter(p => p.category.toLowerCase() === selectedCategory.toLowerCase());
    }

    setFilteredProducts(filtered);
  };

  const handlePlaceOrder = async (product: FarmerProduct) => {
    const quantity = orderQuantities[product.id];
    
    if (!quantity || quantity <= 0) {
      toast({
        title: "Invalid Quantity",
        description: "Please enter a valid quantity",
        variant: "destructive"
      });
      return;
    }

    if (quantity > product.quantity) {
      toast({
        title: "Insufficient Stock",
        description: `Only ${product.quantity} ${product.unit} available`,
        variant: "destructive"
      });
      return;
    }

    try {
      const response = await fetch('/api/marketplace/orders', {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          listingId: product.id,
          quantity: quantity,
          message: `Order for ${product.productName}`
        })
      });

      if (response.ok) {
        const data = await response.json();
        const totalPrice = quantity * product.pricePerKg;
        toast({
          title: "Order Placed Successfully",
          description: `Total: ₹${totalPrice.toFixed(2)}`,
        });
        setOrderQuantities({...orderQuantities, [product.id]: 0});
        // Refresh products to update quantities
        fetchProducts();
      } else {
        const error = await response.json();
        toast({
          title: "Order Failed",
          description: error.message || "Failed to place order",
          variant: "destructive"
        });
      }
    } catch (error) {
      console.error('Error placing order:', error);
      toast({
        title: "Error",
        description: "Failed to place order",
        variant: "destructive"
      });
    }
  };

  const categories = ["all", "Vegetables", "Fruits", "Grains", "Pulses", "Oilseeds", "Cash Crops", "Other"];

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <PackageOpen className="h-12 w-12 animate-pulse mx-auto mb-4 text-primary" />
          <p>Loading farmer products...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6 max-w-7xl">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-primary mb-2">Farmer Marketplace</h1>
        <p className="text-muted-foreground">Buy directly from farmers</p>
      </div>

      {/* Filters */}
      <div className="mb-6 grid md:grid-cols-2 gap-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search products, farmers, or locations..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>

        <div className="flex gap-2 flex-wrap">
          {categories.map(cat => (
            <Button
              key={cat}
              variant={selectedCategory === cat ? "default" : "outline"}
              size="sm"
              onClick={() => setSelectedCategory(cat)}
            >
              {cat.charAt(0).toUpperCase() + cat.slice(1)}
            </Button>
          ))}
        </div>
      </div>

      {/* Products Grid */}
      {filteredProducts.length === 0 ? (
        <Card>
          <CardContent className="pt-6 text-center">
            <PackageOpen className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
            <p className="text-muted-foreground">No products found</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredProducts.map(product => (
            <Card key={product.id} className="hover:shadow-lg transition-shadow">
              <CardHeader>
                <div className="flex justify-between items-start mb-2">
                  <CardTitle className="text-lg">{product.productName}</CardTitle>
                  <Badge>{product.category}</Badge>
                </div>
                <CardDescription>
                  {product.farmerName && (
                    <>
                      By: {product.farmerName}
                      <br />
                    </>
                  )}
                  {product.location && <>📍 {product.location}</>}
                  {product.harvestDate && (
                    <>
                      <br />
                      📅 Harvest: {new Date(product.harvestDate).toLocaleDateString()}
                    </>
                  )}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {product.imageUrl && (
                  <div className="w-full h-32 bg-cover bg-center rounded" style={{backgroundImage: `url(${product.imageUrl})`}} />
                )}
                
                <div className="grid grid-cols-2 gap-2 text-sm">
                  <div>
                    <p className="text-muted-foreground">Available</p>
                    <p className="font-semibold">{product.quantity} {product.unit}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Price</p>
                    <p className="font-semibold text-primary">₹{product.pricePerKg}/kg</p>
                  </div>
                </div>

                <div className="text-xs bg-muted p-2 rounded">
                  <p>Mandi Price: ₹{product.mandiPricePerKg}/kg</p>
                  <p>Price Range: ₹{product.minAllowedPrice} - ₹{product.maxAllowedPrice}</p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor={`qty-${product.id}`}>Order Quantity ({product.unit})</Label>
                  <Input
                    id={`qty-${product.id}`}
                    type="number"
                    min="0"
                    max={product.quantity}
                    value={orderQuantities[product.id] || ''}
                    onChange={(e) => setOrderQuantities({
                      ...orderQuantities,
                      [product.id]: parseFloat(e.target.value) || 0
                    })}
                    placeholder="Enter quantity"
                  />
                </div>

                {orderQuantities[product.id] > 0 && (
                  <div className="p-3 bg-muted rounded-lg">
                    <p className="text-sm text-muted-foreground">Total Amount</p>
                    <p className="text-lg font-bold text-primary">
                      ₹{(orderQuantities[product.id] * product.pricePerKg).toFixed(2)}
                    </p>
                  </div>
                )}

                <Button 
                  className="w-full"
                  onClick={() => handlePlaceOrder(product)}
                  disabled={!orderQuantities[product.id] || orderQuantities[product.id] <= 0}
                >
                  <ShoppingCart className="mr-2 h-4 w-4" />
                  Place Order
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
