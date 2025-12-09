import { Link, useLocation } from "wouter";
import { cn } from "@/lib/utils";
import { 
  LayoutDashboard, 
  Sprout, 
  ShoppingCart, 
  TrendingUp, 
  Users, 
  Settings, 
  LogOut,
  Truck,
  Store
} from "lucide-react";

interface SidebarProps {
  role: "farmer" | "distributor" | "consumer";
}

export function Sidebar({ role }: SidebarProps) {
  const [location] = useLocation();

  const links = {
    farmer: [
      { href: "/dashboard/farmer", label: "Overview", icon: LayoutDashboard },
      { href: "/dashboard/farmer/crops", label: "My Crops", icon: Sprout },
      { href: "/dashboard/farmer/market", label: "Market Prices", icon: TrendingUp },
      { href: "/dashboard/farmer/weather", label: "Weather", icon: Sprout }, // Using Sprout as placeholder for specialized weather
    ],
    distributor: [
      { href: "/dashboard/distributor", label: "Overview", icon: LayoutDashboard },
      { href: "/dashboard/distributor/inventory", label: "Inventory", icon: Store },
      { href: "/dashboard/distributor/orders", label: "Orders", icon: Truck },
      { href: "/dashboard/distributor/analytics", label: "Analytics", icon: TrendingUp },
    ],
    consumer: [
      { href: "/dashboard/consumer", label: "Marketplace", icon: ShoppingCart },
      { href: "/dashboard/consumer/trends", label: "Trends", icon: TrendingUp },
      { href: "/dashboard/consumer/orders", label: "My Orders", icon: ShoppingCart },
    ]
  };

  const currentLinks = links[role];

  return (
    <div className="h-screen w-64 bg-sidebar border-r border-sidebar-border flex flex-col fixed left-0 top-0 text-sidebar-foreground">
      <div className="p-6 border-b border-sidebar-border">
        <h1 className="text-2xl font-bold tracking-tight text-primary-foreground flex items-center gap-2">
          <Sprout className="h-8 w-8 text-primary" />
          <span className="text-white">AgriConnect</span>
        </h1>
        <p className="text-xs text-sidebar-foreground/60 mt-1 uppercase tracking-wider font-medium pl-10">
          {role} Portal
        </p>
      </div>

      <nav className="flex-1 p-4 space-y-2">
        {currentLinks.map((link) => {
          const Icon = link.icon;
          const isActive = location === link.href;
          
          return (
            <Link key={link.href} href={link.href}>
              <a className={cn(
                "flex items-center gap-3 px-4 py-3 rounded-lg transition-all duration-200 group",
                isActive 
                  ? "bg-primary text-white shadow-md shadow-primary/20 translate-x-1" 
                  : "hover:bg-white/5 hover:text-white text-sidebar-foreground/80 hover:translate-x-1"
              )}>
                <Icon className={cn("h-5 w-5", isActive ? "text-white" : "text-sidebar-foreground/60 group-hover:text-white")} />
                <span className="font-medium">{link.label}</span>
              </a>
            </Link>
          );
        })}
      </nav>

      <div className="p-4 border-t border-sidebar-border">
        <Link href="/">
          <a className="flex items-center gap-3 px-4 py-3 rounded-lg text-red-400 hover:bg-red-500/10 hover:text-red-300 transition-colors">
            <LogOut className="h-5 w-5" />
            <span className="font-medium">Logout</span>
          </a>
        </Link>
      </div>
    </div>
  );
}
