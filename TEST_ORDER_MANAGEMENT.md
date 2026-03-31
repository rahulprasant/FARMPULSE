# 🧪 Order Management Feature - Quick Test Guide

## Test the new Order Management feature in 5 minutes!

---

## Prerequisites

✅ Backend server running: `python app.py`  
✅ Frontend server running: `npm run dev`  
✅ At least 2 user accounts (1 farmer, 1 distributor/consumer)

---

## Quick Test Scenario

### Step 1: Login as Farmer (5 seconds)

1. Open browser: http://localhost:5173
2. Login with farmer account:
   - Email: `rahul.s.agri.2022@snsct.org`
   - Role: Farmer

---

### Step 2: Create Product Listing (30 seconds)

1. Go to **Sell Products** (sidebar)
2. Click **"List New Product"**
3. Fill form:
   - Product: `Test Tomatoes`
   - Category: `Vegetables`
   - Quantity: `100`
   - Unit: `kg`
   - Price per kg: `25` (adjust based on mandi price)
4. Click **"Publish Listing"**
5. ✅ Verify listing appears

---

### Step 3: Place Order as Buyer (30 seconds)

1. **Open new incognito/private window**
2. Go to: http://localhost:5173
3. Login as distributor/consumer:
   - Distributor: `rahulprasant4@gmail.com`
   - OR Consumer: `rahuprasant4@gmail.com`
4. Go to **Marketplace**
5. Find "Test Tomatoes"
6. Click **"Request Purchase"** / **"Order"**
7. Enter:
   - Quantity: `20`
   - Message: `Need for wholesale delivery`
8. Click **"Submit Request"**
9. ✅ Verify success message

---

### Step 4: View Order in Farmer Dashboard (10 seconds)

1. **Go back to farmer window**
2. Click **"Orders"** in sidebar (NEW!)
3. ✅ Verify you see the pending order with:
   - Buyer name
   - Product: Test Tomatoes
   - Quantity: 20 kg
   - Price & Total
   - Buyer's message
   - Yellow "PENDING" badge

---

### Step 5: Accept the Order (15 seconds)

1. Click **"Accept"** button on the order
2. Review confirmation dialog showing:
   - Order details
   - ⚠️ Warning about quantity deduction
3. Click **"Accept Order"**
4. ✅ Verify:
   - Success toast appears
   - Order moves to "Accepted Orders" section (green)
   - Order disappears from "Pending Orders"

---

### Step 6: Verify Quantity Deduction (10 seconds)

1. Go to **"Sell Products"** page
2. Find "Test Tomatoes" listing
3. ✅ Verify quantity changed:
   - Was: `100 kg`
   - Now: `80 kg` (reduced by 20)

---

### Step 7: Test Order Rejection (1 minute)

1. **Go to buyer window** (incognito)
2. Place another order:
   - Same product: Test Tomatoes
   - Quantity: `15`
3. **Go to farmer window**
4. Click **"Refresh"** in Orders page (or wait for auto-refresh)
5. See new pending order
6. Click **"Reject"**
7. Confirm rejection
8. ✅ Verify:
   - Order moves to "Rejected Orders" section (red)
   - Quantity still `80 kg` (no change)

---

### Step 8: Test Edge Cases (Optional - 2 minutes)

#### Test 1: Insufficient Quantity
1. Place order for `90 kg` (more than available 80 kg)
2. Try to accept
3. ✅ Should show error: "Not enough quantity available"

#### Test 2: Already Processed Order
1. Try to accept an already accepted order
2. ✅ Should show error: "Order is already accepted"

#### Test 3: Quantity Becomes Zero
1. Place order for `80 kg` (all remaining)
2. Accept order
3. ✅ Verify:
   - Quantity = 0
   - Product status = "sold"

---

## ✅ Test Complete!

### What You Tested:

✅ Order creation by buyers  
✅ Order visibility in farmer dashboard  
✅ Order acceptance with quantity deduction  
✅ Order rejection without quantity change  
✅ Real-time UI updates  
✅ Transaction safety & validation  
✅ Status tracking  

---

## 🐛 If Something Doesn't Work

### Backend Issues:

**Check logs:**
```bash
# Look for errors in terminal running python app.py
```

**Check database:**
```bash
sqlite3 instance/farmpulse.db
SELECT * FROM marketplace_orders;
```

### Frontend Issues:

**Open browser console (F12)**
- Check for JavaScript errors
- Check Network tab for API call failures

**Clear cache:**
```bash
# Hard refresh: Ctrl + Shift + R (Windows/Linux)
# Or: Cmd + Shift + R (Mac)
```

### Common Issues:

1. **Order not appearing:**
   - Check if buyer is logged in
   - Verify listing is 'available' status
   - Click refresh button

2. **Cannot accept order:**
   - Check if you own the product
   - Verify order is still pending
   - Check available quantity

3. **Quantity not updating:**
   - Check Flask logs for errors
   - Verify database transaction succeeded
   - Refresh the Sell Products page

---

## 📊 Test Results Table

| Test Case | Expected Result | Status |
|-----------|----------------|--------|
| Create product listing | Listing appears in marketplace | ⬜ |
| Place order as buyer | Order created successfully | ⬜ |
| View order as farmer | Order appears in Orders page | ⬜ |
| Accept order | Quantity deducted, status=accepted | ⬜ |
| Reject order | No quantity change, status=rejected | ⬜ |
| Insufficient quantity | Error shown, order not accepted | ⬜ |
| Already processed order | Error shown | ⬜ |
| Quantity = 0 | Product marked as sold | ⬜ |

**Mark ✅ for passed, ❌ for failed**

---

## 🎉 Success Criteria

All tests passed? **Feature is working perfectly!** 🎊

Any failures? Check the troubleshooting section above or review [ORDER_MANAGEMENT_FEATURE.md](./ORDER_MANAGEMENT_FEATURE.md) for detailed documentation.

---

**Happy Testing!** 🚀
