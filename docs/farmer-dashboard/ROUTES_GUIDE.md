# Application Routes Guide

## Overview
This document outlines all available routes in the FarmPulse application and explains which page is served for each route.

## Route Structure

### Public Routes (No Authentication Required)

| Route | Component | Purpose |
|-------|-----------|---------|
| `/` | Home | Landing page |
| `/login` | Login | Main login page with role selection |
| `/login/farmer` | FarmerAuth | Farmer login page |
| `/login/distributor` | DistributorAuth | Distributor login page |
| `/login/consumer` | ConsumerAuth | Consumer login page |

### Protected Farmer Routes (Requires farmer role)

| Route | Component | Purpose |
|-------|-----------|---------|
| `/dashboard/farmer` | FarmerOverview | Overview/home dashboard |
| `/dashboard/farmer/crops` | FarmerCrops | Manage crops and view crop details |
| `/dashboard/farmer/fields` | FarmerFieldLocation | Register and manage field locations |
| `/dashboard/farmer/market` | FarmerMarketPrices | View real-time market prices |
| `/dashboard/farmer/weather` | FarmerWeather | Check weather forecast |
| `/dashboard/farmer/ai-insights` | FarmerAIInsights | AI-powered farming recommendations |
| `/dashboard/farmer/profile` | UserProfile | Manage farmer profile |

### Protected Distributor Routes (Requires distributor role)

| Route | Component | Purpose |
|-------|-----------|---------|
| `/dashboard/distributor` | DistributorOverview | Distributor dashboard overview |
| `/dashboard/distributor/inventory` | DistributorInventory | Manage inventory |
| `/dashboard/distributor/orders` | DistributorOrders | Track orders |
| `/dashboard/distributor/analytics` | DistributorAnalytics | Business analytics |
| `/dashboard/distributor/ai-insights` | DistributorAIInsights | AI insights for distribution |
| `/dashboard/distributor/profile` | UserProfile | Manage distributor profile |

### Protected Consumer Routes (Requires consumer role)

| Route | Component | Purpose |
|-------|-----------|---------|
| `/dashboard/consumer` | ConsumerMarketplace | Browse products/marketplace |
| `/dashboard/consumer/trends` | ConsumerTrends | Market trends analysis |
| `/dashboard/consumer/orders` | ConsumerOrders | Order history |
| `/dashboard/consumer/ai-insights` | ConsumerAIInsights | AI insights for consumers |
| `/dashboard/consumer/profile` | UserProfile | Manage consumer profile |

### Special Routes

| Route | Component | Purpose |
|-------|-----------|---------|
| `/*` (catch-all) | NotFound | 404 Page for undefined routes |

## Router Implementation

The application uses **wouter** for routing, which provides:
- Dynamic route parameters via `:subpage`
- Protected routes with role-based authentication
- Efficient route matching and navigation

### Dynamic Route Handling

Routes like `/dashboard/farmer/:subpage` allow a single dashboard component to handle multiple sub-pages:

```
/dashboard/farmer/:subpage
├── subpage = (empty) → FarmerOverview
├── subpage = "crops" → FarmerCrops
├── subpage = "fields" → FarmerFieldLocation
├── subpage = "market" → FarmerMarketPrices
├── subpage = "weather" → FarmerWeather
├── subpage = "ai-insights" → FarmerAIInsights
└── subpage = "profile" → UserProfile
```

## Navigation

### From Sidebar (FarmPulse Navigation Menu)

The sidebar in each dashboard role automatically displays links for all available routes:

**Farmer Sidebar Navigation:**
```
Overview
├─ /dashboard/farmer
My Crops
├─ /dashboard/farmer/crops
My Fields
├─ /dashboard/farmer/fields
Market Prices
├─ /dashboard/farmer/market
Weather
├─ /dashboard/farmer/weather
AI Insights
├─ /dashboard/farmer/ai-insights
My Profile
├─ /dashboard/farmer/profile
```

## Error Handling

### 404 Page Not Found

If a user tries to access a route that doesn't exist:
1. The `NotFound` component is displayed
2. Shows available routes
3. Provides navigation buttons:
   - "Go Back" - Uses browser history
   - "Go to Home" - Navigate to home page

## Common Issues & Solutions

### Issue: "404 Page Not Found"

**Causes:**
1. Typo in URL
2. Accessing undefined subpage (e.g., `/dashboard/farmer/invalid-page`)
3. Direct URL navigation without going through sidebar

**Solutions:**
1. Check URL spelling against available routes
2. Use sidebar navigation links instead
3. Use "Go Back" button on 404 page
4. Check if you have correct role authentication

### Issue: Route Not Working After Login

**Causes:**
1. User doesn't have required role
2. Session token expired
3. Protected route redirect loop

**Solutions:**
1. Log out and log in with correct role
2. Clear browser cache and try again
3. Check authentication status in DevTools

## Route Configuration Files

### Main Router (`App.tsx`)
```typescript
// Defines all top-level routes
<Switch>
  <Route path="/" component={Home} />
  <Route path="/login" component={Login} />
  <Route path="/dashboard/farmer" ...>
  <Route path="/dashboard/distributor" ...>
  <Route path="/dashboard/consumer" ...>
  <Route component={NotFound} /> // 404 catch-all
</Switch>
```

### Dashboard Routers (`FarmerDashboard.tsx`, etc.)
```typescript
// Each dashboard handles subpage routing
const [, params] = useRoute("/dashboard/farmer/:subpage");
const subpage = params?.subpage;

if (subpage === "crops") return <FarmerCrops />;
if (subpage === "fields") return <FarmerFieldLocation />;
// ... etc
```

### Navigation (`Sidebar.tsx`)
```typescript
// Defines navigation links for each role
const links = {
  farmer: [
    { href: "/dashboard/farmer", label: "Overview", ... },
    { href: "/dashboard/farmer/crops", label: "My Crops", ... },
    { href: "/dashboard/farmer/fields", label: "My Fields", ... },
    // ... etc
  ]
}
```

## Adding New Routes

To add a new route to the application:

1. **Create Component**
   - Create new component in `client/src/components/dashboard/`
   - Example: `FarmerWaterManagement.tsx`

2. **Import in Dashboard**
   - Add import in the appropriate Dashboard file
   - Example: Import in `FarmerDashboard.tsx`

3. **Add Route Handler**
   - Add condition in dashboard component:
   ```typescript
   if (subpage === "water") {
     return <DashboardLayout role="farmer">
       <FarmerWaterManagement />
     </DashboardLayout>;
   }
   ```

4. **Add Sidebar Link**
   - Add link in `Sidebar.tsx`:
   ```typescript
   { 
     href: "/dashboard/farmer/water", 
     label: "Water Management", 
     icon: Droplet, 
     description: "Manage irrigation" 
   }
   ```

5. **Test**
   - Navigate via sidebar link
   - Test direct URL access
   - Verify protected route access

## Best Practices

✅ **Always use sidebar links** for navigation (better UX and error handling)
✅ **Check browser console** for routing errors
✅ **Verify authentication** before accessing protected routes
✅ **Test new routes** before deploying
✅ **Keep URLs consistent** with naming conventions
❌ **Avoid hardcoding URLs** - use navigation helpers instead
❌ **Don't add routes without updating sidebar** navigation

---
**Last Updated:** December 27, 2025  
**Router Type:** Wouter  
**Protected Routes:** Yes (Role-based)
