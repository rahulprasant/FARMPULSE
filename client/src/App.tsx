import { Switch, Route, Router } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider, ProtectedRoute } from "@/lib/AuthContext";
import NotFound from "@/pages/not-found";
import Home from "@/pages/Home";
import Login from "@/pages/auth/Login";
import FarmerAuth from "@/pages/auth/FarmerAuth";
import DistributorAuth from "@/pages/auth/DistributorAuth";
import ConsumerAuth from "@/pages/auth/ConsumerAuth";
import FarmerDashboard from "@/pages/dashboard/FarmerDashboard";
import DistributorDashboard from "@/pages/dashboard/DistributorDashboard";
import ConsumerDashboard from "@/pages/dashboard/ConsumerDashboard";
import PlacesPage from "@/pages/Places";
import FarmerMarketplace from "@/pages/marketplace/FarmerMarketplace";
import FarmerOrderManagement from "@/pages/marketplace/FarmerOrderManagement";
import FarmerOrders from "@/pages/farmer/FarmerOrders";
import DistributorInventory from "@/pages/marketplace/DistributorInventory";
import DistributorInventoryPage from "@/pages/distributor/DistributorInventory";
import ConsumerMarketplace from "@/pages/marketplace/ConsumerMarketplace";
import DistributorConsumerOrders from "@/pages/marketplace/DistributorConsumerOrders";
import DistributorConsumerOrdersPage from "@/pages/distributor/DistributorConsumerOrders";
import ConsumerMyOrders from "@/pages/consumer/MyOrders";
import SupportPage from "@/pages/Support";

function AppRoutes() {
  return (
    <Switch>
      <Route path="/">
        <Home />
      </Route>
      <Route path="/places">
        <PlacesPage />
      </Route>
      
      {/* Role-specific Auth Routes */}
      <Route path="/login/farmer">
        <FarmerAuth />
      </Route>
      <Route path="/login/distributor">
        <DistributorAuth />
      </Route>
      <Route path="/login/consumer">
        <ConsumerAuth />
      </Route>
      
      <Route path="/login">
        <Login />
      </Route>
      
      {/* Marketplace Routes */}
      <Route path="/marketplace/farmer">
        <ProtectedRoute requiredRole="distributor">
          <FarmerMarketplace />
        </ProtectedRoute>
      </Route>
      
      <Route path="/farmer/orders">
        <ProtectedRoute requiredRole="farmer">
          <FarmerOrders />
        </ProtectedRoute>
      </Route>

      <Route path="/marketplace/inventory">
        <ProtectedRoute requiredRole="distributor">
          <DistributorInventory />
        </ProtectedRoute>
      </Route>
      
      <Route path="/distributor/inventory">
        <ProtectedRoute requiredRole="distributor">
          <DistributorInventoryPage />
        </ProtectedRoute>
      </Route>
      
      <Route path="/marketplace/consumer">
        <ProtectedRoute requiredRole="consumer">
          <ConsumerMarketplace />
        </ProtectedRoute>
      </Route>
      
      <Route path="/consumer/my-orders">
        <ProtectedRoute requiredRole="consumer">
          <ConsumerMyOrders />
        </ProtectedRoute>
      </Route>

      {/* Global Support page (uses dashboard layout & floating widgets) */}
      <Route path="/support">
        <ProtectedRoute>
          <SupportPage />
        </ProtectedRoute>
      </Route>
      
      <Route path="/marketplace/consumer-orders">
        <ProtectedRoute requiredRole="distributor">
          <DistributorConsumerOrders />
        </ProtectedRoute>
      </Route>
      
      <Route path="/distributor/consumer-orders">
        <ProtectedRoute requiredRole="distributor">
          <DistributorConsumerOrdersPage />
        </ProtectedRoute>
      </Route>
      
      {/* Protected Dashboard Routes */}
      <Route path="/dashboard/farmer/:rest*">
        <ProtectedRoute requiredRole="farmer">
          <FarmerDashboard />
        </ProtectedRoute>
      </Route>
      <Route path="/dashboard/farmer">
        <ProtectedRoute requiredRole="farmer">
          <FarmerDashboard />
        </ProtectedRoute>
      </Route>
      
      <Route path="/dashboard/distributor/:rest*">
        <ProtectedRoute requiredRole="distributor">
          <DistributorDashboard />
        </ProtectedRoute>
      </Route>
      <Route path="/dashboard/distributor">
        <ProtectedRoute requiredRole="distributor">
          <DistributorDashboard />
        </ProtectedRoute>
      </Route>
      
      <Route path="/dashboard/consumer/:rest*">
        <ProtectedRoute requiredRole="consumer">
          <ConsumerDashboard />
        </ProtectedRoute>
      </Route>
      <Route path="/dashboard/consumer">
        <ProtectedRoute requiredRole="consumer">
          <ConsumerDashboard />
        </ProtectedRoute>
      </Route>
      
      {/* Fallback to 404 */}
      <Route>
        <NotFound />
      </Route>
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <TooltipProvider>
          <Toaster />
          <Router>
            <AppRoutes />
          </Router>
        </TooltipProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}

export default App;
