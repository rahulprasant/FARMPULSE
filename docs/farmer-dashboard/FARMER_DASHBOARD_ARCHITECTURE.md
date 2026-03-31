# Farmer Dashboard - Visual Flow & Architecture

## 🎨 UI Layout

```
┌─────────────────────────────────────────────────────────────┐
│  Good Morning, Farmer Name 🌾                              │
│  Farm in Tamil Nadu • 25 acres • Mixed Cropping            │
└─────────────────────────────────────────────────────────────┘

┌──────────────┬──────────────┬──────────────┬──────────────┐
│  25.5 acres  │ 2 Growing    │ ₹225,000     │ 65% Moisture │
│   Total Area │ 1 Harvested  │ Expected Rev │ 🟢 Optimal   │
└──────────────┴──────────────┴──────────────┴──────────────┘

┌─────────────────────────────────────────────────────────────┐
│ [Crops] [Farm Details] [Markets] [Tasks]                   │
└─────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────┐
│ CROPS TAB                                        [+ Add Crop]│
├─────────────────────────────────────────────────────────────┤
│                                                               │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐      │
│  │ 🌱 Rice      │  │ 🌱 Wheat     │  │ 🌾 Cotton    │      │
│  │ 10 acres     │  │ 8.5 acres    │  │ 7 acres      │      │
│  │ Growing ▓▓   │  │ Growing ▓▓   │  │ Harvested ✓  │      │
│  │ Health: 75/100│ │ Health: 80/100│ │ Health: 100/100│     │
│  │ 25 days left │  │ 28 days left │  │ Completed    │      │
│  └──────────────┘  └──────────────┘  └──────────────┘      │
│                                                               │
└─────────────────────────────────────────────────────────────┘
```

## 🔄 Data Flow Architecture

```
┌──────────────────┐
│   Farmer User    │
│   (Browser)      │
└────────┬─────────┘
         │
         │ User Actions
         ▼
┌──────────────────────────────────────────┐
│    React Components (TypeScript)         │
│  - FarmerDashboard                       │
│  - Tabs & Cards                          │
│  - Dialogs & Forms                       │
└────────┬─────────────────────────────────┘
         │
         │ useQuery / API Calls
         ▼
┌──────────────────────────────────────────┐
│    React Query (Caching Layer)           │
│  - Automatic cache management            │
│  - Stale time: 5-10 minutes              │
│  - GC time: 10-15 minutes                │
│  - Smart refetching                      │
└────────┬─────────────────────────────────┘
         │
         │ HTTP Requests
         ▼
┌──────────────────────────────────────────┐
│    Backend API (Flask/Python)            │
│  - /api/farmer/stats                     │
│  - /api/farmer/crops                     │
│  - /api/farmer/tasks                     │
│  - /api/market/prices                    │
│  - Request validation & authorization    │
└────────┬─────────────────────────────────┘
         │
         │ Database Queries
         ▼
┌──────────────────────────────────────────┐
│    Database (SQLAlchemy/SQLite)          │
│  - User farm data                        │
│  - Crop information                      │
│  - Task tracking                         │
│  - Market prices                         │
│  - Analytics data                        │
└────────┬─────────────────────────────────┘
         │
         │ JSON Response
         ▼
┌──────────────────────────────────────────┐
│    React Query Cache                     │
│  - Store response                        │
│  - Mark fresh until stale                │
│  - Enable background updates             │
└────────┬─────────────────────────────────┘
         │
         │ Cached Data
         ▼
┌──────────────────────────────────────────┐
│    Component Re-render                   │
│  - Display real data                     │
│  - Update UI with latest info            │
│  - Show loading states                   │
└──────────────────────────────────────────┘
```

## 📊 Tab Navigation Flow

```
Farmer Dashboard
    │
    ├─── CROPS TAB ────────────────────────────┐
    │                                           │
    │    View All Crops                        │
    │    │                                     │
    │    ├─ Crop Card (Grid View)              │
    │    │  ├─ Name, Area, Status              │
    │    │  ├─ Growth Progress                 │
    │    │  ├─ Health Score                    │
    │    │  └─ Dates                           │
    │    │                                     │
    │    ├─ Click Card → Modal                 │
    │    │  └─ Detailed Crop Info              │
    │    │                                     │
    │    └─ [+ Add Crop] Button                │
    │       └─ Form Dialog                     │
    │          ├─ Crop Name                    │
    │          ├─ Area Planted                 │
    │          ├─ Planting Date                │
    │          └─ Expected Harvest             │
    │                                          │
    ├─── FARM DETAILS TAB ──────────────────────┐
    │                                           │
    │    Farm Overview                         │
    │    ├─ Location                           │
    │    ├─ Farm Size                          │
    │    ├─ Farm Type                          │
    │    └─ Total Area                         │
    │                                          │
    │    Soil & Water                          │
    │    ├─ Moisture %                         │
    │    ├─ Progress Bar                       │
    │    └─ Status Text                        │
    │                                          │
    │    Production Statistics                 │
    │    ├─ Total Crops                        │
    │    ├─ Growing                            │
    │    ├─ Harvested                          │
    │    └─ Expected Yield                     │
    │                                          │
    │    Quick Update Card                     │
    │    └─ [Update Farm Data] Button          │
    │       └─ Form Dialog                     │
    │          ├─ Expected Yield               │
    │          ├─ Total Revenue                │
    │          ├─ Soil Moisture                │
    │          └─ Notes                        │
    │                                          │
    ├─── MARKETS TAB ───────────────────────────┐
    │                                           │
    │    Price Chart                           │
    │    └─ Line/Bar visualization             │
    │                                          │
    │    Live Market Prices                    │
    │    ├─ Crop List                          │
    │    │  ├─ Name & Category                 │
    │    │  ├─ Current Price (₹/unit)          │
    │    │  ├─ Trend (↑↓→)                     │
    │    │  └─ 🔥 Trending Badge               │
    │    │                                     │
    │    └─ Location Badge 📍                  │
    │                                          │
    └─── TASKS TAB ─────────────────────────────┐
                                               │
        View All Tasks                        │
        │                                    │
        ├─ Task Card (List View)             │
        │  ├─ Status Dot (colored)           │
        │  ├─ Description                    │
        │  ├─ Due Date 📅                    │
        │  └─ Status Badge                   │
        │                                    │
        └─ [+ Add Task] Button               │
           └─ Form Dialog                    │
              ├─ Description                 │
              └─ Due Date                    │
```

## 🔄 Component Hierarchy

```
FarmerDashboard (Root)
│
├── Header Section
│   ├── Greeting Message
│   ├── User Name
│   └── Farm Location Info
│
├── Stats Row
│   ├── StatCard (Farm Area)
│   ├── StatCard (Crop Status)
│   ├── StatCard (Revenue)
│   └── StatCard (Soil Condition)
│
└── Tabs Component
    │
    ├── Tab 1: CROPS
    │   ├── Add Crop Dialog
    │   │   ├── Form Fields
    │   │   └── Submit Button
    │   │
    │   ├── Crop Cards Grid
    │   │   ├── CropCard Component
    │   │   │   ├── Name & Area
    │   │   │   ├── Status Badge
    │   │   │   ├── Progress Bar
    │   │   │   └── Health Bar
    │   │   │
    │   │   └── Crop Details Modal
    │   │       ├── Large View
    │   │       ├── All Details
    │   │       └── Health Info
    │   │
    │   └── Empty State
    │       ├── Icon
    │       ├── Message
    │       └── CTA Button
    │
    ├── Tab 2: FARM DETAILS
    │   ├── Farm Overview Card
    │   │   ├── Location
    │   │   ├── Size
    │   │   └── Type
    │   │
    │   ├── Soil & Water Card
    │   │   ├── Moisture Label
    │   │   ├── Progress Bar
    │   │   └── Status Text
    │   │
    │   ├── Statistics Card
    │   │   ├── Total Crops
    │   │   ├── Growing Count
    │   │   ├── Harvested Count
    │   │   └── Expected Yield
    │   │
    │   └── Quick Update Card
    │       ├── Button
    │       └── Update Dialog
    │           ├── Yield Input
    │           ├── Revenue Input
    │           ├── Moisture Input
    │           ├── Notes Input
    │           └── Save Button
    │
    ├── Tab 3: MARKETS
    │   ├── PriceChart Component
    │   │   └── Chart Visualization
    │   │
    │   └── Market Prices Card
    │       ├── Location Badge
    │       └── Price List
    │           └── Price Item
    │               ├── Crop Name
    │               ├── Price
    │               ├── Trend
    │               └── Indicator
    │
    └── Tab 4: TASKS
        ├── Add Task Dialog
        │   ├── Description Input
        │   ├── Date Picker
        │   └── Add Button
        │
        ├── Task List
        │   └── Task Card (multiple)
        │       ├── Status Indicator
        │       ├── Description
        │       ├── Due Date
        │       └── Status Badge
        │
        └── Empty State
            ├── Icon
            ├── Message
            └── CTA Button
```

## 📈 Data Transformation Pipeline

```
Raw API Response
    │
    ├─ Data from /api/farmer/stats
    │  ├─ totalArea (raw number)
    │  ├─ totalCrops (count)
    │  ├─ crops[] (array)
    │  └─ ... other fields
    │
    ▼
React Query Processing
    │
    ├─ Parsing JSON
    ├─ Type validation (TypeScript)
    ├─ Cache storage
    └─ Subscribe to updates
    │
    ▼
Component Calculation
    │
    ├─ calculateCropProgress()
    │  └─ (currentTime - plantingDate) / totalDays * 100
    │
    ├─ getDaysRemaining()
    │  └─ (harvestDate - now) / millisPerDay
    │
    ├─ getCropHealthScore()
    │  └─ 100 - (daysRemaining / cycleLength) * factor
    │
    └─ getCropStatusColor()
       └─ Return CSS classes based on status
    │
    ▼
UI Rendering
    │
    ├─ Display calculated values
    ├─ Render progress bars
    ├─ Apply color coding
    └─ Show formatted dates
    │
    ▼
User Sees
    │
    ├─ Crop Name: Rice
    ├─ Status: 🌱 Growing (Blue Badge)
    ├─ Progress: ▓▓▓░░░░░░░ 30%
    ├─ Health: ▓▓▓▓▓▓░░░░ 60/100
    ├─ Planted: 11/15/2025
    └─ Harvest: 28 days remaining (Orange text)
```

## 🎯 State Management

```
Component State:
├─ UI State
│  ├─ showAddCrop: boolean
│  ├─ showAddTask: boolean
│  ├─ showUpdateStats: boolean
│  ├─ showCropDetails: boolean
│  └─ selectedCrop: CropDetail | null
│
├─ Form State
│  ├─ newCrop: { cropName, areaPlanted, plantingDate, expectedHarvest }
│  ├─ newTask: { task, date }
│  ├─ statsUpdate: { expectedYield, totalRevenue, soilMoisture, notes }
│  └─ gpsCoords: { lat, lon } | null
│
└─ Query State (React Query)
   ├─ stats: FarmerStats (cached, 5min stale)
   ├─ marketPrices: Array (cached, 10min stale)
   └─ tasks: Array (cached, 3min stale)
```

## 🔌 API Endpoints Usage

```
On Component Mount:
├─ fetch /api/farmer/stats → Load farm data
├─ fetch /api/market/prices → Load market prices
└─ fetch /api/farmer/tasks → Load tasks

On User Action - Add Crop:
├─ POST /api/farmer/crops (with form data)
└─ Invalidate crops cache → Refetch stats

On User Action - Update Stats:
├─ PUT /api/farmer/stats (with updated data)
└─ Refetch stats query

On User Action - Add Task:
├─ POST /api/farmer/tasks (with task data)
└─ Invalidate tasks cache → Refetch tasks

Continuous:
├─ Every 5 min: Refetch stats (stale)
├─ Every 10 min: Refetch prices (stale)
└─ Every 3 min: Refetch tasks (stale)
```

## 🎨 Visual Hierarchy

```
HEADER (Large 32px)
    Good Morning, Farmer Name 🌾

SUBHEADER (Medium 14px text + icon)
    📍 Farm in Tamil Nadu • 25 acres

STAT CARDS (24px title, 14px description)
    [Card 1]  [Card 2]  [Card 3]  [Card 4]

TAB NAVIGATION (14px)
    [Crops] [Farm Details] [Markets] [Tasks]

TAB CONTENT
    SECTION TITLE (18px)
        Action Button

    CONTENT ITEMS (14px)
        Various components based on tab

    EMPTY STATE (12px + 40px icon)
        Helpful message + CTA
```

## 💡 Key Calculations Reference

```
1. Growth Progress
   input: plantingDate, expectedHarvestDate
   output: 0-100 percentage
   formula: ((now - planted) / (harvest - planted)) * 100

2. Days Remaining
   input: expectedHarvestDate
   output: positive/negative days
   formula: Math.ceil((harvest - now) / ms_per_day)

3. Health Score
   input: cropStatus, daysRemaining
   output: 0-100 score
   logic: harvested=100, growing=100-(days*factor), other=70

4. Status Color
   input: crop status (string)
   output: CSS classes
   mapping: growing→blue, harvested→green, planning→purple
```

---

**Architecture Version:** 2.0  
**Last Updated:** December 18, 2025  
**Status:** Production Ready
