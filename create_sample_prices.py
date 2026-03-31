"""
Script to populate sample price history data for testing price forecasting
"""

from datetime import datetime, timedelta
import random
from app import app, db, Product, PriceHistory


def create_sample_price_history():
    """Create sample price history for testing"""
    
    with app.app_context():
        # Get or create products
        crops_data = [
            {"name": "Tomato", "category": "Vegetable", "base_price": 30, "unit": "kg"},
            {"name": "Onion", "category": "Vegetable", "base_price": 25, "unit": "kg"},
            {"name": "Potato", "category": "Vegetable", "base_price": 20, "unit": "kg"},
            {"name": "Rice", "category": "Grain", "base_price": 45, "unit": "kg"},
            {"name": "Wheat", "category": "Grain", "base_price": 28, "unit": "kg"},
        ]
        
        products = []
        for crop in crops_data:
            product = Product.query.filter_by(name=crop["name"]).first()
            if not product:
                product = Product(
                    name=crop["name"],
                    category=crop["category"],
                    current_price=crop["base_price"],
                    unit=crop["unit"]
                )
                db.session.add(product)
                db.session.commit()
            products.append((product, crop["base_price"]))
        
        print(f"Created/found {len(products)} products")
        
        # Create 30 days of price history for each product
        days_back = 30
        records_created = 0
        
        for product, base_price in products:
            # Check if history already exists
            existing = PriceHistory.query.filter_by(product_id=product.id).count()
            if existing > 10:
                print(f"Skipping {product.name} - already has {existing} records")
                continue
            
            print(f"Creating price history for {product.name}...")
            
            # Create price trend (some increasing, some decreasing, some stable)
            trend_type = random.choice(['increasing', 'decreasing', 'stable', 'volatile'])
            
            for day in range(days_back, -1, -1):
                date = datetime.now() - timedelta(days=day)
                
                # Calculate price based on trend
                if trend_type == 'increasing':
                    # Gradual increase over time
                    trend_factor = 1 + (days_back - day) * 0.01  # 1% increase per day
                elif trend_type == 'decreasing':
                    # Gradual decrease
                    trend_factor = 1 - (days_back - day) * 0.008  # 0.8% decrease per day
                elif trend_type == 'volatile':
                    # Random volatility
                    trend_factor = 1 + random.uniform(-0.15, 0.15)
                else:  # stable
                    trend_factor = 1 + random.uniform(-0.05, 0.05)
                
                # Add some random noise
                noise = random.uniform(-0.05, 0.05)
                price = base_price * trend_factor * (1 + noise)
                
                # Ensure price is reasonable
                price = max(price, base_price * 0.7)
                price = min(price, base_price * 1.5)
                
                # Create record
                price_record = PriceHistory(
                    product_id=product.id,
                    price=round(price, 2),
                    recorded_at=date
                )
                db.session.add(price_record)
                records_created += 1
            
            print(f"  Created {days_back + 1} records with {trend_type} trend")
        
        db.session.commit()
        print(f"\nTotal price records created: {records_created}")
        print("Sample data creation complete!")


if __name__ == "__main__":
    create_sample_price_history()
