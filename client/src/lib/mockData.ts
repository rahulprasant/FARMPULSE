// This file previously contained mock data that has been replaced with real API data
// Keeping minimal exports for backward compatibility

import { Cloud, Sun, Droplets } from "lucide-react";

// Legacy exports - these are no longer used but kept for any remaining references
export const MOCK_WEATHER = {
  temp: 0,
  condition: "Loading...",
  humidity: 0,
  windSpeed: 0,
  forecast: []
};

export const MARKET_PRICES: Array<{ name: string; price: number; trend: number }> = [];

export const PRICE_HISTORY: Array<{ month: string; wheat: number; rice: number; corn: number }> = [];

export const CROP_RECOMMENDATIONS: Array<{ crop: string; confidence: number; reason: string; profitPotential: string }> = [];

export const DISTRIBUTOR_INVENTORY: Array<{ id: number; product: string; stock: string; status: string }> = [];

export const CONSUMER_TRENDS: Array<{ product: string; change: string; trend: string }> = [];

