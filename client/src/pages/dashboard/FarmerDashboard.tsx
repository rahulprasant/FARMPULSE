import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { StatCard } from "@/components/dashboard/StatCard";
import { WeatherWidget } from "@/components/dashboard/WeatherWidget";
import { PriceChart } from "@/components/dashboard/PriceChart";
import { CropRecommendation } from "@/components/dashboard/CropRecommendation";
import { Sprout, DollarSign, CloudRain, TrendingUp } from "lucide-react";
import { MARKET_PRICES } from "@/lib/mockData";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export default function FarmerDashboard() {
  return (
    <DashboardLayout role="farmer">
      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight mb-2">Good Morning, Farmer John 🌾</h1>
        <p className="text-muted-foreground">Here's what's happening on your farm today.</p>
      </div>

      {/* Stats Row */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4 mb-8">
        <StatCard 
          title="Total Yield Forecast" 
          value="24.5 Tons" 
          trend="+12% from last season" 
          trendUp={true}
          icon={Sprout}
          color="primary"
        />
        <StatCard 
          title="Expected Revenue" 
          value="₹4,25,000" 
          trend="+8% market avg" 
          trendUp={true}
          icon={DollarSign}
          color="secondary"
        />
        <StatCard 
          title="Soil Moisture" 
          value="62%" 
          description="Optimal level"
          icon={CloudRain}
        />
        <StatCard 
          title="Market Demand" 
          value="High" 
          description="Wheat & Rice"
          icon={TrendingUp}
          color="accent"
        />
      </div>

      {/* Main Grid */}
      <div className="grid gap-8 md:grid-cols-3">
        {/* Left Column - Weather & Recommendations */}
        <div className="space-y-8">
          <WeatherWidget />
          <CropRecommendation />
        </div>

        {/* Middle/Right Column - Charts & Market Data */}
        <div className="md:col-span-2 space-y-8">
          <PriceChart />
          
          <div className="grid md:grid-cols-2 gap-8">
            <Card>
              <CardHeader>
                <CardTitle>Live Mandi Prices</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {MARKET_PRICES.map((item, i) => (
                    <div key={i} className="flex items-center justify-between p-3 bg-muted/30 rounded-lg hover:bg-muted/50 transition-colors">
                      <div className="font-medium">{item.name}</div>
                      <div className="text-right">
                        <div className="font-bold">₹{item.price}/q</div>
                        <div className={item.trend > 0 ? "text-green-600 text-xs" : "text-red-500 text-xs"}>
                          {item.trend > 0 ? "+" : ""}{item.trend}%
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Upcoming Tasks</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {[
                    { task: "Apply Fertilizer (N-P-K)", date: "Today, 4:00 PM", status: "Pending" },
                    { task: "Soil Health Check", date: "Tomorrow, 10:00 AM", status: "Scheduled" },
                    { task: "Harvest Wheat Field B", date: "Dec 15", status: "Upcoming" },
                  ].map((task, i) => (
                    <div key={i} className="flex items-center gap-3 p-3 border rounded-lg">
                      <div className="h-2 w-2 rounded-full bg-yellow-500" />
                      <div>
                        <div className="font-medium text-sm">{task.task}</div>
                        <div className="text-xs text-muted-foreground">{task.date}</div>
                      </div>
                    </div>
                  ))}
                  <Button variant="outline" className="w-full mt-2">View Calendar</Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
