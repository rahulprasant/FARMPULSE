import { Cloud, TrendingUp, Sprout, ShoppingCart, Users, DollarSign, Truck, Sun, Droplets, Wind } from "lucide-react";

export const MOCK_WEATHER = {
  temp: 24,
  condition: "Sunny",
  humidity: 65,
  windSpeed: 12,
  forecast: [
    { day: "Mon", temp: 24, icon: Sun },
    { day: "Tue", temp: 22, icon: Cloud },
    { day: "Wed", temp: 25, icon: Sun },
    { day: "Thu", temp: 19, icon: Droplets },
    { day: "Fri", temp: 21, icon: Cloud },
  ]
};

export const MARKET_PRICES = [
  { name: "Wheat", price: 2100, trend: 5.2 },
  { name: "Rice", price: 3400, trend: -1.5 },
  { name: "Corn", price: 1800, trend: 2.1 },
  { name: "Potato", price: 1200, trend: 8.4 },
  { name: "Tomato", price: 2500, trend: -3.2 },
];

export const PRICE_HISTORY = [
  { month: "Jan", wheat: 2000, rice: 3200, corn: 1700 },
  { month: "Feb", wheat: 2050, rice: 3250, corn: 1750 },
  { month: "Mar", wheat: 2100, rice: 3100, corn: 1800 },
  { month: "Apr", wheat: 2200, rice: 3300, corn: 1780 },
  { month: "May", wheat: 2150, rice: 3400, corn: 1850 },
  { month: "Jun", wheat: 2100, rice: 3400, corn: 1800 },
];

export const CROP_RECOMMENDATIONS = [
  {
    crop: "Wheat",
    confidence: 94,
    reason: "Ideal soil moisture and upcoming cool weather.",
    profitPotential: "High"
  },
  {
    crop: "Mustard",
    confidence: 88,
    reason: "Market demand rising, low water requirement.",
    profitPotential: "Medium"
  }
];

export const DISTRIBUTOR_INVENTORY = [
  { id: 1, product: "Basmati Rice", stock: "500 kg", status: "In Stock" },
  { id: 2, product: "Organic Wheat", stock: "120 kg", status: "Low Stock" },
  { id: 3, product: "Fresh Potatoes", stock: "0 kg", status: "Out of Stock" },
];

export const CONSUMER_TRENDS = [
  { product: "Organic Tomatoes", change: "+12%", trend: "up" },
  { product: "Fresh Spinach", change: "+8%", trend: "up" },
  { product: "Red Onions", change: "-5%", trend: "down" },
];
