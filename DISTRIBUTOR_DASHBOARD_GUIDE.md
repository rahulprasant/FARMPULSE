# Distributor Dashboard - Production Workflow Guide

## Overview
The Distributor Dashboard has been reconstructed with a clean, logical workflow designed for production use. The 8-module system guides distributors through the complete B2B2C process.

## Navigation Structure

### 1. **Overview** (`/dashboard/distributor`)
- Dashboard homepage with key metrics
- Quick access cards to all modules
- Stats: Active Shipments, Stock Value, Low Stock Alerts, Total Orders
- Recent orders and inventory summary

### 2. **Add Products** (`/dashboard/distributor/add-products`)
**Purpose**: Publish inventory products to consumer marketplace

**Workflow**:
- View all inventory items
- Set selling price for each product (must exceed purchase price)
- Real-time profit margin calculation
- Toggle products active/inactive for marketplace visibility
- Low stock warnings (<10 units)
- Empty state with CTA to Farmers Marketplace

**Key Features**:
- Price validation (selling > purchase)
- Profit margin display
- Stock level indicators
- One-click publish/unpublish

### 3. **Orders** (`/dashboard/distributor/orders`)
**Purpose**: Manage orders from consumers

**Workflow**:
- View pending consumer orders (awaiting response)
- Accept orders → Inventory decreases automatically
- Reject orders → No inventory change
- Track processed orders (accepted/rejected)

**Tabs**:
- Pending: Orders awaiting action
- Processed: Historical accepted/rejected orders

**Order Details**:
- Consumer name and delivery address
- Product, quantity, price
- Accept/Reject actions

### 4. **My Inventory** (`/dashboard/distributor/inventory`)
**Purpose**: Manage stock levels and product details

**Features**:
- View all inventory items
- Current stock levels
- Purchase price (cost from farmers)
- Selling price (price for consumers)
- Active/inactive status
- Low stock alerts
- Update quantities and prices

**Inventory Sources**:
- Accepted farmer orders automatically add to inventory
- Manual inventory adjustments

### 5. **Farmers Marketplace** (`/dashboard/distributor/farmers-marketplace`)
**Purpose**: Buy products from farmers

**Workflow**:
1. Browse farmer-listed products
2. Filter by category
3. Place orders with desired quantity
4. Wait for farmer approval
5. Upon approval → Stock automatically adds to inventory

**Product Cards Show**:
- Product name, category
- Farmer name and location
- Price per unit
- Available quantity
- Order placement form

### 6. **My Orders** (`/dashboard/distributor/my-orders`)
**Purpose**: Track orders placed with farmers

**Status Tracking**:
- **Pending**: Awaiting farmer approval
- **Accepted**: Order approved, stock added to inventory
- **Rejected**: Order declined by farmer

**Summary Metrics**:
- Pending orders count and value
- Accepted orders count and value
- Total spending

**Features**:
- Order history with timestamps
- Farmer details
- Order amounts and quantities
- Visual status indicators

### 7. **Analytics** (`/dashboard/distributor/analytics`)
**Purpose**: Business performance insights and profitability tracking

**Key Metrics**:
- **Total Sales**: Revenue from consumer orders (₹)
- **Total Purchases**: Cost of farmer orders (₹)
- **Net Profit**: Sales - Purchases (₹)
- **Profit Margin**: (Profit / Sales) × 100 (%)
- **Active Products**: Products in marketplace
- **Inventory Value**: Total stock value at purchase price
- **Pending Actions**: Consumer orders awaiting response

**Analytics Sections**:
1. **Top Products**: Best sellers by revenue
2. **Recent Sales**: Latest completed orders
3. **Business Insights**: Smart recommendations
   - Low profit margin warnings
   - No active products alerts
   - Pending order reminders
   - Profit margin health indicators
   - Inventory vs sales balance

**Real-time Calculations**:
- All data computed from actual orders
- No mock data - production ready
- Automatic profit/loss tracking

### 8. **AI Insights** (`/dashboard/distributor/ai-insights`)
**Purpose**: Activity analysis and forecasting

**Features**:
- User activity tracking
- Behavior patterns
- Recommendations based on usage
- Performance trends

### 9. **My Profile** (`/dashboard/distributor/profile`)
**Purpose**: Account settings and profile management

**User Information**:
- Name, email, phone
- Business details
- Profile updates
- Account settings

---

## Complete Workflow Example

### Scenario: Distributor buying and selling tomatoes

1. **Buy from Farmers** (Farmers Marketplace)
   - See: "Tomatoes - 100kg available @ ₹30/kg from Ram Kumar"
   - Order 50kg (₹1,500 total)
   - Status: Pending in My Orders

2. **Farmer Approves** (My Orders)
   - Farmer accepts order
   - 50kg tomatoes automatically added to inventory
   - Purchase price: ₹30/kg

3. **Set Selling Price** (Add Products)
   - Navigate to Add Products
   - See tomatoes in inventory (50kg @ ₹30/kg purchase)
   - Set selling price: ₹45/kg
   - Profit margin shown: 50%
   - Toggle "Active" to publish to marketplace

4. **Consumer Orders** (Orders)
   - Consumer orders 20kg tomatoes
   - Total: ₹900 (20kg × ₹45/kg)
   - Accept order
   - Inventory automatically decreases: 50kg → 30kg

5. **Track Performance** (Analytics)
   - Sales: ₹900
   - Purchase cost: ₹600 (20kg × ₹30/kg)
   - Profit: ₹300
   - Profit margin: 33.3%

6. **Monitor Stock** (My Inventory)
   - Tomatoes: 30kg remaining
   - Low stock warning triggers at <10kg
   - Can reorder from Farmers Marketplace

---

## API Endpoints Used

### Consumer Orders
- `GET /api/marketplace/distributor/consumer-orders`
- `POST /api/marketplace/distributor/consumer-orders/:id/respond`

### Distributor Orders (from Farmers)
- `GET /api/marketplace/distributor/orders`
- `POST /api/marketplace/distributor/orders`

### Inventory Management
- `GET /api/marketplace/distributor/inventory`
- `PUT /api/marketplace/distributor/inventory/:id`

### Farmer Products
- `GET /api/marketplace/farmer/products/all`
- `GET /api/marketplace/farmer/products`

---

## Database Tables

### `distributor_inventory`
- Stores distributor stock
- Columns: distributor_id, product_name, quantity, purchase_price, selling_price, active
- Updated when farmer accepts orders
- Decreased when consumer orders accepted

### `consumer_orders`
- Consumer purchases from distributors
- Columns: consumer_id, distributor_id, product_name, quantity, price_per_unit, total_price, status

### `distributor_orders`
- Distributor purchases from farmers
- Columns: distributor_id, farmer_id, product_name, quantity, price_per_unit, total_price, status

### `farmer_products`
- Products listed by farmers
- Columns: farmer_id, product_name, category, quantity, price_per_unit, unit

---

## Security

**Role-Based Access**:
- All API endpoints require `X-User-Id` header
- Distributor endpoints validate distributor role
- No cross-role access allowed

**Data Isolation**:
- Distributors only see their own inventory
- Orders filtered by distributor_id
- Consumer data privacy maintained

---

## Best Practices

1. **Pricing Strategy**:
   - Always set selling price > purchase price
   - Target 20-40% profit margin for sustainability
   - Monitor Analytics for margin optimization

2. **Inventory Management**:
   - Keep active products stocked
   - Reorder at low stock warnings
   - Deactivate out-of-stock items

3. **Order Processing**:
   - Respond to consumer orders promptly
   - Check inventory before accepting
   - Reject if stock insufficient

4. **Workflow Efficiency**:
   - Start day with Orders (process pending)
   - Check My Orders (farmer responses)
   - Update Add Products (pricing/activation)
   - Review Analytics (performance)
   - Restock from Farmers Marketplace as needed

---

## Technical Details

**Frontend Stack**:
- React 18 + TypeScript
- Wouter routing
- shadcn/ui components
- React Query for data fetching
- Lazy loading for performance

**Backend Stack**:
- Flask (Python)
- SQLite database
- Transaction-safe operations
- Role-based middleware

**State Management**:
- React hooks (useState, useEffect)
- React Query caching
- Context API for auth

---

## Future Enhancements

1. **Advanced Analytics**:
   - Line charts for sales trends
   - Product-wise profit breakdown
   - Monthly/quarterly reports

2. **Notifications**:
   - Real-time order alerts
   - Low stock notifications
   - Farmer response updates

3. **Bulk Operations**:
   - Multi-product pricing
   - Batch order processing
   - CSV import/export

4. **Enhanced Forecasting**:
   - Demand prediction
   - Optimal reorder quantities
   - Seasonal trend analysis

---

## Troubleshooting

**Issue**: Product not showing in Add Products
- **Solution**: First buy from Farmers Marketplace and wait for farmer approval

**Issue**: Cannot accept consumer order
- **Solution**: Check inventory stock is sufficient

**Issue**: Profit margin showing negative
- **Solution**: Increase selling price above purchase price

**Issue**: Analytics showing ₹0
- **Solution**: Complete full workflow (buy → approve → sell → accept)

---

## Support

For issues or questions:
1. Check this guide first
2. Review API endpoints documentation
3. Verify database tables have data
4. Check browser console for errors
5. Ensure server is running (ports 5000 + 5173)
