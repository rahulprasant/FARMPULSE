import { Link, useLocation } from "wouter";
import { cn } from "@/lib/utils";
import { useAuth } from "@/lib/AuthContext";
import { useState } from "react";
import { 
  LayoutDashboard, 
  Sprout, 
  ShoppingCart, 
  TrendingUp, 
  LogOut,
  Truck,
  Store,
  Brain,
  User,
  Cloud,
  MapPin,
  ClipboardList,
  Package,
  Users,
  ChevronDown,
  ChevronRight,
  CreditCard
} from "lucide-react";

interface SidebarProps {
  role: "farmer" | "distributor" | "consumer";
}

export function Sidebar({ role }: SidebarProps) {
  const [location, setLocation] = useLocation();
  const { logout } = useAuth();
  const [expandedMenus, setExpandedMenus] = useState<Record<string, boolean>>({
    marketplace: true // Default expanded for marketplace
  });

  const toggleMenu = (menuKey: string) => {
    setExpandedMenus(prev => ({
      ...prev,
      [menuKey]: !prev[menuKey]
    }));
  };

  const handleLogout = async () => {
    await logout();
    setLocation("/");
  };

  const handleNavigation = (href: string, label: string) => {
    // Track navigation for analytics
    console.log(`Navigating to ${label}`);
    setLocation(href);
  };

  const links = {
    farmer: [
      { href: "/dashboard/farmer", label: "Overview", icon: LayoutDashboard, description: "Farm overview and quick stats" },
      { href: "/dashboard/farmer/crops", label: "My Crops", icon: Sprout, description: "Manage your crops" },
      { href: "/dashboard/farmer/sell", label: "Sell Products", icon: Store, description: "List produce for sale" },
      { href: "/dashboard/farmer/orders", label: "Orders", icon: ClipboardList, description: "Manage distributor orders" },
      { href: "/dashboard/farmer/consumer-orders", label: "Consumer Orders", icon: ShoppingCart, description: "Orders from consumers" },
      { href: "/dashboard/farmer/payments", label: "Payments", icon: CreditCard, description: "Payment settings & history" },
      { href: "/dashboard/farmer/market", label: "Market Prices", icon: TrendingUp, description: "Real-time market prices" },
      { href: "/dashboard/farmer/weather", label: "Weather", icon: Cloud, description: "Weather forecast" },
      { href: "/dashboard/farmer/place", label: "My Place", icon: MapPin, description: "Your location and farm map" },
      { href: "/dashboard/farmer/ai-insights", label: "AI Insights", icon: Brain, description: "AI-powered insights" },
      { href: "/dashboard/farmer/profile", label: "My Profile", icon: User, description: "Manage your profile" },
      { href: "/support", label: "Support", icon: Users, description: "Chat & support tickets" },
    ],
    distributor: [
      { href: "/dashboard/distributor", label: "Overview", icon: LayoutDashboard, description: "Distribution overview" },
      { href: "/dashboard/distributor/add-products", label: "Add Products", icon: Store, description: "Publish products from inventory" },
      { href: "/dashboard/distributor/orders", label: "Orders", icon: ClipboardList, description: "Consumer orders" },
      { href: "/dashboard/distributor/inventory", label: "My Inventory", icon: Package, description: "Manage stock" },
      { href: "/dashboard/distributor/farmers-marketplace", label: "Farmers Marketplace", icon: ShoppingCart, description: "Buy from farmers" },
      { href: "/dashboard/distributor/my-orders", label: "My Orders", icon: Truck, description: "Track farmer orders" },
      { href: "/dashboard/distributor/analytics", label: "Analytics", icon: TrendingUp, description: "Sales & insights" },
      { href: "/dashboard/distributor/ai-insights", label: "AI Insights", icon: Brain, description: "AI recommendations" },
      { href: "/dashboard/distributor/profile", label: "My Profile", icon: User, description: "Account settings" },
      { href: "/support", label: "Support", icon: Users, description: "Chat & support tickets" },
    ],
    consumer: [
      { href: "/dashboard/consumer", label: "Farmer Marketplace", icon: ShoppingCart, description: "Buy from farmers" },
      { href: "/dashboard/consumer/shop", label: "Shop Products", icon: Store, description: "Buy from distributors" },
      { href: "/dashboard/consumer/trends", label: "Trends", icon: TrendingUp, description: "Market trends" },
      { href: "/dashboard/consumer/orders", label: "My Orders & Pay", icon: CreditCard, description: "Orders & Payment" },
      { href: "/dashboard/consumer/ai-insights", label: "AI Insights", icon: Brain, description: "AI-powered insights" },
      { href: "/dashboard/consumer/profile", label: "My Profile", icon: User, description: "Manage your profile" },
      { href: "/support", label: "Support", icon: Users, description: "Chat & support tickets" },
    ]
  };

  const currentLinks = links[role];

  return (
    <div className="h-screen w-64 bg-sidebar border-r border-sidebar-border flex flex-col fixed left-0 top-0 text-sidebar-foreground">
      <div className="p-6 border-b border-sidebar-border">
        <h1 className="text-2xl font-bold tracking-tight text-primary-foreground flex items-center gap-2">
          <Sprout className="h-8 w-8 text-primary" />
          <span className="text-white">FARMPULSE</span>
        </h1>
        <p className="text-xs text-sidebar-foreground/60 mt-1 uppercase tracking-wider font-medium pl-10">
          {role} Portal
        </p>
      </div>

      <nav className="flex-1 p-4 space-y-2 overflow-y-auto">
        {currentLinks.map((link: any, index) => {
          const Icon = link.icon;
          
          // Handle parent menu with sub-items
          if (link.isParent && link.subItems) {
            const isExpanded = expandedMenus[link.label.toLowerCase()];
            const hasActiveChild = link.subItems.some((sub: any) => location === sub.href);
            
            return (
              <div key={index}>
                <button
                  onClick={() => toggleMenu(link.label.toLowerCase())}
                  className={cn(
                    "flex items-center gap-3 px-4 py-3 rounded-lg transition-all duration-200 group w-full",
                    hasActiveChild
                      ? "bg-primary/20 text-white"
                      : "hover:bg-white/5 hover:text-white text-sidebar-foreground/80"
                  )}
                >
                  <Icon className={cn("h-5 w-5 flex-shrink-0", hasActiveChild ? "text-white" : "text-sidebar-foreground/60 group-hover:text-white")} />
                  <span className="font-medium whitespace-nowrap flex-1 text-left">{link.label}</span>
                  {isExpanded ? (
                    <ChevronDown className="h-4 w-4" />
                  ) : (
                    <ChevronRight className="h-4 w-4" />
                  )}
                </button>
                
                {isExpanded && (
                  <div className="ml-4 mt-1 space-y-1 border-l-2 border-sidebar-border/50 pl-2">
                    {link.subItems.map((subLink: any) => {
                      const SubIcon = subLink.icon;
                      const isActive = location === subLink.href;
                      
                      return (
                        <div key={subLink.href} className="relative group/nav">
                          <Link
                            href={subLink.href}
                            className={cn(
                              "flex items-center gap-3 px-3 py-2 rounded-lg transition-all duration-200 group w-full text-sm",
                              isActive
                                ? "bg-primary text-white shadow-md shadow-primary/20"
                                : "hover:bg-white/5 hover:text-white text-sidebar-foreground/70 hover:translate-x-1"
                            )}
                            onClick={() => handleNavigation(subLink.href, subLink.label)}
                          >
                            <SubIcon className={cn("h-4 w-4 flex-shrink-0", isActive ? "text-white" : "text-sidebar-foreground/50 group-hover:text-white")} />
                            <span className="font-medium whitespace-nowrap">{subLink.label}</span>
                          </Link>
                          
                          {subLink.description && !isActive && (
                            <div className="absolute left-full ml-2 px-3 py-2 bg-gray-900 text-white text-xs rounded-md opacity-0 group-hover/nav:opacity-100 pointer-events-none transition-opacity whitespace-nowrap z-50 top-1/2 -translate-y-1/2">
                              {subLink.description}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          }
          
          // Handle regular menu item
          const isActive = location === link.href;
          
          return (
            <div key={link.href} className="relative group/nav">
              <Link 
                href={link.href}
                className={cn(
                  "flex items-center gap-3 px-4 py-3 rounded-lg transition-all duration-200 group w-full",
                  isActive 
                    ? "bg-primary text-white shadow-md shadow-primary/20 translate-x-1" 
                    : "hover:bg-white/5 hover:text-white text-sidebar-foreground/80 hover:translate-x-1"
                )}
                onClick={() => handleNavigation(link.href, link.label)}
              >
                <Icon className={cn("h-5 w-5 flex-shrink-0", isActive ? "text-white" : "text-sidebar-foreground/60 group-hover:text-white")} />
                <span className="font-medium whitespace-nowrap">{link.label}</span>
              </Link>
              
              {/* Tooltip on hover */}
              {link.description && !isActive && (
                <div className="absolute left-full ml-2 px-3 py-2 bg-gray-900 text-white text-xs rounded-md opacity-0 group-hover/nav:opacity-100 pointer-events-none transition-opacity whitespace-nowrap z-50 top-1/2 -translate-y-1/2">
                  {link.description}
                </div>
              )}
            </div>
          );
        })}
      </nav>

      <div className="p-4 border-t border-sidebar-border">
        <button
          onClick={handleLogout}
          className="flex items-center gap-3 px-4 py-3 rounded-lg text-red-400 hover:bg-red-500/10 hover:text-red-300 transition-colors w-full"
        >
          <LogOut className="h-5 w-5" />
          <span className="font-medium">Logout</span>
        </button>
      </div>
    </div>
  );
}
