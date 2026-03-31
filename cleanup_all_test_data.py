"""
Clean up all test data from the database
"""
from app import app, db, FarmerProductListing, MarketplaceOrder, DistributorInventory, ConsumerOrder

def cleanup_test_data():
    print("\n" + "="*80)
    print("CLEANING UP TEST DATA")
    print("="*80 + "\n")
    
    with app.app_context():
        try:
            # Get counts before deletion
            print("Current database state:")
            listing_count = FarmerProductListing.query.count()
            order_count = MarketplaceOrder.query.count()
            inventory_count = DistributorInventory.query.count()
            consumer_order_count = ConsumerOrder.query.count()
            
            print(f"  - Farmer Listings: {listing_count}")
            print(f"  - Marketplace Orders: {order_count}")
            print(f"  - Distributor Inventory: {inventory_count}")
            print(f"  - Consumer Orders: {consumer_order_count}")
            
            if listing_count == 0 and order_count == 0 and inventory_count == 0 and consumer_order_count == 0:
                print("\n✅ No test data to clean up")
                return True
            
            # Ask for confirmation
            print("\n⚠️  WARNING: This will delete:")
            print(f"  - All {listing_count} farmer product listings")
            print(f"  - All {order_count} marketplace orders")
            print(f"  - All {inventory_count} distributor inventory items")
            print(f"  - All {consumer_order_count} consumer orders")
            print("\nUser accounts will be preserved.")
            
            response = input("\nContinue? (yes/no): ").strip().lower()
            
            if response != 'yes':
                print("❌ Cleanup cancelled")
                return False
            
            print("\nDeleting test data...")
            
            # Delete in correct order (respecting foreign key constraints)
            # 1. Consumer orders first (references distributor_inventory)
            deleted_consumer_orders = ConsumerOrder.query.delete()
            print(f"  ✅ Deleted {deleted_consumer_orders} consumer orders")
            
            # 2. Distributor inventory (may reference marketplace_orders)
            deleted_inventory = DistributorInventory.query.delete()
            print(f"  ✅ Deleted {deleted_inventory} inventory items")
            
            # 3. Marketplace orders (references farmer_product_listings)
            deleted_orders = MarketplaceOrder.query.delete()
            print(f"  ✅ Deleted {deleted_orders} marketplace orders")
            
            # 4. Farmer listings (no dependencies)
            deleted_listings = FarmerProductListing.query.delete()
            print(f"  ✅ Deleted {deleted_listings} farmer listings")
            
            # Commit all changes
            db.session.commit()
            
            # Verify deletion
            print("\nVerifying cleanup...")
            listing_count = FarmerProductListing.query.count()
            order_count = MarketplaceOrder.query.count()
            inventory_count = DistributorInventory.query.count()
            consumer_order_count = ConsumerOrder.query.count()
            
            print(f"  - Farmer Listings: {listing_count}")
            print(f"  - Marketplace Orders: {order_count}")
            print(f"  - Distributor Inventory: {inventory_count}")
            print(f"  - Consumer Orders: {consumer_order_count}")
            
            if listing_count == 0 and order_count == 0 and inventory_count == 0 and consumer_order_count == 0:
                print("\n✅ All test data cleaned successfully!")
                return True
            else:
                print("\n⚠️  Warning: Some data still remains")
                return False
                
        except Exception as e:
            db.session.rollback()
            print(f"\n❌ Cleanup failed: {e}")
            import traceback
            traceback.print_exc()
            return False

if __name__ == "__main__":
    success = cleanup_test_data()
    if not success:
        exit(1)
