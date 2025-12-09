import { Button } from "@/components/ui/button";
import { Link } from "wouter";
import { Sprout, Truck, ShoppingCart, ArrowRight, Leaf, ShieldCheck, BarChart3 } from "lucide-react";
import heroImage from "@assets/generated_images/aerial_smart_farm_view.png";
import farmerImage from "@assets/generated_images/modern_farmer_with_tablet.png";
import distributorImage from "@assets/generated_images/clean_agricultural_warehouse.png";
import consumerImage from "@assets/generated_images/fresh_organic_produce.png";

export default function Home() {
  return (
    <div className="min-h-screen bg-background font-sans">
      {/* Navigation */}
      <nav className="fixed w-full z-50 bg-white/80 backdrop-blur-md border-b border-white/20">
        <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="bg-primary p-2 rounded-lg text-white">
              <Sprout className="h-6 w-6" />
            </div>
            <span className="text-2xl font-bold tracking-tight text-primary-foreground">AgriConnect</span>
          </div>
          <div className="hidden md:flex items-center gap-8 text-sm font-medium text-muted-foreground">
            <a href="#features" className="hover:text-primary transition-colors">Features</a>
            <a href="#about" className="hover:text-primary transition-colors">About Us</a>
            <a href="#market" className="hover:text-primary transition-colors">Market Prices</a>
            <Link href="/login">
              <Button className="bg-primary hover:bg-primary/90 text-white shadow-lg shadow-primary/20 rounded-full px-6">
                Get Started
              </Button>
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="relative pt-32 pb-20 lg:pt-48 lg:pb-32 overflow-hidden">
        <div className="absolute inset-0 -z-10">
          <img 
            src={heroImage} 
            alt="Smart Farm" 
            className="w-full h-full object-cover opacity-20"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-background/80 via-background/50 to-background" />
        </div>

        <div className="max-w-7xl mx-auto px-6 text-center">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 text-primary font-medium text-sm mb-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
            <Leaf className="h-4 w-4" />
            <span>The Future of Agriculture is Here</span>
          </div>
          
          <h1 className="text-5xl md:text-7xl font-bold tracking-tight text-foreground mb-6 max-w-4xl mx-auto animate-in fade-in slide-in-from-bottom-6 duration-700 delay-100">
            Connecting <span className="text-primary">Farmers</span>, Distributors, & Consumers.
          </h1>
          
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto mb-10 animate-in fade-in slide-in-from-bottom-6 duration-700 delay-200">
            A unified ecosystem empowering agriculture with AI-driven insights, 
            fair market access, and seamless supply chain management.
          </p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center animate-in fade-in slide-in-from-bottom-6 duration-700 delay-300">
            <Link href="/login">
              <Button size="lg" className="rounded-full px-8 h-14 text-lg bg-primary hover:bg-primary/90 shadow-xl shadow-primary/20">
                Join Ecosystem <ArrowRight className="ml-2 h-5 w-5" />
              </Button>
            </Link>
            <Button variant="outline" size="lg" className="rounded-full px-8 h-14 text-lg bg-white/50 backdrop-blur-sm border-primary/20 hover:bg-white">
              View Market Data
            </Button>
          </div>
        </div>
      </section>

      {/* Role Selection Section */}
      <section className="py-24 bg-white relative">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold mb-4">Choose Your Role</h2>
            <p className="text-muted-foreground text-lg">Tailored dashboards and tools for every stakeholder</p>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            {/* Farmer Card */}
            <Link href="/dashboard/farmer">
              <div className="group relative overflow-hidden rounded-3xl bg-background border border-border hover:border-primary/50 transition-all duration-300 hover:shadow-2xl hover:shadow-primary/10 cursor-pointer h-full">
                <div className="h-48 overflow-hidden">
                  <img src={farmerImage} alt="Farmer" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                  <div className="absolute top-4 left-4 bg-white/90 backdrop-blur px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider text-primary">
                    For Producers
                  </div>
                </div>
                <div className="p-8">
                  <div className="w-12 h-12 bg-primary/10 rounded-2xl flex items-center justify-center mb-6 text-primary group-hover:bg-primary group-hover:text-white transition-colors">
                    <Sprout className="h-6 w-6" />
                  </div>
                  <h3 className="text-2xl font-bold mb-3">Farmers</h3>
                  <p className="text-muted-foreground mb-6">
                    Access AI crop recommendations, real-time weather alerts, and direct market connection.
                  </p>
                  <div className="flex items-center text-primary font-medium group-hover:translate-x-1 transition-transform">
                    View Dashboard <ArrowRight className="ml-2 h-4 w-4" />
                  </div>
                </div>
              </div>
            </Link>

            {/* Distributor Card */}
            <Link href="/dashboard/distributor">
              <div className="group relative overflow-hidden rounded-3xl bg-background border border-border hover:border-secondary/50 transition-all duration-300 hover:shadow-2xl hover:shadow-secondary/10 cursor-pointer h-full">
                <div className="h-48 overflow-hidden">
                  <img src={distributorImage} alt="Distributor" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                  <div className="absolute top-4 left-4 bg-white/90 backdrop-blur px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider text-secondary">
                    For Logistics
                  </div>
                </div>
                <div className="p-8">
                  <div className="w-12 h-12 bg-secondary/10 rounded-2xl flex items-center justify-center mb-6 text-secondary group-hover:bg-secondary group-hover:text-white transition-colors">
                    <Truck className="h-6 w-6" />
                  </div>
                  <h3 className="text-2xl font-bold mb-3">Distributors</h3>
                  <p className="text-muted-foreground mb-6">
                    Manage inventory, track shipments, and connect with retailers efficiently.
                  </p>
                  <div className="flex items-center text-secondary font-medium group-hover:translate-x-1 transition-transform">
                    View Dashboard <ArrowRight className="ml-2 h-4 w-4" />
                  </div>
                </div>
              </div>
            </Link>

            {/* Consumer Card */}
            <Link href="/dashboard/consumer">
              <div className="group relative overflow-hidden rounded-3xl bg-background border border-border hover:border-chart-3/50 transition-all duration-300 hover:shadow-2xl hover:shadow-chart-3/10 cursor-pointer h-full">
                <div className="h-48 overflow-hidden">
                  <img src={consumerImage} alt="Consumer" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                  <div className="absolute top-4 left-4 bg-white/90 backdrop-blur px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider text-chart-3">
                    For Everyone
                  </div>
                </div>
                <div className="p-8">
                  <div className="w-12 h-12 bg-chart-3/10 rounded-2xl flex items-center justify-center mb-6 text-chart-3 group-hover:bg-chart-3 group-hover:text-white transition-colors">
                    <ShoppingCart className="h-6 w-6" />
                  </div>
                  <h3 className="text-2xl font-bold mb-3">Consumers</h3>
                  <p className="text-muted-foreground mb-6">
                    Compare prices, find fresh local produce, and track market trends instantly.
                  </p>
                  <div className="flex items-center text-chart-3 font-medium group-hover:translate-x-1 transition-transform">
                    View Dashboard <ArrowRight className="ml-2 h-4 w-4" />
                  </div>
                </div>
              </div>
            </Link>
          </div>
        </div>
      </section>

      {/* Features Grid */}
      <section className="py-24 bg-muted/30">
        <div className="max-w-7xl mx-auto px-6">
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
            <div className="bg-white p-6 rounded-2xl shadow-sm">
              <ShieldCheck className="h-10 w-10 text-primary mb-4" />
              <h4 className="text-lg font-bold mb-2">Secure Trading</h4>
              <p className="text-muted-foreground text-sm">Verified profiles and secure transaction handling for all parties.</p>
            </div>
            <div className="bg-white p-6 rounded-2xl shadow-sm">
              <BarChart3 className="h-10 w-10 text-secondary mb-4" />
              <h4 className="text-lg font-bold mb-2">Real-time Analytics</h4>
              <p className="text-muted-foreground text-sm">Live market data and price trend analysis for better decisions.</p>
            </div>
            <div className="bg-white p-6 rounded-2xl shadow-sm">
              <Leaf className="h-10 w-10 text-chart-4 mb-4" />
              <h4 className="text-lg font-bold mb-2">Sustainable Growth</h4>
              <p className="text-muted-foreground text-sm">AI recommendations to optimize crop yield and soil health.</p>
            </div>
            <div className="bg-white p-6 rounded-2xl shadow-sm">
              <Truck className="h-10 w-10 text-chart-3 mb-4" />
              <h4 className="text-lg font-bold mb-2">Smart Logistics</h4>
              <p className="text-muted-foreground text-sm">Optimized routing and inventory management for distributors.</p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
