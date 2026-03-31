import { useEffect, lazy, Suspense } from "react";
import { useRoute } from "wouter";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import ActivityAnalysis from "@/components/dashboard/ActivityAnalysis";
import UserProfile from "@/components/dashboard/UserProfile";
import { Marketplace } from "@/components/dashboard/Marketplace";
import { activityTracker } from "@/lib/activityTracker";
import { Loader2 } from "lucide-react";
import { useAuth } from "@/lib/AuthContext";

const MyOrders = lazy(() => import("@/pages/consumer/MyOrders"));
const ShopProducts = lazy(() => import("@/pages/consumer/ShopProducts"));

export default function ConsumerDashboard() {
  const [, params] = useRoute("/dashboard/consumer/:subpage");
  const subpage = params?.subpage;
  const { user } = useAuth();

  useEffect(() => {
    activityTracker.setAuthenticated(true);
    activityTracker.pageView(`consumer-dashboard${subpage ? `-${subpage}` : ""}`);
  }, [subpage]);

  if (subpage === "orders") {
    return (
      <DashboardLayout role="consumer">
        <Suspense fallback={
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        }>
          <MyOrders />
        </Suspense>
      </DashboardLayout>
    );
  }

  if (subpage === "shop") {
    return (
      <DashboardLayout role="consumer">
        <Suspense fallback={
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        }>
          <ShopProducts />
        </Suspense>
      </DashboardLayout>
    );
  }

  if (subpage === "trends") {
    return (
      <DashboardLayout role="consumer">
        <Marketplace role="consumer" />
      </DashboardLayout>
    );
  }

  if (subpage === "ai-insights") {
    return (
      <DashboardLayout role="consumer">
        <ActivityAnalysis />
      </DashboardLayout>
    );
  }

  if (subpage === "profile") {
    return (
      <DashboardLayout role="consumer">
        <UserProfile />
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout role="consumer">
      <Marketplace role="consumer" />
    </DashboardLayout>
  );
}
