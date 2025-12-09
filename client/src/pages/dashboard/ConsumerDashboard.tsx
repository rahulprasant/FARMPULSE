import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { StatCard } from "@/components/dashboard/StatCard";
import { ShoppingBag, Tag, MapPin, Search } from "lucide-react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { CONSUMER_TRENDS, MARKET_PRICES } from "@/lib/mockData";

export default function ConsumerDashboard() {
  return (
    <DashboardLayout role="consumer">
      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight mb-2">Marketplace 🛒</h1>
        <p className="text-muted-foreground">Find fresh produce and best prices near you.</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4 mb-8">
        <StatCard 
          title="Avg Basket Saving" 
          value="₹120" 
          trend="vs Supermarket"
          trendUp={true}
          icon={Tag}
          color="primary"
        />
        <StatCard 
          title="Active Orders" 
          value="2" 
          description="Arriving Tomorrow"
          icon={ShoppingBag}
          color="secondary"
        />
         <StatCard 
          title="Nearby Markets" 
          value="4" 
          description="Within 5km"
          icon={MapPin}
        />
      </div>

      <div className="grid md:grid-cols-3 gap-8">
        <div className="md:col-span-2 space-y-8">
          {/* Search Bar */}
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input placeholder="Search for vegetables, fruits, or grains..." className="pl-10 h-12 text-lg" />
            </div>
            <Button className="h-12 px-8">Search</Button>
          </div>

          {/* Product Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {MARKET_PRICES.map((product, i) => (
              <Card key={i} className="overflow-hidden hover:shadow-lg transition-shadow group cursor-pointer">
                <div className="h-40 bg-muted/30 relative">
                  {/* Placeholder for product image */}
                  <div className="absolute inset-0 flex items-center justify-center text-muted-foreground/30 font-bold text-4xl uppercase opacity-20">
                    {product.name.slice(0, 2)}
                  </div>
                  <div className="absolute top-2 right-2 bg-white/90 backdrop-blur px-2 py-1 rounded text-xs font-bold text-primary">
                    Fresh
                  </div>
                </div>
                <CardContent className="p-4">
                  <div className="flex justify-between items-start mb-2">
                    <h3 className="font-bold text-lg">{product.name}</h3>
                    <span className="font-medium text-primary">₹{product.price}/q</span>
                  </div>
                  <p className="text-xs text-muted-foreground mb-4">Sourced from Local Mandi</p>
                  <Button variant="outline" className="w-full group-hover:bg-primary group-hover:text-white transition-colors">
                    Add to Cart
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>

        {/* Right Sidebar - Trends */}
        <div className="space-y-8">
          <Card>
            <CardHeader>
              <CardTitle>Market Trends</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {CONSUMER_TRENDS.map((trend, i) => (
                  <div key={i} className="flex items-center justify-between p-3 border rounded-lg">
                    <div className="font-medium">{trend.product}</div>
                    <div className={trend.trend === "up" ? "text-green-600" : "text-red-500"}>
                      {trend.change}
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card className="bg-primary/5 border-primary/20">
            <CardHeader>
              <CardTitle className="text-primary">Seasonal Picks</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground mb-4">
                Winter is best for leafy greens! Spinach and Fenugreek are at their peak quality and lowest price.
              </p>
              <Button variant="ghost" className="text-primary p-0 h-auto hover:bg-transparent hover:underline">
                View Seasonal Guide →
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </DashboardLayout>
  );
}
