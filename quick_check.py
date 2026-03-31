"""Quick check for shop products"""
from app import app, DistributorInventory
with app.app_context():
    products = DistributorInventory.query.filter_by(status='available').all()
    print(f"Products in database: {len(products)}")
    for p in products:
        print(f"  - {p.product_name}: ₹{p.selling_price_per_kg}/kg")
