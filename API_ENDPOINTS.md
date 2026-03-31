# Agricultural Connect - Complete API Endpoints Reference

## Overview
All API endpoints are served at `http://localhost:5000` during development. Endpoints marked with 🔒 require authentication.

---

## Authentication Endpoints

### 1. Register User
- **Endpoint:** `POST /api/auth/register`
- **Auth Required:** ❌ No
- **Description:** Register a new user (farmer, distributor, or consumer)
- **Request Body:**
```json
{
  "email": "user@example.com",
  "password": "password123",
  "name": "User Name",
  "role": "farmer|distributor|consumer",
  "phone": "+919876543210",
  "location": "Tamil Nadu"
}
```
- **Response:** User object with ID and details
- **Status Codes:** 201 (Created), 400 (Bad Request), 500 (Server Error)

### 2. Login
- **Endpoint:** `POST /api/auth/login`
- **Auth Required:** ❌ No
- **Description:** Authenticate user and create session
- **Request Body:**
```json
{
  "email": "user@example.com",
  "password": "password123"
}
```
- **Response:** User object with session
- **Status Codes:** 200 (OK), 401 (Unauthorized), 500 (Server Error)

### 3. Get Current User
- **Endpoint:** `GET /api/auth/me` 🔒
- **Auth Required:** ✅ Yes
- **Description:** Get current authenticated user's information
- **Response:** User object
- **Status Codes:** 200 (OK), 401 (Unauthorized)

### 4. Logout
- **Endpoint:** `POST /api/auth/logout` 🔒
- **Auth Required:** ✅ Yes
- **Description:** Logout and destroy session
- **Response:** `{ "message": "Logged out successfully" }`
- **Status Codes:** 200 (OK), 500 (Server Error)

### 5. Send OTP
- **Endpoint:** `POST /api/auth/send-otp`
- **Auth Required:** ❌ No
- **Description:** Send OTP to email for account verification during registration
- **Request Body:**
```json
{
  "email": "user@example.com",
  "password": "password123",
  "name": "User Name",
  "role": "farmer",
  "phone": "+919876543210",
  "location": "Tamil Nadu"
}
```
- **Response:** `{ "success": true, "message": "OTP sent", "email": "user@example.com" }`
- **Status Codes:** 200 (OK), 400 (Bad Request), 500 (Server Error)

### 6. Verify OTP
- **Endpoint:** `POST /api/auth/verify-otp`
- **Auth Required:** ❌ No
- **Description:** Verify OTP and complete registration
- **Request Body:**
```json
{
  "email": "user@example.com",
  "otp": "123456",
  "password": "password123"
}
```
- **Response:** User object (account created)
- **Status Codes:** 200 (OK), 400 (Bad Request), 401 (Unauthorized), 500 (Server Error)

### 7. Resend OTP
- **Endpoint:** `POST /api/auth/resend-otp`
- **Auth Required:** ❌ No
- **Description:** Resend OTP if not received
- **Request Body:**
```json
{
  "email": "user@example.com"
}
```
- **Response:** `{ "success": true, "message": "OTP sent" }`
- **Status Codes:** 200 (OK), 400 (Bad Request), 500 (Server Error)

---

## User Profile Endpoints

### 1. Get User Profile
- **Endpoint:** `GET /api/user/profile` 🔒
- **Auth Required:** ✅ Yes
- **Description:** Get authenticated user's full profile
- **Response:** User object with all details
- **Status Codes:** 200 (OK), 401 (Unauthorized)

### 2. Update User Profile
- **Endpoint:** `PUT /api/user/profile` 🔒
- **Auth Required:** ✅ Yes
- **Description:** Update user profile information
- **Request Body:**
```json
{
  "name": "Updated Name",
  "phone": "+919876543210",
  "location": "New Location",
  "bio": "User bio",
  "avatarUrl": "emoji or URL",
  "companyName": "Company Name (Distributor)",
  "gstin": "GSTIN (Distributor)",
  "farmSize": "5 acres (Farmer)",
  "farmType": "Organic (Farmer)",
  "deliveryAddress": "Address (Consumer)",
  "preferences": {}
}
```
- **Response:** `{ "message": "Profile updated successfully", "user": {...} }`
- **Status Codes:** 200 (OK), 401 (Unauthorized), 500 (Server Error)

---

## Farmer Endpoints

### 1. Get Farmer Stats 🔒
- **Endpoint:** `GET /api/farmer/stats`
- **Auth Required:** ✅ Yes
- **Description:** Get farmer dashboard statistics
- **Response:**
```json
{
  "totalCrops": 5,
  "totalFields": 3,
  "activeListings": 2,
  "totalEarnings": 50000
}
```
- **Status Codes:** 200 (OK), 401 (Unauthorized)

### 2. Get Farmer Crops 🔒
- **Endpoint:** `GET /api/farmer/crops`
- **Auth Required:** ✅ Yes
- **Description:** Get all crops for farmer
- **Response:** Array of crop objects
- **Status Codes:** 200 (OK), 401 (Unauthorized)

### 3. Add New Crop 🔒
- **Endpoint:** `POST /api/farmer/crops`
- **Auth Required:** ✅ Yes
- **Description:** Add a new crop to farm
- **Request Body:**
```json
{
  "name": "Tomato",
  "variety": "Hybrid",
  "areaInAcres": 2.5,
  "plantingDate": "2024-01-15",
  "expectedHarvestDate": "2024-05-15",
  "waterRequirement": "Medium"
}
```
- **Response:** Created crop object
- **Status Codes:** 201 (Created), 400 (Bad Request), 401 (Unauthorized)

### 4. Delete Crop 🔒
- **Endpoint:** `DELETE /api/farmer/crops/:id`
- **Auth Required:** ✅ Yes
- **Description:** Delete a crop
- **Response:** `{ "message": "Crop deleted" }`
- **Status Codes:** 200 (OK), 404 (Not Found), 401 (Unauthorized)

### 5. Get Farmer Fields 🔒
- **Endpoint:** `GET /api/farmer/fields`
- **Auth Required:** ✅ Yes
- **Description:** Get all fields/plots for farmer
- **Response:** Array of field objects
- **Status Codes:** 200 (OK), 401 (Unauthorized)

### 6. Add Field Location 🔒
- **Endpoint:** `POST /api/farmer/fields`
- **Auth Required:** ✅ Yes
- **Description:** Add a new field location
- **Request Body:**
```json
{
  "name": "North Field",
  "latitude": 11.0168,
  "longitude": 76.9558,
  "areaInAcres": 5,
  "soilType": "Black Soil"
}
```
- **Response:** Created field object
- **Status Codes:** 201 (Created), 400 (Bad Request), 401 (Unauthorized)

### 7. Delete Field 🔒
- **Endpoint:** `DELETE /api/farmer/fields/:id`
- **Auth Required:** ✅ Yes
- **Description:** Delete a field
- **Response:** `{ "message": "Field deleted" }`
- **Status Codes:** 200 (OK), 404 (Not Found), 401 (Unauthorized)

### 8. Get Tasks 🔒
- **Endpoint:** `GET /api/farmer/tasks`
- **Auth Required:** ✅ Yes
- **Description:** Get pending farming tasks
- **Response:** Array of task objects
- **Status Codes:** 200 (OK), 401 (Unauthorized)

### 9. Get Field Listings 🔒
- **Endpoint:** `GET /api/farmer/listings`
- **Auth Required:** ✅ Yes
- **Description:** Get farmer's current field listings
- **Response:** Array of field listing objects
- **Status Codes:** 200 (OK), 401 (Unauthorized), 500 (Server Error)

---

## Distributor Endpoints

### 1. Get Distributor Stats 🔒
- **Endpoint:** `GET /api/distributor/stats`
- **Auth Required:** ✅ Yes
- **Description:** Get distributor dashboard statistics
- **Response:**
```json
{
  "totalProducts": 25,
  "totalOrders": 150,
  "totalSales": 500000,
  "activeListings": 20
}
```
- **Status Codes:** 200 (OK), 401 (Unauthorized), 500 (Server Error)

### 2. Get Inventory 🔒
- **Endpoint:** `GET /api/distributor/inventory`
- **Auth Required:** ✅ Yes
- **Description:** Get current inventory
- **Response:** Array of inventory items
- **Status Codes:** 200 (OK), 401 (Unauthorized)

### 3. Add Inventory 🔒
- **Endpoint:** `POST /api/distributor/inventory`
- **Auth Required:** ✅ Yes
- **Description:** Add stock to inventory
- **Request Body:**
```json
{
  "productId": 1,
  "quantity": 100,
  "pricePerUnit": 25
}
```
- **Response:** Created inventory object
- **Status Codes:** 201 (Created), 400 (Bad Request), 401 (Unauthorized)

### 4. Get Orders 🔒
- **Endpoint:** `GET /api/distributor/orders`
- **Auth Required:** ✅ Yes
- **Description:** Get all orders received
- **Response:** Array of order objects
- **Status Codes:** 200 (OK), 401 (Unauthorized)

---

## Consumer Endpoints

### 1. Get Orders 🔒
- **Endpoint:** `GET /api/consumer/orders`
- **Auth Required:** ✅ Yes
- **Description:** Get consumer's order history
- **Response:** Array of order objects
- **Status Codes:** 200 (OK), 401 (Unauthorized)

---

## Market/Mandi Price Endpoints

### 1. Get Market Prices
- **Endpoint:** `GET /api/market/prices`
- **Auth Required:** ❌ No
- **Query Parameters:**
  - `lat` (optional): Latitude for location-based prices
  - `lon` (optional): Longitude for location-based prices
  - `category` (optional): Filter by category (Vegetables, Fruits, Grains, Pulses)
  - `limit` (optional): Limit number of results
- **Description:** Get current mandi prices for all products
- **Response:**
```json
{
  "prices": [
    {
      "id": 1,
      "name": "Tomato",
      "category": "Vegetables",
      "price": 25,
      "unit": "kg",
      "trend": 5.2,
      "trending": true,
      "seasonalPeak": "June-August",
      "location": "Tamil Nadu",
      "dataSource": "Agmarknet",
      "confidence": "High"
    }
  ],
  "confidence": "High",
  "source": "Agmarknet official mix",
  "lastSynced": "2024-01-03T...",
  "location": { "display": "Tamil Nadu" }
}
```
- **Caching:** 300 seconds
- **Status Codes:** 200 (OK), 500 (Server Error)

### 2. Get Mandi Price for Product
- **Endpoint:** `GET /api/market/mandi-price`
- **Auth Required:** ❌ No
- **Query Parameters:**
  - `productName` (required): Name of product
  - `state` (optional): State name
- **Description:** Get guardrail prices for specific product
- **Response:**
```json
{
  "productName": "Tomato",
  "state": "Tamil Nadu",
  "currentPrice": 25,
  "minAllowedPrice": 21.25,
  "maxAllowedPrice": 28.75,
  "unit": "kg",
  "lastUpdated": "2024-01-03T...",
  "dataSource": "Agmarknet"
}
```
- **Caching:** 300 seconds
- **Status Codes:** 200 (OK), 400 (Bad Request), 404 (Not Found), 500 (Server Error)

### 3. Get Price Chart Data
- **Endpoint:** `GET /api/market/price-chart/:productName`
- **Auth Required:** ❌ No
- **Query Parameters:**
  - `months` (optional): Number of months for history (default: 6)
- **Description:** Get historical price data for charting
- **Response:** Array of price history with dates
- **Caching:** 300 seconds
- **Status Codes:** 200 (OK), 404 (Not Found), 500 (Server Error)

### 4. Get Full Price History
- **Endpoint:** `GET /api/market/price-history`
- **Auth Required:** ❌ No
- **Description:** Get complete price history for all products
- **Response:** Array of price history for all products
- **Caching:** 300 seconds
- **Status Codes:** 200 (OK), 500 (Server Error)

---

## Weather Endpoints

### 1. Get Weather Forecast 🔒
- **Endpoint:** `GET /api/weather/forecast`
- **Auth Required:** ✅ Yes
- **Query Parameters:**
  - `lat` (optional): Latitude for location
  - `lon` (optional): Longitude for location
- **Description:** Get 5-day weather forecast
- **Response:**
```json
{
  "forecast": [
    {
      "date": "2024-01-04",
      "temp_max": 32,
      "temp_min": 24,
      "condition": "Sunny",
      "humidity": 65,
      "precipitation": 0,
      "windSpeed": 12
    }
  ],
  "location": { "lat": 11.0168, "lon": 76.9558 },
  "lastUpdated": "2024-01-03T..."
}
```
- **Caching:** 1800 seconds (30 minutes)
- **Status Codes:** 200 (OK), 401 (Unauthorized), 500 (Server Error)

### 2. Get Current Weather 🔒
- **Endpoint:** `GET /api/weather/current`
- **Auth Required:** ✅ Yes
- **Query Parameters:**
  - `lat` (optional): Latitude for location
  - `lon` (optional): Longitude for location
- **Description:** Get current weather conditions
- **Response:**
```json
{
  "temperature": 28,
  "condition": "Partly Cloudy",
  "humidity": 72,
  "windSpeed": 14,
  "windDirection": "NE",
  "pressure": 1013,
  "visibility": 10,
  "uvIndex": 6,
  "feelsLike": 30,
  "dewPoint": 22,
  "location": { "lat": 11.0168, "lon": 76.9558 },
  "lastUpdated": "2024-01-03T..."
}
```
- **Caching:** 600 seconds (10 minutes)
- **Status Codes:** 200 (OK), 401 (Unauthorized), 500 (Server Error)

---

## Order Endpoints

### 1. Create Order 🔒
- **Endpoint:** `POST /api/orders`
- **Auth Required:** ✅ Yes
- **Description:** Create a new order
- **Request Body:**
```json
{
  "productId": 1,
  "quantity": 50,
  "totalPrice": 1250,
  "distributorId": "user-uuid"
}
```
- **Response:** Created order object
- **Status Codes:** 201 (Created), 400 (Bad Request), 401 (Unauthorized)

---

## Product Endpoints

### 1. Get All Products
- **Endpoint:** `GET /api/products`
- **Auth Required:** ❌ No
- **Description:** Get all available products
- **Response:** Array of product objects
- **Status Codes:** 200 (OK), 500 (Server Error)

### 2. Get Product Details
- **Endpoint:** `GET /api/products/:id`
- **Auth Required:** ❌ No
- **Description:** Get details for specific product
- **Response:** Product object
- **Status Codes:** 200 (OK), 404 (Not Found), 500 (Server Error)

### 3. Get Product Price History
- **Endpoint:** `GET /api/products/:id/price-history`
- **Auth Required:** ❌ No
- **Description:** Get historical prices for product
- **Response:** Array of price history objects
- **Status Codes:** 200 (OK), 404 (Not Found), 500 (Server Error)

---

## AI Endpoints

### 1. AI Chat 🔒
- **Endpoint:** `POST /api/ai/chat`
- **Auth Required:** ✅ Yes
- **Description:** Chat with AI for farming advice
- **Request Body:**
```json
{
  "message": "How should I water tomatoes?"
}
```
- **Response:** AI response message
- **Status Codes:** 200 (OK), 401 (Unauthorized), 500 (Server Error)

### 2. Farm Insights 🔒
- **Endpoint:** `POST /api/ai/farm-insights`
- **Auth Required:** ✅ Yes
- **Description:** Get AI insights about farm
- **Request Body:**
```json
{
  "farmData": {}
}
```
- **Response:** Insights object
- **Status Codes:** 200 (OK), 401 (Unauthorized), 500 (Server Error)

### 3. Analyze Crop Health 🔒
- **Endpoint:** `POST /api/ai/analyze-crop`
- **Auth Required:** ✅ Yes
- **Description:** Analyze crop health from image/data
- **Request Body:**
```json
{
  "cropName": "Tomato",
  "symptoms": "Wilting leaves"
}
```
- **Response:** Analysis object
- **Status Codes:** 200 (OK), 401 (Unauthorized), 500 (Server Error)

### 4. Crop Recommendations 🔒
- **Endpoint:** `GET /api/ai/crop-recommendations`
- **Auth Required:** ✅ Yes
- **Query Parameters:**
  - `lat` (optional): Latitude
  - `lon` (optional): Longitude
- **Description:** Get AI-powered crop recommendations
- **Response:**
```json
{
  "recommendations": [
    {
      "crop": "Tomato",
      "confidence": 92,
      "reason": "Excellent soil pH and climate match",
      "profitPotential": "High",
      "season": "Kharif"
    }
  ],
  "season": "Kharif",
  "generatedAt": "2024-01-03T..."
}
```
- **Caching:** 3600 seconds (1 hour)
- **Status Codes:** 200 (OK), 401 (Unauthorized), 500 (Server Error)

### 5. Product Recommendations 🔒
- **Endpoint:** `POST /api/ai/recommendations`
- **Auth Required:** ✅ Yes
- **Description:** Get product recommendations
- **Request Body:**
```json
{
  "userProfile": {}
}
```
- **Response:** Recommendations array
- **Status Codes:** 200 (OK), 401 (Unauthorized), 500 (Server Error)

---

## Activity Logging Endpoint

### 1. Log Activity 🔒
- **Endpoint:** `POST /api/activity/log`
- **Auth Required:** ✅ Yes
- **Description:** Log user activity for analytics
- **Request Body:**
```json
{
  "action": "viewed_market_prices",
  "details": {}
}
```
- **Response:** `{ "message": "Activity logged successfully" }`
- **Status Codes:** 200 (OK), 401 (Unauthorized), 500 (Server Error)

---

## Regional Data Endpoints

### 1. Get TN Admin Dropdown Data
- **Endpoint:** `GET /api/tn/admin-dropdown`
- **Auth Required:** ❌ No
- **Description:** Get Tamil Nadu administrative divisions
- **Query Parameters:**
  - `level` (optional): Level of hierarchy (state, district, taluk, village)
  - `parentCode` (optional): Parent region code
- **Response:** Array of administrative regions
- **Status Codes:** 200 (OK), 500 (Server Error)

---

## Error Handling

All endpoints return errors in the following format:

```json
{
  "message": "Error description",
  "code": "ERROR_CODE" (optional)
}
```

### Common HTTP Status Codes:
- `200`: OK - Request successful
- `201`: Created - Resource created successfully
- `304`: Not Modified - Cached response
- `400`: Bad Request - Invalid input
- `401`: Unauthorized - Authentication required or failed
- `404`: Not Found - Resource not found
- `500`: Server Error - Internal server error

---

## Authentication

Most endpoints (marked with 🔒) require authentication via session cookies. Authentication is handled through:

1. **Login** → Creates HTTP-only session cookie
2. **Requests** → Include session cookie with `credentials: 'include'`
3. **Logout** → Destroys session

---

## Rate Limiting & Caching

- Public endpoints have 5-minute caching (300s)
- Weather endpoints have 10-30 minute caching
- AI endpoints have 1-hour caching (3600s)
- No explicit rate limiting (consider adding for production)

---

## Testing Endpoints

You can test these endpoints using:
- **Frontend Application:** http://localhost:5173
- **API Base URL:** http://localhost:5000
- **Tools:** Postman, Thunder Client, curl

---

**Last Updated:** January 3, 2026
**Version:** 1.0.0
