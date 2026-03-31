# Quick Start: Testing the Reconstructed Distributor Dashboard

## Prerequisites
✅ Backend server running on port 5000
✅ Frontend dev server running on port 5173
✅ Database initialized with marketplace tables
✅ At least one distributor user account

## Testing Workflow (Step-by-Step)

### 1. Login as Distributor
1. Navigate to `http://localhost:5173`
2. Login with distributor credentials
3. Should land on distributor dashboard overview

### 2. Test Navigation
Click through each menu item in the sidebar:

- [ ] **Overview** - Should show dashboard with stats
- [ ] **Add Products** - Should show empty state (no inventory yet)
- [ ] **Orders** - Should show "No pending orders"
- [ ] **My Inventory** - Should show empty or existing inventory
- [ ] **Farmers Marketplace** - Should show farmer products
- [ ] **My Orders** - Should show empty state
- [ ] **Analytics** - Should show ₹0 metrics (no orders yet)
- [ ] **AI Insights** - Should show activity analysis
- [ ] **My Profile** - Should show user profile

✅ **Expected**: All pages load without errors

---

### 3. Complete Purchase Flow

#### Step A: Buy from Farmers
1. Go to **Farmers Marketplace**
2. Find a product (e.g., Tomatoes)
3. Click "Order Now"
4. Enter quantity (e.g., 50 kg)
5. Confirm order

✅ **Expected**: Success toast "Order placed successfully"

#### Step B: Check Order Status
1. Go to **My Orders**
2. Look in "Pending" tab
3. Should see your order with status "Pending"

✅ **Expected**: Order appears with farmer name and details

#### Step C: Farmer Approves (Simulate)
**Note**: Need to login as farmer to approve, or use API directly:
```bash
# Using PowerShell
$orderId = 1  # Replace with actual order ID
$body = @{ action = "accept" } | ConvertTo-Json
Invoke-WebRequest -Uri "http://localhost:5000/api/marketplace/farmer/orders/$orderId/respond" `
  -Method POST `
  -Headers @{ "Content-Type" = "application/json"; "X-User-Id" = "farmer-user-id" } `
  -Body $body
```

#### Step D: Verify Inventory Update
1. Go to **My Orders**
2. Order should now be in "Accepted" tab
3. Green badge: "Added to your inventory"

4. Go to **My Inventory**
5. Should see the product with:
   - Quantity: 50 kg (or your ordered amount)
   - Purchase Price: ₹30/kg (or actual price)
   - Selling Price: Not set yet
   - Active: No

✅ **Expected**: Inventory automatically updated with accepted order

---

### 4. Publish Product to Marketplace

#### Step A: Set Selling Price
1. Go to **Add Products**
2. Should see your inventory item (Tomatoes, 50 kg)
3. Purchase price shown: ₹30/kg
4. Set selling price: ₹45/kg
5. Profit margin calculated: 50%

✅ **Expected**: 
- Price input validation (must be > ₹30)
- Profit margin updates in real-time
- Green indicator for good margin

#### Step B: Activate Product
1. Toggle the "Active" switch to ON
2. Button changes to "Update Product"
3. Click "Update Product"
4. Success toast

✅ **Expected**: Product now visible to consumers

---

### 5. Process Consumer Order

#### Step A: Consumer Places Order (Simulate)
**Note**: Need consumer account or use API:
```bash
# Using PowerShell
$body = @{
    product_name = "Tomatoes"
    category = "Vegetables"
    quantity = 20
    unit = "kg"
    price_per_unit = 45
    total_price = 900
    delivery_address = "123 Test Street"
} | ConvertTo-Json

Invoke-WebRequest -Uri "http://localhost:5000/api/marketplace/consumer/orders" `
  -Method POST `
  -Headers @{ "Content-Type" = "application/json"; "X-User-Id" = "consumer-user-id" } `
  -Body $body
```

#### Step B: View Pending Order
1. Go to **Orders** (Consumer Orders)
2. Should see order in "Pending" tab:
   - Consumer name and address
   - Product: Tomatoes
   - Quantity: 20 kg
   - Total: ₹900
   - Accept/Reject buttons

✅ **Expected**: Order appears immediately

#### Step C: Accept Order
1. Click "Accept" button
2. Confirmation toast: "Order Accepted"
3. Order moves to "Processed" tab

#### Step D: Verify Inventory Decrease
1. Go to **My Inventory**
2. Tomatoes quantity should now be: 30 kg (50 - 20)

✅ **Expected**: Automatic inventory sync

---

### 6. Check Analytics

1. Go to **Analytics**
2. Verify metrics:

**Key Metrics:**
- **Total Sales**: ₹900 (from consumer order)
- **Total Purchases**: ₹600 (20 kg × ₹30/kg)
- **Net Profit**: ₹300 (₹900 - ₹600)
- **Profit Margin**: 33.3% ((₹300 / ₹900) × 100)

**Secondary Metrics:**
- **Active Products**: 1 (Tomatoes)
- **Inventory Value**: ₹900 (30 kg × ₹30/kg)
- **Pending Actions**: 0

**Top Products:**
- Tomatoes: 20 units, ₹900 revenue

**Recent Sales:**
- Tomatoes: 20 kg, ₹900, [today's date]

**Business Insights:**
- ✓ "Great job! Your profit margin of 33.3% is healthy."

✅ **Expected**: All calculations correct and real-time

---

## Testing Checklist

### Navigation & UI
- [ ] All 9 sidebar links work
- [ ] No 404 errors
- [ ] All pages load without blank screens
- [ ] Loading spinners appear briefly
- [ ] No console errors

### Add Products Page
- [ ] Shows inventory items correctly
- [ ] Price validation works (prevents < purchase price)
- [ ] Profit margin calculates correctly
- [ ] Active toggle updates database
- [ ] Empty state shows when no inventory
- [ ] Low stock warning appears (<10 units)

### Orders Page (Consumer)
- [ ] Pending tab shows new orders
- [ ] Accept button works
- [ ] Reject button works
- [ ] Order moves to Processed tab
- [ ] Consumer details visible
- [ ] Inventory decreases on accept

### My Inventory Page
- [ ] Shows all inventory items
- [ ] Displays purchase price correctly
- [ ] Shows selling price if set
- [ ] Active/inactive status correct
- [ ] Stock levels accurate

### Farmers Marketplace Page
- [ ] Shows farmer products
- [ ] Order placement works
- [ ] Quantity validation works
- [ ] Filter by category works

### My Orders Page
- [ ] Pending tab shows awaiting orders
- [ ] Accepted tab shows approved orders
- [ ] Rejected tab shows declined orders
- [ ] Summary cards show correct totals
- [ ] Status badges color-coded correctly

### Analytics Page
- [ ] All metrics calculate correctly
- [ ] Top products ranked by revenue
- [ ] Recent sales show latest orders
- [ ] Business insights relevant
- [ ] No hardcoded values

### AI Insights Page
- [ ] Activity tracking works
- [ ] Recommendations display

### My Profile Page
- [ ] User info displays
- [ ] Can update profile

---

## Common Issues & Solutions

### Issue: "No pending orders" but I placed one
**Solution**: Check if you're logged in as the correct distributor

### Issue: Cannot accept consumer order
**Solution**: 
1. Check inventory has sufficient stock
2. Verify order is in "Pending" status
3. Check console for errors

### Issue: Analytics showing ₹0
**Solution**: 
1. Complete full workflow first (buy → accept → sell → accept)
2. Ensure farmer approved your order
3. Verify consumer order was accepted

### Issue: Inventory not updating after farmer accepts
**Solution**: 
1. Refresh the page
2. Check **My Orders** - order should be in "Accepted" tab
3. Verify backend API response

### Issue: Price validation not working
**Solution**: 
- Selling price must be greater than purchase price
- Enter valid number (no letters or symbols)

### Issue: Product not showing in marketplace for consumers
**Solution**: 
1. Go to **Add Products**
2. Set selling price
3. Toggle "Active" to ON
4. Click "Update Product"

---

## Test Data Cleanup

To reset and test again:

```sql
-- Clear all orders
DELETE FROM consumer_orders;
DELETE FROM distributor_orders;
DELETE FROM distributor_inventory;
DELETE FROM farmer_products;
```

Or use Python:
```python
import sqlite3
conn = sqlite3.connect('agriconnect.db')
cursor = conn.cursor()
cursor.execute("DELETE FROM consumer_orders")
cursor.execute("DELETE FROM distributor_orders")
cursor.execute("DELETE FROM distributor_inventory")
cursor.execute("DELETE FROM farmer_products")
conn.commit()
conn.close()
print("All marketplace data cleared")
```

---

## Performance Benchmarks

### Page Load Times (Expected)
- Overview: < 500ms
- Add Products: < 1s (fetches inventory)
- Orders: < 1s (fetches consumer orders)
- My Inventory: < 1s
- Farmers Marketplace: < 1.5s (fetches all farmer products)
- My Orders: < 1s
- Analytics: < 2s (multiple API calls)
- AI Insights: < 500ms
- My Profile: < 500ms

### API Response Times (Expected)
- GET endpoints: < 200ms
- POST endpoints: < 300ms
- PUT endpoints: < 250ms

---

## Success Criteria

✅ All 9 pages load without errors
✅ Full workflow completes: Farmer → Distributor → Consumer
✅ Inventory syncs automatically
✅ Analytics calculates correctly
✅ No console errors
✅ No TypeScript errors
✅ Responsive on mobile devices
✅ All toasts show appropriate messages
✅ Loading states appear briefly
✅ Empty states show helpful CTAs

---

## Next Steps After Testing

1. **Add Real Data**: 
   - Create multiple farmer products
   - Test with various product categories
   - Process multiple orders

2. **Stress Test**:
   - Place 50+ orders
   - Add 20+ products to inventory
   - Check analytics with large datasets

3. **User Acceptance Testing**:
   - Get feedback from actual distributors
   - Identify usability issues
   - Refine workflows

4. **Deploy to Production**:
   - Set up production database
   - Configure environment variables
   - Deploy to cloud platform

---

**Happy Testing! 🚀**
