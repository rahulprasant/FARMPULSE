import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { AlertCircle, Home, ArrowLeft } from "lucide-react";
import { useLocation } from "wouter";

export default function NotFound() {
  const [, setLocation] = useLocation();

  const handleGoHome = () => {
    setLocation("/");
  };

  const handleGoBack = () => {
    window.history.back();
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-gradient-to-br from-gray-50 to-gray-100 p-4">
      <Card className="w-full max-w-md shadow-lg">
        <CardContent className="pt-8 pb-8 px-8">
          <div className="flex items-center gap-3 mb-6">
            <AlertCircle className="h-8 w-8 text-red-500 flex-shrink-0" />
            <h1 className="text-2xl font-bold text-gray-900">404</h1>
          </div>

          <h2 className="text-xl font-semibold text-gray-800 mb-2">Page Not Found</h2>
          
          <p className="text-sm text-gray-600 mb-6">
            The page you're looking for doesn't exist. Did you forget to add the page to the router?
          </p>

          <div className="space-y-3">
            <Button 
              onClick={handleGoBack}
              variant="outline"
              className="w-full justify-start"
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              Go Back
            </Button>
            <Button 
              onClick={handleGoHome}
              className="w-full justify-start bg-primary hover:bg-primary/90"
            >
              <Home className="h-4 w-4 mr-2" />
              Go to Home
            </Button>
          </div>

          <div className="mt-8 pt-6 border-t border-gray-200">
            <p className="text-xs text-gray-500 font-mono mb-2">Available Routes:</p>
            <ul className="text-xs text-gray-600 space-y-1 font-mono">
              <li>• /</li>
              <li>• /login</li>
              <li>• /login/farmer</li>
              <li>• /login/distributor</li>
              <li>• /login/consumer</li>
              <li>• /dashboard/farmer/*</li>
              <li>• /dashboard/distributor/*</li>
              <li>• /dashboard/consumer/*</li>
            </ul>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
