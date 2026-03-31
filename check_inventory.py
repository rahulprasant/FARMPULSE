import sys
from app import app, db, DistributorInventory, User

with app.app_context():
    print("=" * 80)
    print("CHECKING DISTRIBUTOR INVENTORY")
    print("=" * 80)
    
    # Get all inventory items
    items = DistributorInventory.query.all()
    print(f"\nTotal inventory items: {len(items)}")
    
    # Get available items
    available = DistributorInventory.query.filter_by(status='available').all()
    print(f"Available items: {len(available)}")
    
    if items:
        print("\nInventory items:")
        for item in items:
            distributor = User.query.get(item.distributor_id)
            print(f"  - ID {item.id}: {item.product_name} ({item.category})")
            print(f"    Distributor: {distributor.name if distributor else 'Unknown'} (ID: {item.distributor_id})")
            print(f"    Quantity: {item.quantity} {item.unit}")
            print(f"    Price: ₹{item.selling_price_per_kg}/kg")
            print(f"    Status: {item.status}")
            print()
    else:
        print("\n⚠️  No inventory items found!")
        print("\nTo add test products:")
        print("1. Login as a distributor")
        print("2. Go to My Inventory")
        print("3. Click 'Add Product'")
        print("4. Fill in product name, category, and purchase cost")
        print("5. Click 'Add Product'")
        print("6. Click 'Edit' on the product")
        print("7. Set quantity and selling price")
        print("8. Click 'Publish'")
