"""
Clean up all test farmer data from the database
"""
import os
import sys
from datetime import datetime

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from app import app, db, User, FarmerProductListing, MarketplaceOrder

def cleanup_test_data():
    with app.app_context():
        print("="*60)
        print("CLEANING UP TEST FARMER DATA")
        print("="*60)
        
        # Find test farmer user
        test_farmer = User.query.filter_by(email='farmer@test.com').first()
        
        if test_farmer:
            print(f"\nFound test farmer: {test_farmer.name} (ID: {test_farmer.id})")
            
            # Delete all listings by test farmer
            listings = FarmerProductListing.query.filter_by(farmer_id=test_farmer.id).all()
            print(f"\nDeleting {len(listings)} product listings...")
            for listing in listings:
                print(f"  - {listing.product_name} (ID: {listing.id})")
                # Delete related orders first
                orders = MarketplaceOrder.query.filter_by(listing_id=listing.id).all()
                for order in orders:
                    db.session.delete(order)
                    print(f"    └─ Deleted order #{order.id}")
                db.session.delete(listing)
            
            # Delete orders placed by test farmer (as buyer)
            buyer_orders = MarketplaceOrder.query.filter_by(buyer_id=test_farmer.id).all()
            if buyer_orders:
                print(f"\nDeleting {len(buyer_orders)} orders placed by test farmer...")
                for order in buyer_orders:
                    print(f"  - Order #{order.id}")
                    db.session.delete(order)
            
            db.session.commit()
            print(f"\n✓ Cleaned up all data for test farmer")
            
        else:
            print("\n✓ No test farmer found (farmer@test.com)")
        
        # Also clean up test distributor if exists
        test_distributor = User.query.filter_by(email='distributor@test.com').first()
        
        if test_distributor:
            print(f"\nFound test distributor: {test_distributor.name} (ID: {test_distributor.id})")
            
            # Delete orders placed by test distributor
            dist_orders = MarketplaceOrder.query.filter_by(buyer_id=test_distributor.id).all()
            if dist_orders:
                print(f"\nDeleting {len(dist_orders)} orders placed by test distributor...")
                for order in dist_orders:
                    print(f"  - Order #{order.id}")
                    db.session.delete(order)
                
                db.session.commit()
                print(f"\n✓ Cleaned up orders for test distributor")
        else:
            print("\n✓ No test distributor found (distributor@test.com)")
        
        # Show remaining data counts
        print("\n" + "="*60)
        print("REMAINING DATA IN DATABASE")
        print("="*60)
        total_listings = FarmerProductListing.query.count()
        total_orders = MarketplaceOrder.query.count()
        total_users = User.query.count()
        print(f"Total Users: {total_users}")
        print(f"Total Product Listings: {total_listings}")
        print(f"Total Orders: {total_orders}")
        
        # Show active listings
        if total_listings > 0:
            print("\nActive Product Listings:")
            active_listings = FarmerProductListing.query.filter_by(status='available').all()
            for listing in active_listings[:10]:  # Show first 10
                farmer = User.query.get(listing.farmer_id)
                print(f"  - {listing.product_name} by {farmer.name if farmer else 'Unknown'} ({listing.quantity} {listing.unit})")
        
        print("\n" + "="*60)
        print("CLEANUP COMPLETED")
        print("="*60)

if __name__ == '__main__':
    cleanup_test_data()
