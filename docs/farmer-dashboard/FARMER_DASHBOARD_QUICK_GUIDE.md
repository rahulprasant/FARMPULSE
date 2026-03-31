# Farmer Dashboard - Feature Reference Guide

## Dashboard Structure

```
Farmer Dashboard
├── Header
│   ├── Greeting (Good Morning/Afternoon/Evening)
│   ├── User Name
│   └── Farm Location & Details
│
├── Quick Stats (4 Cards)
│   ├── Total Farm Area
│   ├── Crop Status (Growing/Harvested)
│   ├── Expected Revenue
│   └── Soil Condition
│
└── Tabbed Interface
    ├── CROPS TAB
    │   ├── Add Crop Button
    │   └── Crop Cards Grid
    │       ├── Crop Name & Area
    │       ├── Status Badge
    │       ├── Growth Progress Bar
    │       ├── Health Score Bar
    │       ├── Planting & Harvest Dates
    │       └── Days Remaining
    │
    ├── FARM DETAILS TAB
    │   ├── Farm Information Card
    │   │   ├── Location
    │   │   ├── Farm Size
    │   │   ├── Farm Type
    │   │   └── Total Area
    │   ├── Soil & Water Card
    │   │   └── Soil Moisture with Progress
    │   ├── Statistics Card
    │   │   ├── Total Crops
    │   │   ├── Growing Count
    │   │   ├── Harvested Count
    │   │   └── Expected Yield
    │   └── Quick Update Card
    │       └── Update Button → Dialog
    │
    ├── MARKETS TAB
    │   ├── Price Chart Component
    │   └── Live Market Prices List
    │       ├── Crop Name
    │       ├── Category
    │       ├── Current Price
    │       ├── Price Trend (%)
    │       └── Trending Indicator
    │
    └── TASKS TAB
        ├── Add Task Button
        └── Task Cards List
            ├── Task Description
            ├── Due Date
            ├── Status Badge
            └── Status Indicator

```

## Component Features

### 1. Crop Cards (Crops Tab)

**Visual Information:**
- Emoji indicator (🌱 growing, 🌾 harvested, 🌿 planning)
- Crop name and area
- Status badge with color

**Progress Indicators:**
- Growth Progress Bar: 0-100%
- Health Score: 0-100
- Both shown with percentage

**Time Information:**
- Planted date
- Harvest date or days remaining
- Color-coded urgency:
  - Orange: Days remaining
  - Red: Overdue
  - Green: Successfully harvested

**Interaction:**
- Click card to open detailed modal
- Shows full crop information
- Color-coded status badges

### 2. Farm Details Section

**Farm Information Card:**
- Location (from GPS or manual entry)
- Farm size (acres)
- Farm type (Mixed, Organic, etc.)
- Total cultivation area

**Soil & Water Card:**
- Soil Moisture percentage
- Progress bar with color coding
- Status recommendations

**Statistics Card:**
- Total crops count
- Growing crops (blue)
- Harvested crops (green)
- Expected yield in tons

**Update Card:**
- Single button to update all stats
- Opens dialog with form fields

### 3. Market Prices (Markets Tab)

**Features:**
- Location badge showing market area
- Crop name and category
- Current price per unit
- Trend indicator with percentage
- Color coding:
  - Red ↑: Price going up
  - Green ↓: Price going down
  - Gray →: Price stable

**Trending Crops:**
- 🔥 Hot symbol for trending crops
- Helps identify high-demand crops

### 4. Task Management (Tasks Tab)

**Task Cards:**
- Colored status indicator dot
- Task description
- Due date with calendar icon
- Status badge

**Status Types:**
- Pending (Yellow)
- In Progress (Blue)
- Completed (Green)

**Empty State:**
- Friendly message
- Call-to-action button

## Color & Status Coding

### Crop Status Colors
| Status | Color | Emoji |
|--------|-------|-------|
| Growing | Blue | 🌱 |
| Harvested | Green | 🌾 |
| Planning | Purple | 🌿 |

### Health/Soil Indicators
| Level | Color | Status |
|-------|-------|--------|
| High (60-100) | Green | 🟢 Optimal |
| Medium (30-60) | Yellow | 🟡 Moderate |
| Low (0-30) | Red | 🔴 Low |

### Task Status
| Status | Color | Dot |
|--------|-------|-----|
| Completed | Green | 🟢 |
| Pending | Yellow | 🟡 |
| In Progress | Blue | 🔵 |

## Icons Used

| Icon | Purpose |
|------|---------|
| 🌾 | Crop/Yield |
| 💰 | Revenue/Money |
| 💧 | Water/Soil |
| 📈 | Trending/Growth |
| ➕ | Add/Create |
| 📍 | Location |
| 🍃 | Farm/Agriculture |
| 📅 | Calendar/Date |
| ⚡ | Quick Actions |
| 🟢/🟡/🔴 | Status Indicators |

## Buttons & Actions

### Primary Buttons
- Add Crop (Crops Tab)
- Add Task (Tasks Tab)
- Update Farm Data (Farm Details)

### Dialog Forms

**Add Crop Form:**
```
Crop Name         [text input]
Area Planted      [number] acres
Planting Date     [date picker]
Expected Harvest  [date picker]
[Add Crop Button]
```

**Update Stats Form:**
```
Expected Yield    [number] tons
Total Revenue     [currency] ₹
Soil Moisture     [number] %
Notes             [text input]
[Save Changes Button]
```

**Add Task Form:**
```
Task Description  [text input]
Due Date          [date picker]
[Add Task Button]
```

## Data Display Formats

### Numbers
- Area: `25.5 acres`
- Revenue: `₹225,000`
- Yield: `45 tons`
- Moisture: `65%`
- Health: `85/100`

### Dates
- Format: `MM/DD/YYYY`
- Example: `12/18/2025`

### Percentages
- Display: `XX%`
- With indicators: `↑ 5%` or `↓ 3%`

### Trends
- Up: `↑ Red color`
- Down: `↓ Green color`
- Stable: `→ Gray color`

## Mobile Responsiveness

### Layout Breakpoints
- **Mobile (<768px)**
  - Single column grid
  - Full-width cards
  - Stacked forms

- **Tablet (768px-1024px)**
  - 2-column grid
  - Optimized spacing

- **Desktop (>1024px)**
  - 3-4 column grid
  - Full horizontal layout

### Touch Interactions
- Large tap targets (44px minimum)
- Responsive buttons
- Swipe-friendly modals

## Accessibility Features

- **Semantic HTML**: Proper heading hierarchy
- **Color + Icons**: Not relying on color alone
- **Clear Labels**: All inputs labeled
- **Status Indicators**: Both color and text/symbols
- **Keyboard Navigation**: Tab through forms
- **ARIA Labels**: Screen reader support

## Performance Notes

- **Cache Duration**: 5-10 minutes
- **Load Time**: 2-3 seconds typical
- **Image Optimization**: Minimal images (icons only)
- **API Optimization**: Paginated results (10 per page)

## Customization Options

### Theme Colors
- Primary: Blue (Farm/Growing)
- Secondary: Green (Harvest/Success)
- Accent: Purple (Additional info)
- Danger: Red (Alerts/Low values)

### Font Sizes
- Heading: 32px
- Subheading: 24px
- Card Title: 18px
- Body: 14px
- Caption: 12px

### Spacing
- Card Gap: 16px
- Padding: 16-24px
- Border Radius: 8px

## Quick Tips for Users

1. **Add Multiple Crops**: Create separate entries for each crop type and location
2. **Update Soil Data**: Check moisture weekly for optimal irrigation
3. **Track Tasks**: Create tasks when you apply fertilizer, water, or spray pesticides
4. **Monitor Health**: Health score helps identify stressed crops
5. **Check Markets**: Market prices update regularly for better selling decisions
6. **Use Crop Details**: Click crops to get detailed growth information

## Troubleshooting Quick Links

- **No crops showing?** → Check login and permissions
- **Missing prices?** → Enable location services
- **Tasks not saving?** → Check internet connection
- **Stats not updating?** → Refresh page or check backend

## API Endpoints Reference

| Endpoint | Method | Purpose |
|----------|--------|---------|
| `/api/farmer/stats` | GET | Fetch farm statistics |
| `/api/farmer/stats` | PUT | Update statistics |
| `/api/farmer/crops` | GET | Get all crops |
| `/api/farmer/crops` | POST | Create new crop |
| `/api/farmer/tasks` | GET | Get tasks |
| `/api/farmer/tasks` | POST | Create task |
| `/api/market/prices` | GET | Get market prices |

---

**Last Updated:** December 18, 2025
**Version:** 2.0 (Enhanced)
**Compatibility:** All browsers, responsive mobile design
