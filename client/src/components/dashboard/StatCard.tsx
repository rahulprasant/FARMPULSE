import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { LucideIcon } from "lucide-react";

interface StatCardProps {
  title: string;
  value: string;
  trend?: string;
  trendUp?: boolean;
  icon: LucideIcon;
  description?: string;
  color?: "primary" | "secondary" | "accent" | "default";
}

export function StatCard({ 
  title, 
  value, 
  trend, 
  trendUp, 
  icon: Icon, 
  description,
  color = "default"
}: StatCardProps) {
  
  const colorStyles = {
    default: "bg-white text-card-foreground",
    primary: "bg-primary text-primary-foreground",
    secondary: "bg-secondary text-secondary-foreground",
    accent: "bg-accent text-accent-foreground",
  };

  const iconStyles = {
    default: "bg-primary/10 text-primary",
    primary: "bg-white/20 text-white",
    secondary: "bg-white/20 text-white",
    accent: "bg-primary/10 text-primary",
  };

  return (
    <Card className={cn("border-none shadow-sm hover:shadow-md transition-shadow", colorStyles[color])}>
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="text-sm font-medium opacity-90">
          {title}
        </CardTitle>
        <div className={cn("p-2 rounded-lg", iconStyles[color])}>
          <Icon className="h-4 w-4" />
        </div>
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold">{value}</div>
        {(trend || description) && (
          <p className={cn("text-xs mt-1 opacity-70 flex items-center gap-1", 
            color === "default" ? "text-muted-foreground" : "text-current"
          )}>
            {trend && (
              <span className={cn("font-medium", 
                trendUp ? "text-green-600" : "text-red-500",
                color !== "default" && "text-white"
              )}>
                {trend}
              </span>
            )}
            {description}
          </p>
        )}
      </CardContent>
    </Card>
  );
}
