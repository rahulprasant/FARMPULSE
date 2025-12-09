import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";
import Home from "@/pages/Home";
import Login from "@/pages/auth/Login";
import FarmerDashboard from "@/pages/dashboard/FarmerDashboard";
import DistributorDashboard from "@/pages/dashboard/DistributorDashboard";
import ConsumerDashboard from "@/pages/dashboard/ConsumerDashboard";

function Router() {
  return (
    <Switch>
      <Route path="/" component={Home} />
      <Route path="/login" component={Login} />
      
      {/* Dashboard Routes */}
      <Route path="/dashboard/farmer" component={FarmerDashboard} />
      <Route path="/dashboard/farmer/:subpage" component={FarmerDashboard} />
      
      <Route path="/dashboard/distributor" component={DistributorDashboard} />
      <Route path="/dashboard/distributor/:subpage" component={DistributorDashboard} />
      
      <Route path="/dashboard/consumer" component={ConsumerDashboard} />
      <Route path="/dashboard/consumer/:subpage" component={ConsumerDashboard} />
      
      {/* Fallback to 404 */}
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Router />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
