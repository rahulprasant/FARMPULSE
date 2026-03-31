import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { ShoppingCart, ArrowLeft, AlertCircle, LogIn, Mail, RefreshCw, Navigation, MapPin } from "lucide-react";
import { useLocation, Link } from "wouter";
import { activityTracker } from "@/lib/activityTracker";
import { useAuth } from "@/lib/AuthContext";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";

export default function ConsumerAuth() {
  const [location, setLocation] = useLocation();
  const { login, sendOTP, verifyOTP, resendOTP } = useAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [errorCode, setErrorCode] = useState("");
  const [activeTab, setActiveTab] = useState("login");
  
  // OTP verification state
  const [showOTPVerification, setShowOTPVerification] = useState(false);
  const [otpEmail, setOtpEmail] = useState("");
  const [otpCode, setOtpCode] = useState("");
  const [pendingPassword, setPendingPassword] = useState("");
  const [resendCooldown, setResendCooldown] = useState(0);
  const [successMessage, setSuccessMessage] = useState("");

  // Location state for signup
  const [signupLocation, setSignupLocation] = useState("");
  const [signupLocationLat, setSignupLocationLat] = useState<number | null>(null);
  const [signupLocationLng, setSignupLocationLng] = useState<number | null>(null);
  const [signupDelivery, setSignupDelivery] = useState("");
  const [signupDeliveryLat, setSignupDeliveryLat] = useState<number | null>(null);
  const [signupDeliveryLng, setSignupDeliveryLng] = useState<number | null>(null);
  const [gettingGPS, setGettingGPS] = useState<string | null>(null);

  const getGPSForField = (field: 'location' | 'delivery') => {
    if (!navigator.geolocation) return;
    setGettingGPS(field);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude, longitude } = pos.coords;
        // Reverse geocode
        try {
          const resp = await fetch(`https://nominatim.openstreetmap.org/reverse?lat=${latitude}&lon=${longitude}&format=json&addressdetails=1`);
          const data = await resp.json();
          const addr = data.display_name || `${latitude.toFixed(5)}, ${longitude.toFixed(5)}`;
          if (field === 'location') {
            setSignupLocation(addr);
            setSignupLocationLat(latitude);
            setSignupLocationLng(longitude);
          } else {
            setSignupDelivery(addr);
            setSignupDeliveryLat(latitude);
            setSignupDeliveryLng(longitude);
          }
        } catch {
          const fallback = `${latitude.toFixed(5)}, ${longitude.toFixed(5)}`;
          if (field === 'location') {
            setSignupLocation(fallback);
            setSignupLocationLat(latitude);
            setSignupLocationLng(longitude);
          } else {
            setSignupDelivery(fallback);
            setSignupDeliveryLat(latitude);
            setSignupDeliveryLng(longitude);
          }
        }
        setGettingGPS(null);
      },
      () => setGettingGPS(null),
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  // Check URL parameters to set initial tab
  useEffect(() => {
    const urlParams = new URLSearchParams(location.split('?')[1]);
    const tab = urlParams.get('tab');
    if (tab === 'signup') {
      setActiveTab('signup');
    }
  }, [location]);

  const handleLogin = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsLoading(true);
    setError("");
    setErrorCode("");
    
    const formData = new FormData(e.currentTarget);
    const email = (formData.get('email') as string).trim().toLowerCase();
    const password = formData.get('password') as string;
    
    if (!email || !password) {
      setError('Please enter both email and password');
      setIsLoading(false);
      return;
    }
    
    const result = await login(email, password);
    
    if (result.success && result.user) {
      if (result.user.role !== 'consumer') {
        setError(`This account is registered as a ${result.user.role}. Please use the ${result.user.role} login portal.`);
        setIsLoading(false);
        return;
      }
      activityTracker.setAuthenticated(true);
      activityTracker.login('consumer');
      // Navigate immediately - localStorage is already set
      setLocation("/dashboard/consumer");
    } else {
      setError(result.message || 'Login failed');
      setErrorCode((result as any).code || '');
      setIsLoading(false);
    }
  };

  const handleSignup = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsLoading(true);
    setError("");
    setErrorCode("");
    setSuccessMessage("");
    
    const formData = new FormData(e.currentTarget);
    
    if (formData.get('password') !== formData.get('confirm')) {
      setError('Passwords do not match');
      setIsLoading(false);
      return;
    }
    
    if ((formData.get('password') as string).length < 6) {
      setError('Password must be at least 6 characters long');
      setIsLoading(false);
      return;
    }

    const email = (formData.get('email') as string).trim().toLowerCase();
    const password = formData.get('password') as string;
    
    const result = await sendOTP({
      email,
      password,
      name: (formData.get('name') as string).trim(),
      role: 'consumer',
      phone: formData.get('phone') as string,
      location: signupLocation || (formData.get('location') as string),
      locationLat: signupLocationLat,
      locationLng: signupLocationLng,
      deliveryAddress: signupDelivery || (formData.get('deliveryAddress') as string),
      deliveryLat: signupDeliveryLat,
      deliveryLng: signupDeliveryLng,
    });
    
    if (result.success) {
      setOtpEmail(email);
      setPendingPassword(password);
      setShowOTPVerification(true);
      setSuccessMessage("OTP sent to your email address!");
      startResendCooldown();
    } else {
      setError(result.message || 'Failed to send OTP');
      setErrorCode((result as any).code || '');
    }
    setIsLoading(false);
  };

  const handleVerifyOTP = async () => {
    if (otpCode.length !== 6) {
      setError('Please enter the complete 6-digit OTP');
      return;
    }
    
    setIsLoading(true);
    setError("");
    setSuccessMessage("");
    
    const result = await verifyOTP(otpEmail, otpCode, pendingPassword);
    
    if (result.success) {
      activityTracker.setAuthenticated(true);
      activityTracker.login('consumer');
      // Navigate immediately - localStorage is already set
      setLocation("/dashboard/consumer");
    } else {
      setError(result.message || 'OTP verification failed');
      setErrorCode((result as any).code || '');
      setIsLoading(false);
    }
  };

  const handleResendOTP = async () => {
    if (resendCooldown > 0) return;
    
    setIsLoading(true);
    setError("");
    setSuccessMessage("");
    
    const result = await resendOTP(otpEmail);
    
    if (result.success) {
      setSuccessMessage("New OTP sent to your email!");
      startResendCooldown();
    } else {
      setError(result.message || 'Failed to resend OTP');
    }
    setIsLoading(false);
  };

  const startResendCooldown = () => {
    setResendCooldown(60);
    const interval = setInterval(() => {
      setResendCooldown(prev => {
        if (prev <= 1) {
          clearInterval(interval);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  };

  const handleBackToSignup = () => {
    setShowOTPVerification(false);
    setOtpCode("");
    setError("");
    setSuccessMessage("");
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-orange-50 to-amber-100 p-4">
      <div className="absolute top-4 left-4">
        <Link href="/">
          <Button variant="ghost" className="gap-2">
            <ArrowLeft className="h-4 w-4" /> Back to Home
          </Button>
        </Link>
      </div>

      <Card className="w-full max-w-md shadow-xl border-none">
        <CardHeader className="text-center space-y-4">
          <div className="mx-auto h-16 w-16 bg-orange-500/10 rounded-full flex items-center justify-center text-orange-600">
            <ShoppingCart className="h-8 w-8" />
          </div>
          <div>
            <CardTitle className="text-2xl font-bold text-orange-600">Consumer Portal</CardTitle>
            <CardDescription>
              Shop fresh produce directly from farms
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent>
          <Tabs value={activeTab} onValueChange={(v) => { setActiveTab(v); setError(""); setErrorCode(""); }} className="w-full">
            <TabsList className="grid w-full grid-cols-2 mb-6">
              <TabsTrigger value="login">Login</TabsTrigger>
              <TabsTrigger value="signup">Sign Up</TabsTrigger>
            </TabsList>
            
            <TabsContent value="login">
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
                      <button 
                        type="button"
                        onClick={() => setActiveTab("signup")}
                        className="inline-flex items-center gap-1 mt-2 text-orange-600 hover:underline font-medium"
                      >
                        <LogIn className="h-4 w-4" />
                        Create a new account
                      </button>
                    )}
                  </div>
                )}
                <div className="space-y-2">
                  <Label htmlFor="login-email">Email</Label>
                  <Input id="login-email" name="email" placeholder="consumer@example.com" type="email" required />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="login-password">Password</Label>
                  <Input id="login-password" name="password" type="password" required />
                </div>
                <Button type="submit" className="w-full bg-orange-600 hover:bg-orange-700" disabled={isLoading}>
                  {isLoading ? "Logging in..." : "Login"}
                </Button>
                <div className="text-center text-sm text-muted-foreground">
                  <a href="#" className="hover:text-orange-600 hover:underline">Forgot password?</a>
                </div>
              </form>
            </TabsContent>
            
            <TabsContent value="signup">
              {showOTPVerification ? (
                <div className="space-y-4">
                  <div className="text-center space-y-2">
                    <div className="mx-auto h-12 w-12 bg-orange-100 rounded-full flex items-center justify-center">
                      <Mail className="h-6 w-6 text-orange-600" />
                    </div>
                    <h3 className="text-lg font-semibold">Verify Your Email</h3>
                    <p className="text-sm text-muted-foreground">
                      We've sent a 6-digit code to<br />
                      <span className="font-medium text-foreground">{otpEmail}</span>
                    </p>
                  </div>

                  {successMessage && (
                    <div className="text-sm text-center p-3 rounded-lg border bg-green-50 text-green-700 border-green-200">
                      {successMessage}
                    </div>
                  )}

                  {error && (
                    <div className="text-sm text-center p-3 rounded-lg border bg-red-50 text-red-600 border-red-100">
                      <div className="flex items-center justify-center gap-2 mb-1">
                        <AlertCircle className="h-4 w-4" />
                        <span className="font-medium">Verification Failed</span>
                      </div>
                      <p>{error}</p>
                    </div>
                  )}

                  <div className="flex justify-center py-4">
                    <InputOTP
                      maxLength={6}
                      value={otpCode}
                      onChange={(value) => setOtpCode(value)}
                    >
                      <InputOTPGroup>
                        <InputOTPSlot index={0} />
                        <InputOTPSlot index={1} />
                        <InputOTPSlot index={2} />
                        <InputOTPSlot index={3} />
                        <InputOTPSlot index={4} />
                        <InputOTPSlot index={5} />
                      </InputOTPGroup>
                    </InputOTP>
                  </div>

                  <Button 
                    onClick={handleVerifyOTP} 
                    className="w-full bg-orange-600 hover:bg-orange-700" 
                    disabled={isLoading || otpCode.length !== 6}
                  >
                    {isLoading ? "Verifying..." : "Verify & Create Account"}
                  </Button>

                  <div className="flex items-center justify-center gap-2 text-sm">
                    <span className="text-muted-foreground">Didn't receive the code?</span>
                    <button
                      type="button"
                      onClick={handleResendOTP}
                      disabled={resendCooldown > 0 || isLoading}
                      className={`inline-flex items-center gap-1 font-medium ${
                        resendCooldown > 0 ? 'text-muted-foreground' : 'text-orange-600 hover:underline'
                      }`}
                    >
                      <RefreshCw className={`h-3 w-3 ${isLoading ? 'animate-spin' : ''}`} />
                      {resendCooldown > 0 ? `Resend in ${resendCooldown}s` : 'Resend OTP'}
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={handleBackToSignup}
                    className="w-full text-sm text-muted-foreground hover:text-foreground hover:underline"
                  >
                    ← Back to signup form
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSignup} className="space-y-4">
                  {error && (
                    <div className={`text-sm text-center p-3 rounded-lg border ${
                      errorCode === 'EMAIL_EXISTS' 
                        ? 'bg-blue-50 text-blue-700 border-blue-200' 
                        : 'bg-red-50 text-red-600 border-red-100'
                    }`}>
                      <div className="flex items-center justify-center gap-2 mb-1">
                        <AlertCircle className="h-4 w-4" />
                        <span className="font-medium">
                          {errorCode === 'EMAIL_EXISTS' ? 'Account Already Exists' : 'Registration Failed'}
                        </span>
                      </div>
                      <p>{error}</p>
                      {errorCode === 'EMAIL_EXISTS' && (
                        <button 
                          type="button"
                          onClick={() => setActiveTab("login")}
                          className="inline-flex items-center gap-1 mt-2 text-orange-600 hover:underline font-medium"
                        >
                          <LogIn className="h-4 w-4" />
                          Go to Login
                        </button>
                      )}
                    </div>
                  )}
                  <div className="space-y-2">
                    <Label htmlFor="signup-name">Full Name *</Label>
                    <Input id="signup-name" name="name" placeholder="John Doe" required />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="signup-email">Email *</Label>
                    <Input id="signup-email" name="email" placeholder="consumer@example.com" type="email" required />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="signup-phone">Phone Number</Label>
                    <Input id="signup-phone" name="phone" placeholder="+91 98765 43210" type="tel" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="signup-location">City/Location</Label>
                    <div className="flex gap-2">
                      <Input
                        id="signup-location"
                        name="location"
                        value={signupLocation}
                        onChange={(e) => setSignupLocation(e.target.value)}
                        placeholder="City, State"
                        className="flex-1"
                      />
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => getGPSForField('location')}
                        disabled={gettingGPS === 'location'}
                        className="shrink-0 h-10 px-3 border-blue-200 text-blue-700 hover:bg-blue-50"
                      >
                        {gettingGPS === 'location' ? (
                          <RefreshCw className="h-4 w-4 animate-spin" />
                        ) : (
                          <><Navigation className="h-4 w-4 mr-1" /> GPS</>
                        )}
                      </Button>
                    </div>
                    {signupLocationLat && (
                      <p className="text-xs text-green-600 flex items-center gap-1">
                        <MapPin className="h-3 w-3" /> GPS set
                      </p>
                    )}
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="signup-address">Delivery Address</Label>
                    <div className="flex gap-2">
                      <Input
                        id="signup-address"
                        name="deliveryAddress"
                        value={signupDelivery}
                        onChange={(e) => setSignupDelivery(e.target.value)}
                        placeholder="Full Address, Street, City, PIN"
                        className="flex-1"
                      />
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => getGPSForField('delivery')}
                        disabled={gettingGPS === 'delivery'}
                        className="shrink-0 h-10 px-3 border-blue-200 text-blue-700 hover:bg-blue-50"
                      >
                        {gettingGPS === 'delivery' ? (
                          <RefreshCw className="h-4 w-4 animate-spin" />
                        ) : (
                          <><Navigation className="h-4 w-4 mr-1" /> GPS</>
                        )}
                      </Button>
                    </div>
                    {signupDeliveryLat && (
                      <p className="text-xs text-green-600 flex items-center gap-1">
                        <MapPin className="h-3 w-3" /> GPS set
                      </p>
                    )}
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="signup-password">Password *</Label>
                    <Input id="signup-password" name="password" type="password" required minLength={6} />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="signup-confirm">Confirm Password *</Label>
                    <Input id="signup-confirm" name="confirm" type="password" required minLength={6} />
                  </div>
                  <Button type="submit" className="w-full bg-orange-600 hover:bg-orange-700" disabled={isLoading}>
                    {isLoading ? "Sending OTP..." : "Send Verification OTP"}
                  </Button>
                </form>
              )}
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
}
