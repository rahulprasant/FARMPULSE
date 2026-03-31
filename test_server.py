"""
Standalone test to verify the consumer endpoint works
"""
from flask import Flask, jsonify
from flask_sqlalchemy import SQLAlchemy
import os

app = Flask(__name__)
app.config['SQLALCHEMY_DATABASE_URI'] = 'sqlite:///farmpulse.db'
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False
db = SQLAlchemy(app)

# Define minimal models
class User(db.Model):
    __tablename__ = 'users'
    id = db.Column(db.String(36), primary_key=True)
    name = db.Column(db.String(100))
    email = db.Column(db.String(120), unique=True)
    role = db.Column(db.String(20))

class DistributorInventory(db.Model):
    __tablename__ = 'distributor_inventory'
    id = db.Column(db.Integer, primary_key=True)
    distributor_id = db.Column(db.String(36))
    product_name = db.Column(db.String(100))
    category = db.Column(db.String(50))
    quantity = db.Column(db.Numeric(10, 2))
    unit = db.Column(db.String(20))
    cost_per_kg = db.Column(db.Numeric(10, 2))
    selling_price_per_kg = db.Column(db.Numeric(10, 2))
    status = db.Column(db.String(20))

@app.route('/api/test/simple-products', methods=['GET'])
def test_simple_products():
    """Simple test endpoint"""
    try:
        products = DistributorInventory.query.filter_by(status='available').all()
        result = []
        for product in products:
            distributor = User.query.get(product.distributor_id)
            result.append({
                'id': product.id,
                'productName': product.product_name,
                'category': product.category,
                'quantity': float(product.quantity),
                'unit': product.unit,
                'sellingPricePerKg': float(product.selling_price_per_kg),
                'distributorName': distributor.name if distributor else 'Unknown'
            })
        return jsonify({'success': True, 'count': len(result), 'products': result})
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500

if __name__ == '__main__':
    with app.app_context():
        print("Testing database connection...")
        products = DistributorInventory.query.filter_by(status='available').all()
        print(f"Found {len(products)} available products")
        for p in products:
            print(f"  - {p.product_name}: ₹{p.selling_price_per_kg}/kg")
    
    print("\nStarting test server on port 5001...")
    print("Test at: http://127.0.0.1:5001/api/test/simple-products")
    app.run(debug=True, port=5001)
