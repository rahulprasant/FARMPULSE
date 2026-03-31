"""
Database Migration: Update old order status from 'requested' to 'pending'

This script updates any orders with the old 'requested' status to the new 'pending' status.
Run this after upgrading to the new Order Management feature.
"""
from app import app, db, MarketplaceOrder

def migrate_order_status():
    with app.app_context():
        # Find all orders with old 'requested' status
        old_orders = MarketplaceOrder.query.filter_by(status='requested').all()
        
        if not old_orders:
            print("✅ No orders to migrate. All orders are up to date!")
            return
        
        print(f"Found {len(old_orders)} orders with old 'requested' status")
        print("Updating to 'pending' status...\n")
        
        # Update each order
        for order in old_orders:
            print(f"  Updating Order #{order.id} (listing_id={order.listing_id})")
            order.status = 'pending'
        
        # Commit changes
        db.session.commit()
        
        print(f"\n✅ Successfully updated {len(old_orders)} orders!")
        print("Orders are now visible in the Farmer Orders page.")

if __name__ == '__main__':
    migrate_order_status()
