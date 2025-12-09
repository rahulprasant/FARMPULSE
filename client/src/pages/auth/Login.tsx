import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Sprout, Truck, ShoppingCart } from "lucide-react";
import { useLocation } from "wouter";

export default function Login() {
  const [_, setLocation] = useLocation();

  const handleLogin = (role: string) => {
    // Mock login redirect
    setLocation(`/dashboard/${role}`);
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-muted/30 p-4">
      <Card className="w-full max-w-md shadow-xl border-none">
        <CardHeader className="text-center space-y-1">
          <CardTitle className="text-2xl font-bold text-primary">Welcome Back</CardTitle>
          <CardDescription>
            Enter your credentials to access your dashboard
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="farmer" className="w-full">
            <TabsList className="grid w-full grid-cols-3 mb-8">
              <TabsTrigger value="farmer">Farmer</TabsTrigger>
              <TabsTrigger value="distributor">Distributor</TabsTrigger>
              <TabsTrigger value="consumer">Consumer</TabsTrigger>
            </TabsList>
            
            {["farmer", "distributor", "consumer"].map((role) => (
              <TabsContent key={role} value={role} className="space-y-4">
                <div className="flex justify-center mb-6">
                  <div className="h-16 w-16 bg-primary/10 rounded-full flex items-center justify-center text-primary">
                    {role === "farmer" && <Sprout className="h-8 w-8" />}
                    {role === "distributor" && <Truck className="h-8 w-8" />}
                    {role === "consumer" && <ShoppingCart className="h-8 w-8" />}
                  </div>
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor={`${role}-email`}>Email</Label>
                  <Input id={`${role}-email`} placeholder="m@example.com" type="email" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor={`${role}-password`}>Password</Label>
                  <Input id={`${role}-password`} type="password" />
                </div>
                
                <Button 
                  className="w-full mt-4 bg-primary hover:bg-primary/90"
                  onClick={() => handleLogin(role)}
                >
                  Login as {role.charAt(0).toUpperCase() + role.slice(1)}
                </Button>
                
                <div className="text-center text-sm text-muted-foreground mt-4">
                  <a href="#" className="hover:text-primary hover:underline">Forgot password?</a>
                </div>
              </TabsContent>
            ))}
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
}
