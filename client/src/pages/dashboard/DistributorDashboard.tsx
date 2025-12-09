import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { StatCard } from "@/components/dashboard/StatCard";
import { Package, Truck, AlertTriangle, TrendingUp } from "lucide-react";
import { DISTRIBUTOR_INVENTORY } from "@/lib/mockData";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export default function DistributorDashboard() {
  return (
    <DashboardLayout role="distributor">
      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight mb-2">Logistics Hub 🚚</h1>
        <p className="text-muted-foreground">Manage inventory, orders, and supply chain.</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4 mb-8">
        <StatCard 
          title="Active Shipments" 
          value="12" 
          description="3 arriving today"
          icon={Truck}
          color="primary"
        />
        <StatCard 
          title="Total Stock Value" 
          value="₹12.5L" 
          trend="+5% this month"
          trendUp={true}
          icon={Package}
        />
        <StatCard 
          title="Low Stock Alerts" 
          value="2" 
          description="Action required"
          icon={AlertTriangle}
          color="secondary"
        />
        <StatCard 
          title="Sales Velocity" 
          value="High" 
          description="Rice demand peaking"
          icon={TrendingUp}
        />
      </div>

      <div className="grid md:grid-cols-3 gap-8">
        <Card className="md:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Inventory Status</CardTitle>
            <Button size="sm">Add Stock</Button>
          </CardHeader>
          <CardContent>
            <div className="rounded-md border">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b bg-muted/50">
                    <th className="p-4 text-left font-medium">Product ID</th>
                    <th className="p-4 text-left font-medium">Product Name</th>
                    <th className="p-4 text-left font-medium">Stock Level</th>
                    <th className="p-4 text-left font-medium">Status</th>
                    <th className="p-4 text-right font-medium">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {DISTRIBUTOR_INVENTORY.map((item) => (
                    <tr key={item.id} className="border-b last:border-0 hover:bg-muted/10">
                      <td className="p-4 font-mono text-muted-foreground">#{item.id.toString().padStart(4, '0')}</td>
                      <td className="p-4 font-medium">{item.product}</td>
                      <td className="p-4">{item.stock}</td>
                      <td className="p-4">
                        <Badge 
                          variant={item.status === "In Stock" ? "default" : item.status === "Low Stock" ? "secondary" : "destructive"}
                          className="font-normal"
                        >
                          {item.status}
                        </Badge>
                      </td>
                      <td className="p-4 text-right">
                        <Button variant="ghost" size="sm" className="h-8">Update</Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Recent Orders</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-6">
              {[
                { id: "ORD-001", client: "Fresh Mart", items: "500kg Rice", status: "Processing" },
                { id: "ORD-002", client: "City Super", items: "200kg Wheat", status: "Dispatched" },
                { id: "ORD-003", client: "Local Vendor", items: "50kg Onion", status: "Delivered" },
              ].map((order, i) => (
                <div key={i} className="flex justify-between items-start pb-4 border-b last:border-0 last:pb-0">
                  <div>
                    <div className="font-bold text-sm">{order.id}</div>
                    <div className="text-sm font-medium">{order.client}</div>
                    <div className="text-xs text-muted-foreground">{order.items}</div>
                  </div>
                  <Badge variant="outline" className="text-xs">{order.status}</Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
