import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Sprout, Truck, ShoppingCart, Eye, EyeOff, AlertCircle, UserPlus } from "lucide-react";
import { useLocation, Link } from "wouter";
import { useAuth } from "@/lib/AuthContext";

export default function Login() {
  const [_, setLocation] = useLocation();
  const { login, isLoading: authLoading } = useAuth();
  const [activeRole, setActiveRole] = useState("farmer");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [errorCode, setErrorCode] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  
  // Form state
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError("");
    setErrorCode("");
    
    if (!email.trim() || !password) {
      setError("Please enter both email and password");
      setIsLoading(false);
      return;
    }
    
    const result = await login(email.trim().toLowerCase(), password);
    console.log('Login result:', result);
    
    if (result.success && result.user) {
      // Redirect to the user's dashboard based on their role
      console.log('Login successful, redirecting to:', `/dashboard/${result.user.role}`);
      // Navigate immediately - localStorage is already set by login()
      setLocation(`/dashboard/${result.user.role}`);
    } else {
      console.log('Login failed:', result.message);
      setError(result.message || 'Invalid email or password');
      setErrorCode((result as any).code || '');
      setIsLoading(false);
    }
  };

  const roleConfig = {
    farmer: {
      icon: Sprout,
      color: "text-green-600",
      bgColor: "bg-green-50",
      buttonColor: "bg-green-600 hover:bg-green-700",
      title: "Farmer Login",
      placeholder: "farmer@example.com"
    },
    distributor: {
      icon: Truck,
      color: "text-blue-600",
      bgColor: "bg-blue-50",
      buttonColor: "bg-blue-600 hover:bg-blue-700",
      title: "Distributor Login",
      placeholder: "distributor@example.com"
    },
    consumer: {
      icon: ShoppingCart,
      color: "text-orange-600",
      bgColor: "bg-orange-50",
      buttonColor: "bg-orange-600 hover:bg-orange-700",
      title: "Consumer Login",
      placeholder: "consumer@example.com"
    }
  };

  const config = roleConfig[activeRole as keyof typeof roleConfig];
  const Icon = config.icon;

  return (
    <div className="min-h-screen flex items-center justify-center bg-muted/30 p-4">
      <Card className="w-full max-w-md shadow-xl border-none">
        <CardHeader className="text-center space-y-1">
          <div className={`mx-auto h-16 w-16 ${config.bgColor} rounded-full flex items-center justify-center ${config.color} mb-4`}>
            <Icon className="h-8 w-8" />
          </div>
          <CardTitle className={`text-2xl font-bold ${config.color}`}>Welcome Back</CardTitle>
          <CardDescription>
            Enter your credentials to access your dashboard
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Tabs value={activeRole} onValueChange={(v) => { setActiveRole(v); setError(""); }} className="w-full">
            <TabsList className="grid w-full grid-cols-3 mb-8">
              <TabsTrigger value="farmer">Farmer</TabsTrigger>
              <TabsTrigger value="distributor">Distributor</TabsTrigger>
              <TabsTrigger value="consumer">Consumer</TabsTrigger>
            </TabsList>
            
            {["farmer", "distributor", "consumer"].map((role) => (
              <TabsContent key={role} value={role} className="space-y-4">
                <form onSubmit={handleLogin} className="space-y-4">
                  {error && (
                    <div className={`text-sm text-center p-3 rounded-lg border ${
                      errorCode === 'USER_NOT_FOUND' 
                        ? 'bg-amber-50 text-amber-700 border-amber-200' 
                        : 'bg-red-50 text-red-600 border-red-100'
                    }`}>
                      <div className="flex items-center justify-center gap-2 mb-1">
                        <AlertCircle className="h-4 w-4" />
                        <span className="font-medium">
                          {errorCode === 'USER_NOT_FOUND' ? 'Account Not Found' : 'Login Failed'}
                        </span>
                      </div>
                      <p>{error}</p>
                      {errorCode === 'USER_NOT_FOUND' && (
                        <Link href={`/login/${role}`} className="inline-flex items-center gap-1 mt-2 text-primary hover:underline font-medium">
                          <UserPlus className="h-4 w-4" />
                          Sign up as {role.charAt(0).toUpperCase() + role.slice(1)}
                        </Link>
                      )}
                    </div>
                  )}
                  
                  <div className="space-y-2">
                    <Label htmlFor={`${role}-email`}>Email</Label>
                    <Input 
                      id={`${role}-email`} 
                      placeholder={roleConfig[role as keyof typeof roleConfig].placeholder} 
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                      disabled={isLoading}
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor={`${role}-password`}>Password</Label>
                    <div className="relative">
                      <Input 
                        id={`${role}-password`} 
                        type={showPassword ? "text" : "password"}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                        disabled={isLoading}
                      />
                      <button
                        type="button"
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                        onClick={() => setShowPassword(!showPassword)}
                      >
                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>
                  
                  <Button 
                    type="submit"
                    className={`w-full mt-4 ${roleConfig[role as keyof typeof roleConfig].buttonColor}`}
                    disabled={isLoading || authLoading}
                  >
                    {isLoading ? "Logging in..." : `Login as ${role.charAt(0).toUpperCase() + role.slice(1)}`}
                  </Button>
                  
                  <div className="text-center text-sm text-muted-foreground mt-4 space-y-2">
                    <a href="#" className="hover:text-primary hover:underline block">Forgot password?</a>
                    <p>
                      Don't have an account?{" "}
                      <Link href={`/login/${role}?tab=signup`} className="text-primary hover:underline font-medium">Sign up here</Link>
                    </p>
                  </div>
                </form>
              </TabsContent>
            ))}
          </Tabs>
          
          <div className="mt-6 text-center">
            <Link href="/" className="text-sm text-muted-foreground hover:text-primary">← Back to Home</Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
