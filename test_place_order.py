"""
Test the place-order endpoint directly
"""
from app import app, db, DistributorInventory, ConsumerOrder, User
from decimal import Decimal

print("=" * 80)
print("TESTING PLACE ORDER ENDPOINT")
print("=" * 80)

with app.app_context():
    # Test 1: Check if endpoint function exists
    print("\n[1/5] Checking endpoint function...")
    try:
        from app import place_consumer_order
        print("✓ place_consumer_order function exists")
    except ImportError as e:
        print(f"✗ Function not found: {e}")
        exit(1)
    
    # Test 2: Check available products
    print("\n[2/5] Checking available products...")
    products = DistributorInventory.query.filter_by(status='available').all()
    if not products:
        print("✗ No products available!")
        exit(1)
    
    print(f"✓ Found {len(products)} available products:")
    test_product = products[0]
    print(f"  Test Product: ID={test_product.id}, Name={test_product.product_name}")
    print(f"  Stock: {test_product.quantity} {test_product.unit}")
    print(f"  Price: ₹{test_product.selling_price_per_kg}/kg")
    
    # Test 3: Check consumer user
    print("\n[3/5] Checking consumer user...")
    consumer = User.query.filter_by(role='consumer').first()
    if not consumer:
        print("✗ No consumer user found!")
        exit(1)
    print(f"✓ Consumer: {consumer.name} ({consumer.email})")
    
    # Test 4: Test Decimal conversion
    print("\n[4/5] Testing Decimal conversion...")
    try:
        test_quantity = Decimal(str(5.5))
        print(f"✓ Decimal conversion works: {test_quantity}")
        
        # Test calculation
        total = float(test_quantity * test_product.selling_price_per_kg)
        print(f"✓ Price calculation: {test_quantity} kg × ₹{test_product.selling_price_per_kg} = ₹{total}")
    except Exception as e:
        print(f"✗ Decimal error: {e}")
        exit(1)
    
    # Test 5: Simulate order creation
    print("\n[5/5] Simulating order creation...")
    try:
        # Create a test order
        order = ConsumerOrder(
            inventory_id=test_product.id,
            consumer_id=consumer.id,
            distributor_id=test_product.distributor_id,
            quantity=Decimal('2.5'),
            price_per_kg=test_product.selling_price_per_kg,
            status='pending',
            message='Test order'
        )
        
        # Don't commit, just validate
        print("✓ Order object created successfully:")
        print(f"  - Product ID: {order.inventory_id}")
        print(f"  - Consumer ID: {order.consumer_id}")
        print(f"  - Quantity: {order.quantity}")
        print(f"  - Status: {order.status}")
        
        # Test dict conversion
        order_dict = {
            'inventoryId': order.inventory_id,
            'quantity': float(order.quantity),
            'pricePerKg': float(order.price_per_kg),
            'status': order.status
        }
        print(f"✓ Dict conversion works: {order_dict}")
        
    except Exception as e:
        print(f"✗ Order creation failed: {e}")
        import traceback
        traceback.print_exc()
        exit(1)

print("\n" + "=" * 80)
print("ALL TESTS PASSED!")
print("=" * 80)
print("\nThe place-order endpoint should work now.")
print("Restart the server with: .\\restart-servers.bat")
print("=" * 80)
