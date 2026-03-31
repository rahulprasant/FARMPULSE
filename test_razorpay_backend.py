"""Backend-only test for Razorpay integration"""
import sys
sys.path.insert(0, '.')
from app import app, db, ConsumerOrder, User, razorpay_client, RAZORPAY_KEY_ID

with app.app_context():
    # Test 1: Razorpay client
    assert razorpay_client is not None, "Razorpay client not initialized!"
    print(f"1. Razorpay client OK (key: {RAZORPAY_KEY_ID})")

    # Test 2: Create a real Razorpay order
    order = ConsumerOrder.query.filter_by(status='accepted').first()
    if order:
        total = float(order.quantity * order.price_per_kg)
        amount_paise = int(round(total * 100))
        rz_order = razorpay_client.order.create({
            'amount': amount_paise,
            'currency': 'INR',
            'receipt': 'fp_order_' + str(order.id),
            'payment_capture': 1,
        })
        rz_id = rz_order.get('id', 'UNKNOWN')
        rz_amount = rz_order.get('amount', 0)
        rz_status = rz_order.get('status', 'unknown')
        print(f"2. Razorpay order created: {rz_id}")
        print(f"   Amount: {rz_amount} paise = Rs.{rz_amount/100:.2f}")
        print(f"   Status: {rz_status}")
        assert rz_id.startswith('order_'), "Unexpected Razorpay order ID format"
    else:
        print("2. SKIP - No accepted orders found")

    # Test 3: User model bank fields
    u = User.query.first()
    assert hasattr(u, 'razorpay_account_id'), "Missing razorpay_account_id"
    assert hasattr(u, 'bank_account_name'), "Missing bank_account_name"
    assert hasattr(u, 'bank_account_number'), "Missing bank_account_number"
    assert hasattr(u, 'bank_ifsc'), "Missing bank_ifsc"
    print("3. User model has all bank/payout fields")

    # Test 4: ConsumerOrder payment fields
    assert hasattr(order, 'payment_status'), "Missing payment_status"
    assert hasattr(order, 'payment_id'), "Missing payment_id"
    assert hasattr(order, 'payment_method'), "Missing payment_method"
    assert hasattr(order, 'payment_timestamp'), "Missing payment_timestamp"
    print("4. ConsumerOrder model has all payment fields")

    print("\n=== ALL BACKEND TESTS PASSED ===")
