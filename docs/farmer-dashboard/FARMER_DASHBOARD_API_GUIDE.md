# Farmer Dashboard - Production-Ready Implementation

## Overview
This document provides a complete guide to the production-ready Farmer Dashboard implementation with Flask backend and React frontend.

## Architecture

### Backend (Flask + SQLAlchemy)
- **Location**: `server/farmer_dashboard_api.py`
- **Authentication**: Session-based with Flask-Login
- **Database**: PostgreSQL/SQLite via SQLAlchemy
- **API Prefix**: `/api`

### Frontend (React + TypeScript)
- **API Client**: `client/src/lib/api.ts`
- **Components**: `client/src/components/dashboard/`
- **State Management**: TanStack Query (React Query)
- **Styling**: Tailwind CSS

---

## Module 1: My Crops 🌾

### Backend Endpoints

#### GET /api/farmer/crops
Get all crops for authenticated farmer
```json
{
  "crops": [
    {
      "id": 1,
      "cropName": "Wheat",
      "variety": "HD-2967",
      "areaPlanted": 5.0,
      "plantingDate": "2024-01-15",
      "expectedHarvest": "2024-05-15",
      "status": "growing",
      "growthStage": "vegetative",
      "yieldPrediction": 4.5,
      "notes": "Good progress"
    }
  ]
}
```

#### POST /api/farmer/crops
Create a new crop
```json
{
  "cropName": "Rice",
  "variety": "Basmati",
  "areaPlanted": 3.5,
  "plantingDate": "2024-02-01"
}
```

#### PUT /api/farmer/crops/<id>
Update existing crop

#### DELETE /api/farmer/crops/<id>
Delete a crop

### Frontend Component
- **File**: `client/src/components/dashboard/FarmerCrops.tsx`
- **Features**:
  - View all crops in grid layout
  - Add new crops with form validation
  - Edit existing crops
  - Delete crops with confirmation
  - Growth stage tracking
  - Yield predictions
  - Status badges (Growing, Harvested, etc.)

### API Client Usage
```typescript
import { cropsAPI } from '@/lib/api';

// Get all crops
const crops = await cropsAPI.getAll();

// Create crop
await cropsAPI.create({
  cropName: 'Wheat',
  areaPlanted: 5.0,
  plantingDate: '2024-01-15'
});

// Update crop
await cropsAPI.update(cropId, { status: 'harvested' });

// Delete crop
await cropsAPI.delete(cropId);
```

---

## Module 2: Market Prices 💰

### Backend Endpoints

#### GET /api/farmer/market/prices
Get current market prices with optional filters
```json
{
  "prices": [
    {
      "id": 1,
      "cropName": "Wheat",
      "price": 2100,
      "unit": "quintal",
      "market": "Delhi Mandi",
      "state": "Delhi",
      "district": "New Delhi",
      "date": "2024-01-15",
      "change": 50,
      "changePercent": 2.4,
      "trend": "up",
      "minSupportPrice": 2015,
      "source": "Agmarknet"
    }
  ],
  "lastUpdated": "2024-01-15T10:30:00Z"
}
```

Query Parameters:
- `crop`: Filter by crop name
- `state`: Filter by state
- `limit`: Number of results (default: 20)

#### GET /api/farmer/market/trends/<crop>
Get price trends for specific crop

### Frontend Component
- **File**: `client/src/components/dashboard/FarmerMarketPrices.tsx`
- **Features**:
  - Real-time market prices
  - Filter by crop and location
  - Price trend indicators
  - MSP (Minimum Support Price) display
  - Market comparison
  - Historical trends

### API Client Usage
```typescript
import { marketAPI } from '@/lib/api';

// Get all prices
const prices = await marketAPI.getPrices();

// Get filtered prices
const wheatPrices = await marketAPI.getPrices({ 
  crop: 'Wheat', 
  state: 'Punjab' 
});

// Get trends
const trends = await marketAPI.getTrends('Wheat');
```

---

## Module 3: Weather Forecast 🌦️

### Backend Endpoints

#### GET /api/farmer/weather/current
Get current weather (uses OpenWeatherMap API)
```json
{
  "location": "Delhi, IN",
  "current": {
    "temp": 28,
    "feelsLike": 30,
    "humidity": 65,
    "windSpeed": 12,
    "description": "Partly cloudy",
    "icon": "02d"
  }
}
```

Query Parameters:
- `lat`: Latitude (optional)
- `lon`: Longitude (optional)

#### GET /api/farmer/weather/forecast
Get 7-day weather forecast
```json
{
  "forecast": [
    {
      "date": "2024-01-15",
      "day": "Monday",
      "temp": 28,
      "minTemp": 18,
      "maxTemp": 32,
      "humidity": 65,
      "rainChance": 20,
      "description": "Partly cloudy"
    }
  ],
  "alerts": [
    {
      "type": "rain",
      "severity": "medium",
      "message": "Heavy rain expected in next 48 hours",
      "suggestion": "Consider postponing irrigation"
    }
  ],
  "farmingSuggestions": [
    "Good weather for sowing",
    "Irrigation recommended in the evening"
  ]
}
```

### Frontend Component
- **File**: `client/src/components/dashboard/FarmerWeather.tsx`
- **Features**:
  - Current weather display
  - 7-day forecast cards
  - Weather alerts with icons
  - Farming suggestions based on weather
  - GPS location support
  - Temperature, humidity, wind speed
  - Rain probability indicators

### API Client Usage
```typescript
import { weatherAPI } from '@/lib/api';

// Get current weather
const weather = await weatherAPI.getCurrent(lat, lon);

// Get forecast
const forecast = await weatherAPI.getForecast(lat, lon);
```

---

## Module 4: AI Insights 🤖

### Backend Endpoints

#### GET /api/farmer/ai/recommendations
Get AI-powered crop recommendations
```json
{
  "recommendations": [
    {
      "type": "planting",
      "crop": "Rice",
      "confidence": 85,
      "reason": "Favorable weather and soil conditions",
      "action": "Plant rice in the next 2 weeks",
      "expectedBenefit": "15-20% higher yield than average",
      "priority": "high"
    }
  ],
  "generatedAt": "2024-01-15T10:00:00Z"
}
```

#### GET /api/farmer/ai/price-forecast
Get AI price predictions
```json
{
  "forecasts": [
    {
      "crop": "Wheat",
      "currentPrice": 2100,
      "predictedPrice": 2250,
      "change": 150,
      "changePercent": 7.1,
      "timeframe": "Next 30 days",
      "confidence": 78,
      "factors": [
        "Seasonal demand increase",
        "Export opportunities",
        "Limited supply"
      ]
    }
  ]
}
```

#### GET /api/farmer/ai/insights
Get general farming insights and tips
```json
{
  "tips": [
    {
      "category": "Irrigation",
      "title": "Optimize Water Usage",
      "description": "Consider drip irrigation for 30% water savings",
      "impact": "high"
    }
  ]
}
```

### Frontend Component
- **File**: `client/src/components/dashboard/FarmerAIInsights.tsx`
- **Features**:
  - Three tabs: Recommendations, Price Forecasts, Smart Tips
  - Confidence scoring
  - Priority indicators
  - Expected benefits display
  - Key factors analysis
  - Impact ratings
  - Actionable insights

### API Client Usage
```typescript
import { aiAPI } from '@/lib/api';

// Get recommendations
const recs = await aiAPI.getRecommendations();

// Get price forecasts
const forecasts = await aiAPI.getPriceForecasts();

// Get insights
const insights = await aiAPI.getInsights();
```

---

## Module 5: My Profile 👤

### Backend Endpoints

#### GET /api/user/profile
Get user profile
```json
{
  "id": "user-123",
  "email": "farmer@example.com",
  "name": "John Farmer",
  "role": "farmer",
  "phone": "+91-9876543210",
  "location": "Punjab, India",
  "farmSize": "10 acres",
  "farmType": "Mixed farming",
  "bio": "Organic farmer",
  "preferences": {
    "notifications": true,
    "language": "en"
  },
  "createdAt": "2023-01-01T00:00:00Z",
  "isVerified": true
}
```

#### PUT /api/user/profile
Update user profile

#### PUT /api/user/password
Change password
```json
{
  "currentPassword": "old123",
  "newPassword": "new456"
}
```

#### GET /api/user/preferences
Get user preferences

#### PUT /api/user/preferences
Update user preferences

### Frontend Component
- **File**: `client/src/components/dashboard/UserProfile.tsx`
- **Features**:
  - Profile information display
  - Edit mode with form validation
  - Avatar upload
  - Password change
  - Preferences management
  - Role-specific fields (farm size, farm type)
  - Account statistics

### API Client Usage
```typescript
import { profileAPI } from '@/lib/api';

// Get profile
const profile = await profileAPI.get();

// Update profile
await profileAPI.update({
  name: 'John Doe',
  phone: '+91-9876543210'
});

// Change password
await profileAPI.updatePassword('oldPass', 'newPass');

// Get/Update preferences
const prefs = await profileAPI.getPreferences();
await profileAPI.updatePreferences({ theme: 'dark' });
```

---

## Dashboard Overview

### Stats Endpoint
#### GET /api/farmer/stats
Get farmer dashboard statistics
```json
{
  "totalArea": 15.5,
  "totalCrops": 8,
  "growingCrops": 5,
  "harvestedCrops": 3,
  "expectedYield": 45.5,
  "totalRevenue": 125000,
  "soilMoisture": 68,
  "farmSize": "15 acres",
  "farmType": "Mixed farming",
  "location": "Punjab, India",
  "crops": [...]
}
```

#### GET /api/farmer/tasks
Get upcoming tasks
```json
[
  {
    "id": 1,
    "task": "Irrigate wheat field",
    "date": "2024-01-16",
    "status": "pending"
  }
]
```

Query Parameters:
- `limit`: Number of tasks to return

### Frontend Component
- **File**: `client/src/components/dashboard/FarmerOverview.tsx`
- **Features**:
  - Personalized greeting
  - Key metrics cards
  - Active crops overview
  - Upcoming tasks list
  - Weather widget
  - Quick actions

---

## API Client Configuration

### File: `client/src/lib/api.ts`

### Features
1. **Axios Instance**
   - Base URL: `/api`
   - `withCredentials: true` for session cookies
   - Default headers

2. **Request Interceptor**
   - Adds authentication tokens
   - Logs requests in development

3. **Response Interceptor**
   - Handles 401 (redirects to login)
   - Global error logging

4. **Error Handling Helper**
```typescript
export function handleAPIError(error: any): string {
  if (axios.isAxiosError(error)) {
    if (error.response) {
      return error.response.data?.message || 
             error.response.data?.error || 
             'Server error occurred';
    }
    if (error.request) {
      return 'Network error. Please check your connection.';
    }
  }
  return 'An unexpected error occurred';
}
```

### Usage in Components
```typescript
import { cropsAPI, handleAPIError } from '@/lib/api';
import { useToast } from '@/hooks/use-toast';

try {
  const response = await cropsAPI.getAll();
  // Handle success
} catch (error) {
  const errorMessage = handleAPIError(error);
  toast({
    title: "Error",
    description: errorMessage,
    variant: "destructive",
  });
}
```

---

## Navigation & Routing

### Dashboard Routes
- `/dashboard/farmer` - Overview
- `/dashboard/farmer/crops` - My Crops
- `/dashboard/farmer/market` - Market Prices
- `/dashboard/farmer/weather` - Weather
- `/dashboard/farmer/ai-insights` - AI Insights
- `/dashboard/farmer/profile` - Profile

### File: `client/src/pages/dashboard/FarmerDashboard.tsx`
Handles routing between different dashboard views using wouter router.

---

## Authentication

### Session-Based Auth
- Uses Flask-Login for session management
- Cookies sent with `withCredentials: true`
- Automatic 401 redirect to login page
- Protected routes check authentication state

### Auth Context
```typescript
const { user, isLoading } = useAuth();

if (!user && !isLoading) {
  // Redirect to login
}
```

---

## Database Schema

### Users Table
```sql
CREATE TABLE users (
  id VARCHAR PRIMARY KEY,
  email VARCHAR UNIQUE NOT NULL,
  password_hash VARCHAR NOT NULL,
  name VARCHAR NOT NULL,
  role VARCHAR NOT NULL,
  phone VARCHAR,
  location VARCHAR,
  farm_size VARCHAR,
  farm_type VARCHAR,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

### Crops Table
```sql
CREATE TABLE crops (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id VARCHAR NOT NULL,
  crop_name VARCHAR NOT NULL,
  variety VARCHAR,
  area_planted REAL NOT NULL,
  planting_date DATE,
  expected_harvest DATE,
  status VARCHAR DEFAULT 'growing',
  notes TEXT,
  FOREIGN KEY (user_id) REFERENCES users(id)
);
```

### Market Prices Table
```sql
CREATE TABLE market_prices (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  crop_name VARCHAR NOT NULL,
  price REAL NOT NULL,
  unit VARCHAR DEFAULT 'quintal',
  market VARCHAR NOT NULL,
  state VARCHAR,
  district VARCHAR,
  date DATE NOT NULL,
  source VARCHAR
);
```

---

## Environment Variables

### Required Variables
```bash
# Flask
FLASK_SECRET_KEY=your-secret-key-here
DATABASE_URL=postgresql://user:pass@localhost/dbname

# OpenWeather API
OPENWEATHER_API_KEY=your-api-key-here

# Optional
OPENAI_API_KEY=your-openai-key  # For AI features
```

---

## Installation & Setup

### Backend Setup
```bash
cd server
pip install -r requirements.txt
python app.py
```

### Frontend Setup
```bash
cd client
npm install
npm run dev
```

### Full Stack (Production)
```bash
npm run build
npm start
```

---

## Testing

### Manual Testing Checklist

#### Module 1: My Crops
- [ ] View all crops
- [ ] Add new crop
- [ ] Edit existing crop
- [ ] Delete crop
- [ ] Growth stage calculation
- [ ] Yield prediction display

#### Module 2: Market Prices
- [ ] View all prices
- [ ] Filter by crop
- [ ] Filter by location
- [ ] Price trend display
- [ ] MSP comparison

#### Module 3: Weather
- [ ] Current weather display
- [ ] 7-day forecast
- [ ] Weather alerts
- [ ] Farming suggestions
- [ ] GPS location

#### Module 4: AI Insights
- [ ] View recommendations
- [ ] View price forecasts
- [ ] View smart tips
- [ ] Confidence scoring

#### Module 5: Profile
- [ ] View profile
- [ ] Edit profile
- [ ] Change password
- [ ] Update preferences

---

## Common Issues & Solutions

### 401 Unauthorized
- **Cause**: Session expired or not authenticated
- **Solution**: Automatic redirect to login page via interceptor

### CORS Errors
- **Cause**: Frontend and backend on different ports
- **Solution**: CORS is configured in Flask with `supports_credentials=True`

### Data Not Loading
- **Cause**: Backend API not running
- **Solution**: Ensure Flask server is running on correct port

### TypeScript Errors
- **Cause**: Missing type definitions
- **Solution**: All API responses are properly typed

---

## Performance Optimizations

1. **React Query Caching**
   - Stats: 5 minute cache
   - Prices: 10 minute cache
   - Weather: 10 minute cache
   - AI Insights: 30 minute cache

2. **Pagination**
   - Market prices: Limit to 20 results
   - Tasks: Limit to 5 results

3. **Lazy Loading**
   - Components loaded on-demand via routing

4. **Optimistic Updates**
   - Immediate UI updates on mutations
   - Automatic rollback on failure

---

## Security Features

1. **Authentication**
   - Session-based with secure cookies
   - Password hashing (bcrypt)
   - CSRF protection

2. **Authorization**
   - Role-based access control
   - User can only access their own data
   - Protected endpoints check user ID

3. **Input Validation**
   - Frontend form validation
   - Backend request validation
   - SQL injection prevention (SQLAlchemy ORM)

4. **Error Handling**
   - No sensitive data in error messages
   - Generic error responses
   - Detailed logging for debugging

---

## Future Enhancements

1. **Real-time Features**
   - WebSocket for live price updates
   - Push notifications for weather alerts

2. **Advanced AI**
   - Computer vision for crop health
   - Predictive analytics for yield
   - Automated recommendations

3. **Mobile App**
   - React Native implementation
   - Offline support
   - Camera integration

4. **Integrations**
   - Payment gateways
   - IoT sensor data
   - Government schemes API

---

## Support & Documentation

### Additional Resources
- API Documentation: `/api/docs` (if Swagger enabled)
- Component Storybook: `npm run storybook`
- Database Migrations: `flask db upgrade`

### Contact
For issues or questions, please contact the development team.

---

**Last Updated**: January 2024  
**Version**: 1.0.0  
**Status**: Production Ready ✅
