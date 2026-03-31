import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { StatCard } from "@/components/dashboard/StatCard";
import { WeatherWidget } from "@/components/dashboard/WeatherWidget";
import { Sprout, DollarSign, Droplets, Leaf, MapPin, Plus, Loader2, Calendar, TrendingUp, LayoutDashboard, ShoppingBag, PackageOpen } from "lucide-react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { useAuth } from "@/lib/AuthContext";
import { handleAPIError } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";
import { Link } from "wouter";

interface FarmerStats {
  totalArea: number;
  totalCrops: number;
  growingCrops: number;
  harvestedCrops: number;
  expectedYield: number;
  totalRevenue: number;
  soilMoisture: number | null;
  farmSize: string;
  farmType: string;
  location: string;
  crops: Array<{
    id: number;
    name: string;
    area: number;
    status: string;
    plantingDate: string | null;
    expectedHarvest: string | null;
  }>;
}

interface Task {
  id: number;
  task: string;
  date: string;
  status: string;
}

export function FarmerOverview() {
  const { user, apiClient } = useAuth();
  const { toast } = useToast();

  // Fetch farmer stats
  const { data: stats, isLoading: statsLoading } = useQuery({
    queryKey: ['farmer-stats'],
    queryFn: async () => {
      try {
        const response = await apiClient.get('/api/farmer/stats');
        const data = await response.json();
        return data;
      } catch (error) {
        const errorMessage = handleAPIError(error);
        const errorStr = typeof errorMessage === 'string' ? errorMessage : (errorMessage as any).message || 'Failed to fetch stats';
        toast({
          title: "Error",
          description: errorStr,
          variant: "destructive",
        });
        throw error;
      }
    },
    staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
    retry: 1,
    retryDelay: 1000,
  });

  // Fetch upcoming tasks
  const { data: tasks = [] } = useQuery({
    queryKey: ['farmer-tasks'],
    queryFn: async () => {
      try {
        const response = await apiClient.get('/api/farmer/tasks?limit=5');
        const data = await response.json();
        return data;
      } catch (error) {
        const errorMessage = handleAPIError(error);
        const errorStr = typeof errorMessage === 'string' ? errorMessage : (errorMessage as any).message || 'Failed to fetch tasks';
        toast({
          title: "Error",
          description: errorStr,
          variant: "destructive",
        });
        throw error;
      }
    },
    staleTime: 3 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
    retry: 1,
  });

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good Morning';
    if (hour < 17) return 'Good Afternoon';
    return 'Good Evening';
  };

  const getDaysRemaining = (harvest: string | null): number | null => {
    if (!harvest) return null;
    const diff = new Date(harvest).getTime() - Date.now();
    return Math.ceil(diff / (1000 * 60 * 60 * 24));
  };

  if (statsLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
        <span className="ml-2">Loading your farm data...</span>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Welcome Header */}
      <div className="mb-8 p-6 bg-green-50 border-l-4 border-green-500 rounded-lg">
        <div className="flex items-center gap-2">
          <LayoutDashboard className="h-8 w-8 text-green-600" />
          <h1 className="text-3xl font-bold tracking-tight text-green-900">
            DASHBOARD OVERVIEW
          </h1>
        </div>
        <h2 className="text-2xl font-semibold text-green-800 mb-2 mt-2">
          {getGreeting()}, {user?.name || 'Farmer'} 🌾
        </h2>
        <p className="text-muted-foreground flex items-center gap-2">
          <MapPin className="h-4 w-4" />
          {stats?.location ? `Farm in ${stats.location}` : "Here's what's happening on your farm today."}
          {stats?.farmSize && ` • ${stats.farmSize} acres`}
          {stats?.farmType && ` • ${stats.farmType}`}
        </p>
      </div>

      {/* Main Stats Grid */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <StatCard 
          title="Total Farm Area" 
          value={stats?.totalArea ? `${stats.totalArea.toFixed(1)} acres` : stats?.farmSize || 'Not set'} 
          description={`${stats?.totalCrops || 0} crops tracked`}
          icon={Sprout}
          color="primary"
        />
        <StatCard 
          title="Crop Status" 
          value={`${stats?.growingCrops || 0} Growing`}
          description={`${stats?.harvestedCrops || 0} Harvested`}
          icon={Leaf}
          color="secondary"
        />
        <StatCard 
          title="Expected Revenue" 
          value={stats?.totalRevenue ? `₹${stats.totalRevenue.toLocaleString()}` : 'Not set'} 
          description={`Yield: ${stats?.expectedYield || 0} Tons`}
          icon={DollarSign}
          color="accent"
        />
        <StatCard 
          title="Soil Condition" 
          value={stats?.soilMoisture ? `${stats.soilMoisture}%` : 'Not recorded'} 
          description={stats?.soilMoisture ? (stats.soilMoisture > 60 ? "🟢 Optimal" : stats.soilMoisture > 30 ? "🟡 Moderate" : "🔴 Low - water needed") : "Update soil data"}
          icon={Droplets}
        />
      </div>

      {/* Marketplace Quick Access */}
      <div>
        <h3 className="text-xl font-semibold mb-4">Marketplace</h3>
        <div className="grid md:grid-cols-2 gap-4">
          <Link href="/dashboard/farmer/orders">
            <Card className="hover:shadow-lg transition-shadow cursor-pointer h-full">
              <CardContent className="pt-6">
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-blue-100 dark:bg-blue-900 rounded-lg">
                    <PackageOpen className="h-6 w-6 text-blue-600 dark:text-blue-400" />
                  </div>
                  <div className="flex-1">
                    <h3 className="font-semibold text-lg">Manage Orders</h3>
                    <p className="text-sm text-muted-foreground">View and approve distributor orders</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </Link>

          <Card className="bg-muted/50">
            <CardContent className="pt-6">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-gray-100 dark:bg-gray-800 rounded-lg">
                  <ShoppingBag className="h-6 w-6 text-gray-600 dark:text-gray-400" />
                </div>
                <div className="flex-1">
                  <h3 className="font-semibold text-lg">Sell Products</h3>
                  <p className="text-sm text-muted-foreground">List your products for sale</p>
                  <Badge variant="secondary" className="mt-2">Coming Soon</Badge>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Quick Overview Grid */}
      <div className="grid gap-6 md:grid-cols-2">
        {/* Active Crops Overview */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div className="flex items-center gap-2">
              <Sprout className="h-5 w-5" />
              <CardTitle className="text-lg">Active Crops</CardTitle>
            </div>
            <Button variant="outline" size="sm">
              <Plus className="h-4 w-4 mr-2" />
              Add Crop
            </Button>
          </CardHeader>
          <CardContent>
            {stats?.crops && stats.crops.length > 0 ? (
              <div className="space-y-3">
                {stats.crops.slice(0, 4).map((crop: any) => {
                  const daysRemaining = getDaysRemaining(crop.expectedHarvest);
                  return (
                    <div key={crop.id} className="flex items-center justify-between p-3 bg-muted/30 rounded-lg">
                      <div className="flex-1">
                        <h4 className="font-medium">{crop.name}</h4>
                        <p className="text-xs text-muted-foreground">{crop.area.toFixed(1)} acres</p>
                      </div>
                      <div className="text-right">
                        <Badge variant="outline" className="text-xs">
                          {crop.status}
                        </Badge>
                        {daysRemaining && daysRemaining > 0 && (
                          <p className="text-xs text-muted-foreground mt-1">
                            {daysRemaining} days
                          </p>
                        )}
                      </div>
                    </div>
                  );
                })}
                {stats.crops.length > 4 && (
                  <Button variant="link" size="sm" className="w-full">
                    View all {stats.crops.length} crops →
                  </Button>
                )}
              </div>
            ) : (
              <div className="text-center py-8 text-muted-foreground">
                <Sprout className="h-12 w-12 mx-auto mb-2 opacity-50" />
                <p>No crops added yet</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Upcoming Tasks */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div className="flex items-center gap-2">
              <Calendar className="h-5 w-5" />
              <CardTitle className="text-lg">Upcoming Tasks</CardTitle>
            </div>
            <Button variant="outline" size="sm">
              <Plus className="h-4 w-4 mr-2" />
              Add Task
            </Button>
          </CardHeader>
          <CardContent>
            {tasks && tasks.length > 0 ? (
              <div className="space-y-3">
                {tasks.map((task: any) => (
                  <div key={task.id} className="flex items-start gap-3 p-3 bg-muted/30 rounded-lg">
                    <Calendar className="h-4 w-4 mt-0.5 text-muted-foreground" />
                    <div className="flex-1">
                      <p className="font-medium text-sm">{task.task}</p>
                      <p className="text-xs text-muted-foreground">
                        {new Date(task.date).toLocaleDateString()}
                      </p>
                    </div>
                    <Badge variant={task.status === 'completed' ? 'default' : 'outline'} className="text-xs">
                      {task.status}
                    </Badge>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8 text-muted-foreground">
                <Calendar className="h-12 w-12 mx-auto mb-2 opacity-50" />
                <p>No tasks scheduled</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Weather Widget */}
      <div className="grid gap-6 md:grid-cols-3">
        <div className="md:col-span-2">
          <WeatherWidget />
        </div>
        
        {/* Farm Health Summary */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Leaf className="h-5 w-5" />
              <CardTitle className="text-lg">Farm Health</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <div className="flex justify-between items-center mb-2">
                <span className="text-sm">Soil Moisture</span>
                <span className="text-sm font-semibold">{stats?.soilMoisture || 0}%</span>
              </div>
              <Progress value={stats?.soilMoisture || 0} className="h-2" />
            </div>
            <div>
              <div className="flex justify-between items-center mb-2">
                <span className="text-sm">Crop Health</span>
                <span className={`text-sm font-semibold ${(stats?.cropHealth || 0) >= 70 ? 'text-green-600' : (stats?.cropHealth || 0) >= 40 ? 'text-yellow-600' : 'text-red-600'}`}>
                  {(stats?.cropHealth || 0) >= 70 ? 'Good' : (stats?.cropHealth || 0) >= 40 ? 'Fair' : stats?.totalCrops ? 'Needs Attention' : 'No Crops'}
                </span>
              </div>
              <Progress value={stats?.cropHealth || 0} className="h-2" />
            </div>
            <div>
              <div className="flex justify-between items-center mb-2">
                <span className="text-sm">Revenue Goal</span>
                <span className="text-sm font-semibold">{stats?.revenueProgress || 0}%</span>
              </div>
              <Progress value={stats?.revenueProgress || 0} className="h-2" />
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
