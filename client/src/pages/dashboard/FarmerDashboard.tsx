import { useEffect, lazy, Suspense, type ReactNode } from "react";
import { useRoute, useLocation } from "wouter";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { FarmerOverview } from "@/components/dashboard/FarmerOverview";
import UserProfile from "@/components/dashboard/UserProfile";
import { Loader2 } from "lucide-react";
import { activityTracker } from "@/lib/activityTracker";
import { useAuth } from "@/lib/AuthContext";

const FarmerCrops = lazy(() =>
  import("@/components/dashboard/FarmerCrops").then((mod) => ({ default: mod.FarmerCrops })),
);
const FarmerMarketPrices = lazy(() =>
  import("@/components/dashboard/FarmerMarketPrices").then((mod) => ({ default: mod.FarmerMarketPrices })),
);
const FarmerWeather = lazy(() =>
  import("@/components/dashboard/FarmerWeather").then((mod) => ({ default: mod.FarmerWeather })),
);
const FarmerAIInsights = lazy(() =>
  import("@/components/dashboard/FarmerAIInsights").then((mod) => ({ default: mod.FarmerAIInsights })),
);
const FarmerSellProducts = lazy(() =>
  import("@/components/dashboard/FarmerSellProducts")
);
const FarmerOrders = lazy(() =>
  import("@/pages/farmer/FarmerOrders")
);
const FarmerConsumerOrders = lazy(() =>
  import("@/pages/farmer/FarmerConsumerOrders")
);
const FarmerPayments = lazy(() =>
  import("@/pages/farmer/FarmerPayments")
);
const MyPlace = lazy(() =>
  import("@/components/dashboard/MyPlace").then((mod) => ({ default: mod.MyPlace })),
);

const ModuleFallback = () => (
  <div className="flex items-center justify-center min-h-[240px]">
    <Loader2 className="h-10 w-10 animate-spin text-primary" />
    <span className="ml-2 text-muted-foreground">Loading module...</span>
  </div>
);

const ModuleSuspense = ({ children }: { children: ReactNode }) => (
  <Suspense fallback={<ModuleFallback />}>{children}</Suspense>
);

export default function FarmerDashboard() {
  const [location] = useLocation();
  const [, setLocation] = useLocation();
  
  // Extract subpage from URL path
  const subpage = location.split('/').filter(Boolean)[2]; // /dashboard/farmer/crops -> crops
  
  const { user, isLoading: authLoading } = useAuth();

  console.log('[FarmerDashboard] location:', location, 'subpage:', subpage, 'user:', user?.name);

  // Track page views
  useEffect(() => {
    activityTracker.setAuthenticated(true);
    activityTracker.pageView(`farmer-dashboard${subpage ? `-${subpage}` : ''}`);
  }, [subpage]);

  // Hard-redirect any legacy My Fields URL to the main dashboard
  useEffect(() => {
    if (subpage === "fields") {
      setLocation("/dashboard/farmer");
    }
  }, [subpage, setLocation]);

  // Show loading while checking authentication
  if (authLoading) {
    return (
      <DashboardLayout role="farmer">
        <div className="flex items-center justify-center min-h-screen">
          <div className="text-center">
            <Loader2 className="h-12 w-12 animate-spin mx-auto mb-4 text-primary" />
            <p className="text-muted-foreground">Loading your dashboard...</p>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  // Render Crops page
  if (subpage === "crops") {
    return (
      <DashboardLayout role="farmer">
        <ModuleSuspense>
          <FarmerCrops />
        </ModuleSuspense>
      </DashboardLayout>
    );
  }

  // Render Selling page
  if (subpage === "sell") {
    return (
      <DashboardLayout role="farmer">
        <ModuleSuspense>
          <FarmerSellProducts />
        </ModuleSuspense>
      </DashboardLayout>
    );
  }

  // Render Orders page (from distributors buying farmer listings)
  if (subpage === "orders") {
    return (
      <DashboardLayout role="farmer">
        <ModuleSuspense>
          <FarmerOrders />
        </ModuleSuspense>
      </DashboardLayout>
    );
  }

  // Render Consumer Orders page (direct orders from consumers)
  if (subpage === "consumer-orders") {
    return (
      <DashboardLayout role="farmer">
        <ModuleSuspense>
          <FarmerConsumerOrders />
        </ModuleSuspense>
      </DashboardLayout>
    );
  }

  // Render Payments page
  if (subpage === "payments") {
    return (
      <DashboardLayout role="farmer">
        <ModuleSuspense>
          <FarmerPayments />
        </ModuleSuspense>
      </DashboardLayout>
    );
  }

  // Render Market Prices page
  if (subpage === "market") {
    return (
      <DashboardLayout role="farmer">
        <ModuleSuspense>
          <FarmerMarketPrices />
        </ModuleSuspense>
      </DashboardLayout>
    );
  }

  // Render Weather page
  if (subpage === "weather") {
    return (
      <DashboardLayout role="farmer">
        <ModuleSuspense>
          <FarmerWeather />
        </ModuleSuspense>
      </DashboardLayout>
    );
  }

  // Render AI Insights page
  if (subpage === "ai-insights") {
    return (
      <DashboardLayout role="farmer">
        <ModuleSuspense>
          <FarmerAIInsights />
        </ModuleSuspense>
      </DashboardLayout>
    );
  }

  // Render Profile page
  if (subpage === "profile") {
    return (
      <DashboardLayout role="farmer">
        <UserProfile />
      </DashboardLayout>
    );
  }

  // Render My Place page
  if (subpage === "place") {
    return (
      <DashboardLayout role="farmer">
        <ModuleSuspense>
          <MyPlace />
        </ModuleSuspense>
      </DashboardLayout>
    );
  }

  // Default: Render Overview page
  return (
    <DashboardLayout role="farmer">
      <FarmerOverview />
    </DashboardLayout>
  );
}
