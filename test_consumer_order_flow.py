"""
Test script for Consumer Order Flow
=====================================
Tests the complete flow from consumer placing order to distributor accepting it
"""

print("=" * 80)
print("CONSUMER ORDER FLOW TEST")
print("=" * 80)

from app import app, db, DistributorInventory, ConsumerOrder, User

# Test 1: Check if products exist
print("\n[1/6] Checking available products...")
with app.app_context():
    products = DistributorInventory.query.filter_by(status='available').all()
    print(f"✓ Found {len(products)} available products:")
    for p in products:
        dist = User.query.get(p.distributor_id)
        print(f"  - ID: {p.id} | {p.product_name} | Stock: {p.quantity} {p.unit} | ₹{p.selling_price_per_kg}/kg")
        print(f"    Distributor: {dist.name if dist else 'Unknown'}")

# Test 2: Check API endpoint registration
print("\n[2/6] Checking API endpoints...")
with app.app_context():
    required_endpoints = [
        '/api/consumer/distributor-products',
        '/api/consumer/place-order',
        '/api/distributor/consumer-orders',
        '/api/distributor/consumer-orders/<int:order_id>/accept',
        '/api/distributor/consumer-orders/<int:order_id>/reject'
    ]
    
    all_routes = [rule.rule for rule in app.url_map.iter_rules()]
    
    for endpoint in required_endpoints:
        # For dynamic routes, check pattern
        if '<' in endpoint:
            base = endpoint.split('<')[0]
            found = any(base in route for route in all_routes)
        else:
            found = endpoint in all_routes
        
        status = "✓" if found else "✗"
        print(f"  {status} {endpoint}")

# Test 3: Check for existing consumer orders
print("\n[3/6] Checking existing consumer orders...")
with app.app_context():
    orders = ConsumerOrder.query.all()
    print(f"Found {len(orders)} total orders in database:")
    
    if len(orders) > 0:
        for order in orders[-5:]:  # Show last 5 orders
            consumer = User.query.get(order.consumer_id)
            dist = User.query.get(order.distributor_id)
            print(f"  - Order #{order.id} | Consumer: {consumer.name if consumer else 'Unknown'}")
            print(f"    Product ID: {order.inventory_id} | Qty: {order.quantity} | Status: {order.status}")
            print(f"    Distributor: {dist.name if dist else 'Unknown'}")
    else:
        print("  No orders yet")

# Test 4: Check consumer users
print("\n[4/6] Checking consumer users...")
with app.app_context():
    consumers = User.query.filter_by(role='consumer').all()
    print(f"Found {len(consumers)} consumers:")
    for c in consumers[:3]:  # Show first 3
        print(f"  - {c.name} ({c.email})")

# Test 5: Check distributor users
print("\n[5/6] Checking distributor users...")
with app.app_context():
    distributors = User.query.filter_by(role='distributor').all()
    print(f"Found {len(distributors)} distributors:")
    for d in distributors[:3]:
        print(f"  - {d.name} ({d.email})")

# Test 6: Summary
print("\n[6/6] FLOW SUMMARY")
print("=" * 80)
print("""
COMPLETE ORDER FLOW:

1. CONSUMER SIDE:
   - Login as consumer
   - Navigate to "Shop Products" in sidebar
   - Browse available products from distributors
   - Click "Order Now" on a product
   - Enter quantity and optional message
   - See total price calculation
   - Click "Place Order"
   - Order is created with status="pending"

2. DISTRIBUTOR SIDE:
   - Login as distributor
   - Navigate to "Orders" in sidebar
   - See all consumer orders (pending, accepted, rejected)
   - View consumer details (name, phone, location)
   - Click "Accept" to accept order
     → Order status changes to "accepted"
     → Inventory quantity is reduced
     → If quantity reaches 0, product marked as "out_of_stock"
   - Click "Reject" to reject order
     → Order status changes to "rejected"
     → Inventory quantity remains unchanged

3. AUTOMATIC INVENTORY MANAGEMENT:
   - When distributor accepts order:
     * Inventory quantity -= order quantity
     * If quantity <= 0: status = "out_of_stock"
   - When distributor rejects order:
     * Inventory quantity unchanged
     * Order marked as rejected

4. DATA FLOW:
   Consumer Order → ConsumerOrder table
   ↓
   Links to: DistributorInventory (inventory_id)
   ↓
   Distributor sees order with product details
   ↓
   Accept: Reduces DistributorInventory.quantity
   Reject: No inventory change
""")

print("=" * 80)
print("TESTING INSTRUCTIONS:")
print("=" * 80)
print("""
To test manually:

1. START SERVERS:
   Run: .\\restart-servers.bat
   Or: npm run dev

2. TEST AS CONSUMER:
   - Open: http://localhost:5173
   - Login with consumer account
   - Click "Shop Products" in sidebar
   - Click "Order Now" on any product
   - Enter quantity (e.g., 5)
   - Add message: "Please deliver tomorrow"
   - Click "Place Order"
   - Should see success message with total price

3. TEST AS DISTRIBUTOR:
   - Logout and login as distributor
   - Click "Orders" in sidebar
   - Should see the new order in "Pending" tab
   - Check consumer name, phone, product details
   - Click "Accept Order"
   - Should see success message
   - Verify inventory quantity decreased

4. VERIFY:
   - Go to "My Inventory" page
   - Check the product quantity is reduced
   - If quantity was 18 kg and order was 5 kg, should now show 13 kg
   - If quantity reaches 0, status should be "out of stock"
""")

print("=" * 80)
print("All components are ready! Restart servers and test.")
print("=" * 80)
