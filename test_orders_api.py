"""Quick test of the my-orders endpoint logic"""
import os, sys
sys.path.insert(0, '.')
os.environ['FLASK_APP'] = 'app'

from app import app, db, ConsumerOrder, DistributorInventory, User

with app.app_context():
    consumer_id = 'd325a07c-4619-436e-ba7f-d19adfbbe8b5'
    orders = ConsumerOrder.query.filter_by(consumer_id=consumer_id).order_by(ConsumerOrder.created_at.desc()).all()
    print(f'Found {len(orders)} orders')
    
    for order in orders:
        try:
            order_dict = order.to_dict()
            inv = order.inventory_item
            order_dict['productName'] = inv.product_name
            order_dict['category'] = inv.category
            order_dict['unit'] = inv.unit
            order_dict['totalPrice'] = float(order.quantity * order.price_per_kg)
            dist = order.distributor
            order_dict['distributorName'] = dist.name
            order_dict['distributorPhone'] = dist.phone
            order_dict['distributorLocation'] = dist.location
            print(f"Order #{order.id}: OK")
            print(f"  status={order_dict['status']}, paymentStatus={order_dict['paymentStatus']}")
            print(f"  productName={order_dict['productName']}, totalPrice={order_dict['totalPrice']}")
        except Exception as e:
            print(f"Order #{order.id}: ERROR - {e}")
            import traceback
            traceback.print_exc()
