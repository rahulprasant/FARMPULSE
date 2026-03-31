# 🌾 FARM PULSE - Complete Modules & Features Guide

## 📋 Table of Contents
1. [Overview](#overview)
2. [User Roles](#user-roles)
3. [Authentication System](#authentication-system)
4. [Farmer Modules](#farmer-modules)
5. [Distributor Modules](#distributor-modules)
6. [Consumer Modules](#consumer-modules)
7. [Shared Features](#shared-features)
8. [AI & Smart Features](#ai--smart-features)
9. [How It Works](#how-it-works)

---

## Overview

**Farm Pulse** is a comprehensive agricultural marketplace and management platform that connects **farmers**, **distributors**, and **consumers** in one ecosystem.

### Tech Stack
- **Frontend:** React + TypeScript + Vite
- **Backend:** Flask (Python) + Node.js/Express
- **Database:** SQLite (SQLAlchemy ORM)
- **UI:** Tailwind CSS + shadcn/ui components
- **Maps:** Leaflet for location services
- **AI:** OpenAI GPT-4 for insights & recommendations

### Access URLs
- **Development:** http://localhost:5173
- **Production:** http://localhost:5000

---

## User Roles

Farm Pulse has **3 distinct user roles**, each with their own dashboard and features:

### 👨‍🌾 1. FARMER
**Who:** Agricultural producers who grow crops
**Main Activities:** 
- Manage crop cultivation
- Track field locations
- Sell products directly
- Monitor market prices
- Get AI farming advice

### 🚚 2. DISTRIBUTOR  
**Who:** Middle-men who buy from farmers and sell to consumers
**Main Activities:**
- Manage inventory
- Buy from farmers
- Sell to consumers
- Track orders
- Logistics management

### 🛒 3. CONSUMER
**Who:** End buyers who purchase agricultural products
**Main Activities:**
- Browse marketplace
- Purchase products
- View order history
- Get product recommendations

---

## Authentication System

### Registration & Login
- **Email + Password** based authentication
- **Role selection** during signup (Farmer/Distributor/Consumer)
- **OTP verification** via email (optional security)
- **Session-based** authentication with secure cookies

### Auth Endpoints
```
POST /api/auth/register     - Create new account
POST /api/auth/login        - Sign in
POST /api/auth/logout       - Sign out
GET  /api/auth/me           - Get current user info
POST /api/auth/send-otp     - Send OTP for verification
POST /api/auth/verify-otp   - Verify OTP code
```

### Login Pages
- `/login` - Main login page
- `/login/farmer` - Farmer-specific login
- `/login/distributor` - Distributor-specific login
- `/login/consumer` - Consumer-specific login

---

## 👨‍🌾 Farmer Modules

Farmers get access to **8 main modules** in their dashboard:

### 1. 📊 Dashboard Overview
**URL:** `/dashboard/farmer`

**Features:**
- Quick stats summary (total crops, fields, listings, earnings)
- Recent activity feed
- Weather widget
- Upcoming tasks
- Market price alerts

**API:** `GET /api/farmer/stats`

---

### 2. 🌱 My Crops Management
**URL:** `/dashboard/farmer/crops`

**Features:**
- ✅ Add new crops with details (name, area, planting date, expected harvest)
- ✅ Track growth stages (Planted → Growing → Flowering → Harvesting → Harvested)
- ✅ Monitor health status (Healthy, Needs Attention, Disease Detected)
- ✅ Set irrigation schedules
- ✅ Record fertilizer usage
- ✅ Pest control tracking
- ✅ Upload crop photos
- ✅ View AI-powered recommendations for each crop
- ✅ Edit & delete crops

**API Endpoints:**
```
GET    /api/farmer/crops          - List all crops
POST   /api/farmer/crops          - Add new crop
PATCH  /api/farmer/crops/:id      - Update crop
DELETE /api/farmer/crops/:id      - Delete crop
```

**Data Tracked:**
- Crop name & variety
- Planting date & expected harvest date
- Area (in acres/hectares)
- Growth stage
- Health status
- Irrigation schedule
- Fertilizer used
- Pest control measures
- Notes & observations

---

### 3. 💰 Sell Products (Marketplace)
**URL:** `/dashboard/farmer/sell`

**Features:**
- ✅ Create product listings to sell crops
- ✅ Set price per kg (with **mandi price validation**)
- ✅ Upload product images
- ✅ Specify quantity available
- ✅ Set harvest date
- ✅ Add location & category
- ✅ Manage listing status (Available/Sold/Archived)
- ✅ Edit & delete listings
- ✅ View listing performance
- ✅ Price guardrails (±15% from mandi prices to prevent fraud)

**API Endpoints:**
```
GET    /api/farmer/listings              - View my listings
POST   /api/farmer/listings              - Create new listing
PATCH  /api/farmer/listings/:id          - Update listing
DELETE /api/farmer/listings/:id          - Delete listing
GET    /api/market/mandi-price           - Check mandi reference price
```

**How It Works:**
1. Farmer enters product details (name, quantity, price)
2. System checks **mandi price** for that product
3. If farmer's price is within ±15% of mandi price → ✅ Approved
4. If price is too high/low → ❌ Rejected with suggested range
5. Listing goes live in marketplace
6. Consumers/distributors can purchase

**Price Validation Example:**
```
Product: Wheat
Mandi Price: ₹25/kg
Allowed Range: ₹21.25 - ₹28.75/kg

Farmer enters ₹30/kg → ❌ REJECTED (too high)
Farmer enters ₹26/kg → ✅ APPROVED
```

---

### 4. 📈 Market Prices
**URL:** `/dashboard/farmer/market`

**Features:**
- ✅ Real-time crop prices (location-based)
- ✅ Price trends (↑ increasing, ↓ decreasing, → stable)
- ✅ Filter by category (Cereals, Vegetables, Fruits, etc.)
- ✅ Search by crop name
- ✅ View price history charts
- ✅ Seasonal peak indicators
- ✅ Data sources: Mandi prices + MSP + regional rates

**API Endpoints:**
```
GET /api/market/prices                - Get current market prices
GET /api/market/price-history         - Historical price data
GET /api/products/:id/price-history   - Specific crop price history
```

**Data Sources:**
- Government Minimum Support Prices (MSP)
- Local mandi/market rates
- Regional agricultural market data
- Historical price trends (last 6-12 months)

---

### 5. 🌤️ Weather Forecast
**URL:** `/dashboard/farmer/weather`

**Features:**
- ✅ Current weather conditions (temp, humidity, wind, rainfall)
- ✅ 7-day weather forecast
- ✅ Location-based weather (uses farmer's saved location or GPS)
- ✅ Farming-specific alerts (frost warnings, heavy rain, extreme heat)
- ✅ Irrigation recommendations based on rainfall
- ✅ Best days for planting/harvesting

**API Endpoints:**
```
GET /api/weather/current      - Current weather
GET /api/weather/forecast     - 7-day forecast
```

**Powered By:** OpenWeatherMap API

---

### 6. 🤖 AI Insights & Recommendations
**URL:** `/dashboard/farmer/ai-insights`

**Features:**
- ✅ **Crop Recommendations** - Best crops to plant based on:
  - Location & soil type
  - Season & weather patterns
  - Market demand & profitability
  - Farm size & resources
  
- ✅ **Price Forecasts** - Predict which crops will have price increases:
  - Analyzes last 30 days price trends
  - Seasonal demand patterns
  - Market analysis
  - Confidence levels (High/Medium/Low)
  
- ✅ **Farm Activity Analysis** - Insights from your farming patterns:
  - Most planted crops
  - Success rates
  - Seasonal patterns
  - Optimization suggestions
  
- ✅ **Market Analysis** - Current market conditions:
  - High-demand crops
  - Trending products
  - Supply-demand balance

**API Endpoints:**
```
GET /api/ai/crop-recommendations    - Get crop suggestions
GET /api/ai/price-trends           - Price forecast data
GET /api/ai/market-analysis        - Market insights
POST /api/ai/farm-insights         - Personalized farm analysis
```

**Powered By:** OpenAI GPT-4 + Price Trend Analysis Engine

---

### 4. 📦 Order Management (NEW!)
**URL:** `/dashboard/farmer/orders`

**Features:**
- ✅ View all incoming orders from buyers (distributors & consumers)
- ✅ See complete order details:
  - Buyer name, role, phone, location
  - Product name & category
  - Quantity requested
  - Price per unit & total price
  - Buyer's message/notes
  - Order date & time
- ✅ **Accept orders** - Automatically deducts product quantity
- ✅ **Reject orders** - No changes to product quantity
- ✅ Real-time order statistics (pending, accepted, rejected counts)
- ✅ Filter orders by status
- ✅ Auto-refresh every 30 seconds
- ✅ Confirmation dialogs before accept/reject
- ✅ Transaction safety (rollback on errors)

**API Endpoints:**
```
GET  /api/farmer/orders              - Get all orders for your products
POST /api/farmer/orders/:id/accept   - Accept order (deducts quantity)
POST /api/farmer/orders/:id/reject   - Reject order (no changes)
```

**Order Status Flow:**
```
PENDING → Waiting for farmer action
  ↓
ACCEPTED → Farmer confirmed (quantity deducted, if 0 → status='sold')
  ↓
REJECTED → Farmer declined (no changes)
```

**How It Works:**
1. Buyer places order through marketplace
2. Order appears in farmer's Orders page as "Pending"
3. Farmer reviews order details
4. Farmer clicks "Accept" or "Reject"
5. If accepted:
   - Product quantity reduced by ordered amount
   - If quantity = 0, product marked as "sold"
   - Buyer notified of acceptance
6. If rejected:
   - No changes to product
   - Buyer notified of rejection

**Security:**
- ✅ Only product owner can accept/reject orders
- ✅ Only pending orders can be modified
- ✅ Validates available quantity before acceptance
- ✅ Database transactions ensure data consistency

---

### 5. 📍 My Place (Location & Field Management)
**URL:** `/dashboard/farmer/place`

**Features:**
- ✅ Set primary farm location (GPS or manual)
- ✅ Add multiple field locations
- ✅ View fields on interactive map
- ✅ Track field details (area, soil type, coordinates)
- ✅ Location-based weather & market prices

**API Endpoints:**
```
GET    /api/farmer/fields        - List all fields
POST   /api/farmer/fields        - Add new field
PATCH  /api/farmer/fields/:id    - Update field
DELETE /api/farmer/fields/:id    - Remove field
GET    /api/location/resolve     - Get location details
```

---

### 5. 📍 My Place (Location & Field Management)
**URL:** `/dashboard/farmer/place`

**Features:**
- ✅ Set primary farm location (GPS or manual)
- ✅ Add multiple field locations
- ✅ View fields on interactive map
- ✅ Track field details (area, soil type, coordinates)
- ✅ Location-based weather & market prices

**API Endpoints:**
```
GET    /api/farmer/fields        - List all fields
POST   /api/farmer/fields        - Add new field
PATCH  /api/farmer/fields/:id    - Update field
DELETE /api/farmer/fields/:id    - Remove field
GET    /api/location/resolve     - Get location details
```

---

### 6. 👤 Profile Management
**URL:** `/dashboard/farmer/profile`

**Features:**
- ✅ View & edit personal information
- ✅ Update profile photo
- ✅ Change password
- ✅ Set preferences (language, notifications)
- ✅ Export user data
- ✅ Delete account

---

## 🚚 Distributor Modules

Distributors get **4 main modules**:

### 1. 📊 Dashboard Overview
**URL:** `/dashboard/distributor`

**Features:**
- Inventory summary (total items, quantity, value)
- Low stock alerts
- Out of stock warnings
- Order statistics (pending, processing, completed)
- Recent orders list
- Quick actions (add stock, view orders)

**API:** `GET /api/distributor/stats`

---

### 2. 📦 Inventory Management
**Built into main dashboard**

**Features:**
- ✅ View all inventory items
- ✅ Add new stock (product, quantity, price)
- ✅ Update stock levels
- ✅ Track stock status (Available, Low Stock, Out of Stock)
- ✅ Calculate total inventory value
- ✅ Product-wise tracking

**API Endpoints:**
```
GET   /api/distributor/inventory      - List inventory
POST  /api/distributor/inventory      - Add stock
PATCH /api/distributor/inventory/:id  - Update stock
GET   /api/distributor/orders         - View orders
```

---

### 3. 🛒 Marketplace (Buy & Sell)
**URL:** `/dashboard/distributor/marketplace`

**Features:**
- ✅ Browse products from farmers
- ✅ Search & filter products
- ✅ Place orders
- ✅ **Create own product listings** (distributors can also sell)
- ✅ Manage listings
- ✅ View order history

**API Endpoints:**
```
GET  /api/marketplace/products         - Browse products
POST /api/marketplace/orders           - Place order
GET  /api/marketplace/orders           - My orders
POST /api/farmer/listings              - Create listing (distributors can sell too!)
```

---

### 4. 🤖 AI Insights
**URL:** `/dashboard/distributor/ai-insights`

**Features:**
- Activity analysis
- Purchase patterns
- Demand forecasting
- Inventory optimization suggestions

---

### 5. 👤 Profile
**URL:** `/dashboard/distributor/profile`

Same features as farmer profile.

---

## 🛒 Consumer Modules

Consumers get a **simplified interface** focused on shopping:

### 1. 🛍️ Marketplace (Main Dashboard)
**URL:** `/dashboard/consumer`

**Features:**
- ✅ Browse all available products
- ✅ Search by product name
- ✅ Filter by category, price range, location
- ✅ View product details (farmer name, location, price, quantity)
- ✅ Place orders directly
- ✅ View order history
- ✅ Track order status

**API Endpoints:**
```
GET  /api/marketplace/products    - Browse products
POST /api/marketplace/orders      - Place order
GET  /api/consumer/orders         - My orders
```

---

### 2. 🤖 AI Insights
**URL:** `/dashboard/consumer/ai-insights`

**Features:**
- Purchase history analysis
- Product recommendations
- Shopping patterns
- Budget optimization tips

---

### 3. 👤 Profile
**URL:** `/dashboard/consumer/profile`

Same profile management features.

---

## 🌐 Shared Features

Available to **all user roles**:

### 1. 🤖 AI Chatbot
**Located:** Bottom-right corner of every page

**Features:**
- ✅ Natural language Q&A
- ✅ Price queries ("What's the price of wheat?")
- ✅ Future price forecasts ("Which crop will rise next week?")
- ✅ Farming advice ("How to grow tomatoes?")
- ✅ Pest control guidance
- ✅ Fertilizer recommendations
- ✅ Market information
- ✅ Weather queries
- ✅ Multi-turn conversations
- ✅ Context-aware responses

**Chatbot API:**
```
POST /api/ai/chat    - Send message, get response
```

**Powered By:** OpenAI GPT-4o-mini

**Example Queries:**
- "What's the current price of wheat?"
- "Which crop should I plant in summer?"
- "Best fertilizer for tomatoes?"
- "Weather forecast for my location"
- "How to control aphids on cotton?"
- "Which crops will increase in price next week?"

---

### 2. 📍 Location Services
- GPS-based location detection
- Manual location entry
- Location-based market prices
- Location-based weather
- Interactive maps (Leaflet)

**API:**
```
GET /api/location/resolve    - Convert coordinates to address
```

---

### 3. 🔔 Activity Tracking
- Automatic activity logging
- Page view tracking
- Action tracking (login, add crop, place order, etc.)
- Analytics for user behavior

**API:**
```
POST /api/activity/log          - Log activity
GET  /api/activity/history      - View history
GET  /api/activity/analysis     - Get insights
GET  /api/activity/summary      - Summary stats
```

---

## 🤖 AI & Smart Features

Farm Pulse uses **OpenAI GPT-4** for multiple intelligent features:

### 1. Smart Chatbot
- Multi-turn conversations
- Intent detection (price query, farming advice, forecast, etc.)
- Context-aware responses
- Farming-specific knowledge base

### 2. Crop Recommendations
- Location-based suggestions
- Season-aware recommendations
- Soil type consideration
- Profitability analysis

### 3. Price Forecasting
**How It Works:**
1. Analyzes last 30 days of price history from database
2. Calculates price trends (UP/DOWN/STABLE)
3. Incorporates seasonal demand patterns
4. Predicts next-week price movements
5. Ranks crops by likelihood of increase

**Algorithm:**
- 70% weight on recent price trends
- 30% weight on seasonal demand
- Confidence levels: High/Medium/Low

### 4. Market Analysis
- Demand forecasting
- Supply trends
- Price volatility analysis
- Best time to sell recommendations

### 5. Farm Activity Insights
- Analyzes your farming patterns
- Identifies successful crops
- Suggests optimizations
- Seasonal planning advice

---

## 🔄 How It Works

### Complete User Journey

#### **For Farmers:**

1. **Sign Up** → `/login/farmer`
   - Register with email, password, name, location
   - Role: Farmer

2. **Login** → Redirected to `/dashboard/farmer`
   - See dashboard overview with stats

3. **Add Crops** → `/dashboard/farmer/crops`
   - Add crops you're growing
   - Track their progress
   - Get AI recommendations

4. **Check Market Prices** → `/dashboard/farmer/market`
   - See current prices
   - Identify profitable crops
   - Track price trends

5. **Sell Products** → `/dashboard/farmer/sell`
   - Create listing with product details
   - System validates price against mandi rates
   - Listing goes live in marketplace

6. **Get Weather Updates** → `/dashboard/farmer/weather`
   - Check forecast
   - Plan irrigation/harvesting

7. **AI Insights** → `/dashboard/farmer/ai-insights`
   - Get crop recommendations
   - View price forecasts
   - Optimize farming strategy

8. **Chat with AI** → Chatbot (bottom-right)
   - Ask farming questions
   - Get instant advice

---

#### **For Distributors:**

1. **Sign Up** → `/login/distributor`
   - Register as distributor

2. **Login** → `/dashboard/distributor`
   - View inventory & order stats

3. **Browse Marketplace** → `/dashboard/distributor/marketplace`
   - See products from farmers
   - Place bulk orders

4. **Manage Inventory** → Dashboard
   - Add stock to inventory
   - Track quantities
   - Monitor stock levels

5. **Sell to Consumers** → `/dashboard/distributor/marketplace`
   - Create own product listings
   - Set prices
   - Manage orders

6. **Track Orders** → Dashboard
   - View incoming orders
   - Update order status
   - Manage deliveries

---

#### **For Consumers:**

1. **Sign Up** → `/login/consumer`
   - Register as consumer

2. **Login** → `/dashboard/consumer` (Marketplace)
   - Browse available products

3. **Search Products** → Use filters
   - Filter by category, price, location
   - Search by name

4. **Place Orders** → Product cards
   - Click on product
   - Enter quantity
   - Place order

5. **Track Orders** → Order history
   - View order status
   - Contact seller

6. **Get Recommendations** → AI Insights
   - Product suggestions based on history

---

## 🗃️ Database Structure

### Main Tables:
- **users** - User accounts (all roles)
- **crops** - Farmer's crop records
- **field_locations** - Farm field coordinates
- **products** - Product catalog
- **farmer_product_listings** - Products for sale
- **inventory** - Distributor inventory
- **orders** - Order transactions
- **marketplace_orders** - Marketplace purchases
- **price_history** - Historical price data
- **activity_logs** - User activity tracking

---

## 🔐 Security Features

1. **Authentication:**
   - Session-based with secure cookies
   - Password hashing (bcrypt)
   - CSRF protection

2. **Authorization:**
   - Role-based access control (RBAC)
   - User can only access own data
   - Protected API endpoints

3. **Input Validation:**
   - Frontend form validation
   - Backend request validation
   - SQL injection prevention (SQLAlchemy ORM)

4. **Price Validation:**
   - Mandi price guardrails (±15%)
   - Prevents fraudulent pricing
   - Protects buyers and sellers

---

## 📊 Key Statistics & Metrics

### Farmer Dashboard Shows:
- Total crops planted
- Total field area
- Active listings
- Total earnings
- Upcoming harvests

### Distributor Dashboard Shows:
- Total inventory items
- Total inventory value
- Low stock alerts
- Pending orders
- Processing orders
- Total sales

### Consumer Dashboard Shows:
- Total orders
- Total spent
- Recent purchases
- Recommended products

---

## 🔧 Technical Architecture

### Frontend:
```
React (TypeScript)
  ├── Pages (Home, Login, Dashboards)
  ├── Components (UI, Dashboard modules)
  ├── Hooks (useAuth, useGPS, etc.)
  ├── Lib (API client, Activity tracker)
  └── Data (Sample data, Types)
```

### Backend:
```
Flask (Python) + Node.js
  ├── Authentication (Login, Register, Session)
  ├── API Routes (REST endpoints)
  ├── Database (SQLAlchemy ORM)
  ├── AI Services (Chatbot, Recommendations)
  └── External APIs (Weather, Location)
```

### Data Flow:
```
User Action (Frontend)
    ↓
API Call (Axios)
    ↓
Backend Route (Flask/Express)
    ↓
Database Query (SQLAlchemy)
    ↓
Response (JSON)
    ↓
UI Update (React State)
```

---

## 🚀 Getting Started

### Run Development Server:
```powershell
# Option 1: One-click start
.\dev-start.ps1

# Option 2: Manual
npm run dev        # Terminal 1 (Vite - port 5173)
python app.py      # Terminal 2 (Flask - port 5000)
```

### Access:
- **Frontend:** http://localhost:5173
- **Backend API:** http://localhost:5000/api

### Test Accounts:
```
Farmer:
  Email: rahul.s.agri.2022@snsct.org
  Role: farmer

Distributor:
  Email: rahulprasant4@gmail.com
  Role: distributor

Consumer:
  Email: rahuprasant4@gmail.com
  Role: consumer
```

---

## 📚 Additional Documentation

- **[API_ENDPOINTS.md](./API_ENDPOINTS.md)** - Complete API reference
- **[START_HERE.md](./START_HERE.md)** - Quick start guide
- **[IMPLEMENTATION_SUMMARY.md](./IMPLEMENTATION_SUMMARY.md)** - Feature summary
- **[DEV_README.md](./DEV_README.md)** - Development guide

---

## 🎯 Summary

**Farm Pulse** is a complete agricultural ecosystem that:
- Connects farmers, distributors, and consumers
- Provides real-time market prices
- Offers AI-powered farming insights
- Enables direct product sales
- Includes price validation to prevent fraud
- Tracks crop management
- Forecasts weather and prices
- Delivers intelligent recommendations

**All in one platform!** 🌾🚜💰
