import os
from datetime import datetime
from flask import Flask, request, jsonify, render_template, redirect, url_for, session
from flask_sqlalchemy import SQLAlchemy
from flask_login import LoginManager, UserMixin, login_user, logout_user, login_required, current_user
from flask_cors import CORS
from werkzeug.security import generate_password_hash, check_password_hash
from functools import wraps

app = Flask(__name__, static_folder='static', template_folder='templates')
app.config['SECRET_KEY'] = os.environ.get('SECRET_KEY', 'dev-secret-key-change-in-production')
app.config['SQLALCHEMY_DATABASE_URI'] = os.environ.get('DATABASE_URL')
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False

db = SQLAlchemy(app)
login_manager = LoginManager(app)
login_manager.login_view = 'login_page'
CORS(app, supports_credentials=True)

# ==================== MODELS ====================

class User(UserMixin, db.Model):
    __tablename__ = 'users'
    id = db.Column(db.String(36), primary_key=True, default=lambda: str(__import__('uuid').uuid4()))
    email = db.Column(db.String(255), unique=True, nullable=False)
    password = db.Column(db.String(255), nullable=False)
    name = db.Column(db.String(255), nullable=False)
    role = db.Column(db.String(50), nullable=False)  # farmer, distributor, consumer
    phone = db.Column(db.String(50))
    location = db.Column(db.String(255))
    
    crops = db.relationship('Crop', backref='farmer', lazy=True, foreign_keys='Crop.farmer_id')
    inventory = db.relationship('Inventory', backref='distributor', lazy=True, foreign_keys='Inventory.distributor_id')

class Product(db.Model):
    __tablename__ = 'products'
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(255), nullable=False)
    category = db.Column(db.String(100))
    current_price = db.Column(db.Numeric(10, 2))
    unit = db.Column(db.String(50))
    trending = db.Column(db.Boolean, default=False)
    seasonal_peak = db.Column(db.String(100))
    
    inventory = db.relationship('Inventory', backref='product', lazy=True)
    orders = db.relationship('Order', backref='product', lazy=True)
    price_history = db.relationship('PriceHistory', backref='product', lazy=True)

class Inventory(db.Model):
    __tablename__ = 'inventory'
    id = db.Column(db.Integer, primary_key=True)
    distributor_id = db.Column(db.String(36), db.ForeignKey('users.id'), nullable=False)
    product_id = db.Column(db.Integer, db.ForeignKey('products.id'), nullable=False)
    quantity = db.Column(db.Integer, default=0)
    status = db.Column(db.String(50), default='available')

class Crop(db.Model):
    __tablename__ = 'crops'
    id = db.Column(db.Integer, primary_key=True)
    farmer_id = db.Column(db.String(36), db.ForeignKey('users.id'), nullable=False)
    crop_name = db.Column(db.String(255), nullable=False)
    area_planted = db.Column(db.Numeric(10, 2))
    planting_date = db.Column(db.Date)
    expected_harvest = db.Column(db.Date)
    status = db.Column(db.String(50), default='growing')

class Order(db.Model):
    __tablename__ = 'orders'
    id = db.Column(db.Integer, primary_key=True)
    customer_id = db.Column(db.String(36), db.ForeignKey('users.id'), nullable=False)
    distributor_id = db.Column(db.String(36), db.ForeignKey('users.id'))
    product_id = db.Column(db.Integer, db.ForeignKey('products.id'), nullable=False)
    quantity = db.Column(db.Integer, nullable=False)
    total_price = db.Column(db.Numeric(10, 2))
    status = db.Column(db.String(50), default='pending')
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    
    customer = db.relationship('User', foreign_keys=[customer_id], backref='customer_orders')
    distributor_user = db.relationship('User', foreign_keys=[distributor_id], backref='distributor_orders')

class PriceHistory(db.Model):
    __tablename__ = 'price_history'
    id = db.Column(db.Integer, primary_key=True)
    product_id = db.Column(db.Integer, db.ForeignKey('products.id'), nullable=False)
    price = db.Column(db.Numeric(10, 2), nullable=False)
    recorded_at = db.Column(db.DateTime, default=datetime.utcnow)

# ==================== AUTH HELPERS ====================

@login_manager.user_loader
def load_user(user_id):
    return User.query.get(user_id)

def role_required(role):
    def decorator(f):
        @wraps(f)
        def decorated_function(*args, **kwargs):
            if not current_user.is_authenticated:
                return jsonify({'message': 'Not authenticated'}), 401
            if current_user.role != role:
                return jsonify({'message': f'Access denied. {role.capitalize()}s only.'}), 403
            return f(*args, **kwargs)
        return decorated_function
    return decorator

# ==================== AUTH ROUTES ====================

@app.route('/api/auth/register', methods=['POST'])
def register():
    data = request.get_json()
    
    if User.query.filter_by(email=data.get('email')).first():
        return jsonify({'message': 'Email already registered'}), 400
    
    user = User(
        email=data['email'],
        password=generate_password_hash(data['password']),
        name=data['name'],
        role=data['role'],
        phone=data.get('phone'),
        location=data.get('location')
    )
    
    db.session.add(user)
    db.session.commit()
    login_user(user)
    
    return jsonify({
        'id': user.id,
        'email': user.email,
        'name': user.name,
        'role': user.role,
        'phone': user.phone,
        'location': user.location
    }), 201

@app.route('/api/auth/login', methods=['POST'])
def login():
    data = request.get_json()
    user = User.query.filter_by(email=data.get('email')).first()
    
    if not user or not check_password_hash(user.password, data.get('password')):
        return jsonify({'message': 'Invalid credentials'}), 401
    
    login_user(user)
    return jsonify({
        'id': user.id,
        'email': user.email,
        'name': user.name,
        'role': user.role,
        'phone': user.phone,
        'location': user.location
    })

@app.route('/api/auth/logout', methods=['POST'])
@login_required
def logout():
    logout_user()
    return jsonify({'message': 'Logged out successfully'})

@app.route('/api/auth/me', methods=['GET'])
@login_required
def get_current_user():
    return jsonify({
        'id': current_user.id,
        'email': current_user.email,
        'name': current_user.name,
        'role': current_user.role,
        'phone': current_user.phone,
        'location': current_user.location
    })

# ==================== PRODUCT ROUTES ====================

@app.route('/api/products', methods=['GET'])
def get_products():
    products = Product.query.all()
    return jsonify([{
        'id': p.id,
        'name': p.name,
        'category': p.category,
        'currentPrice': float(p.current_price) if p.current_price else None,
        'unit': p.unit,
        'trending': p.trending,
        'seasonalPeak': p.seasonal_peak
    } for p in products])

@app.route('/api/products/<int:id>', methods=['GET'])
def get_product(id):
    product = Product.query.get_or_404(id)
    return jsonify({
        'id': product.id,
        'name': product.name,
        'category': product.category,
        'currentPrice': float(product.current_price) if product.current_price else None,
        'unit': product.unit,
        'trending': product.trending,
        'seasonalPeak': product.seasonal_peak
    })

@app.route('/api/products/<int:id>/price-history', methods=['GET'])
def get_price_history(id):
    limit = request.args.get('limit', 6, type=int)
    history = PriceHistory.query.filter_by(product_id=id).order_by(PriceHistory.recorded_at.desc()).limit(limit).all()
    return jsonify([{
        'id': h.id,
        'productId': h.product_id,
        'price': float(h.price),
        'recordedAt': h.recorded_at.isoformat()
    } for h in history])

# ==================== FARMER ROUTES ====================

@app.route('/api/farmer/crops', methods=['GET'])
@login_required
@role_required('farmer')
def get_farmer_crops():
    crops = Crop.query.filter_by(farmer_id=current_user.id).all()
    return jsonify([{
        'id': c.id,
        'farmerId': c.farmer_id,
        'cropName': c.crop_name,
        'areaPlanted': float(c.area_planted) if c.area_planted else None,
        'plantingDate': c.planting_date.isoformat() if c.planting_date else None,
        'expectedHarvest': c.expected_harvest.isoformat() if c.expected_harvest else None,
        'status': c.status
    } for c in crops])

@app.route('/api/farmer/crops', methods=['POST'])
@login_required
@role_required('farmer')
def create_crop():
    data = request.get_json()
    crop = Crop(
        farmer_id=current_user.id,
        crop_name=data['cropName'],
        area_planted=data.get('areaPlanted'),
        planting_date=datetime.fromisoformat(data['plantingDate']) if data.get('plantingDate') else None,
        expected_harvest=datetime.fromisoformat(data['expectedHarvest']) if data.get('expectedHarvest') else None,
        status=data.get('status', 'growing')
    )
    db.session.add(crop)
    db.session.commit()
    return jsonify({
        'id': crop.id,
        'farmerId': crop.farmer_id,
        'cropName': crop.crop_name,
        'areaPlanted': float(crop.area_planted) if crop.area_planted else None,
        'plantingDate': crop.planting_date.isoformat() if crop.planting_date else None,
        'expectedHarvest': crop.expected_harvest.isoformat() if crop.expected_harvest else None,
        'status': crop.status
    }), 201

@app.route('/api/farmer/crops/<int:id>', methods=['PATCH'])
@login_required
@role_required('farmer')
def update_crop(id):
    crop = Crop.query.get_or_404(id)
    if crop.farmer_id != current_user.id:
        return jsonify({'message': 'Access denied'}), 403
    
    data = request.get_json()
    if 'cropName' in data:
        crop.crop_name = data['cropName']
    if 'areaPlanted' in data:
        crop.area_planted = data['areaPlanted']
    if 'status' in data:
        crop.status = data['status']
    if 'plantingDate' in data:
        crop.planting_date = datetime.fromisoformat(data['plantingDate']) if data['plantingDate'] else None
    if 'expectedHarvest' in data:
        crop.expected_harvest = datetime.fromisoformat(data['expectedHarvest']) if data['expectedHarvest'] else None
    
    db.session.commit()
    return jsonify({
        'id': crop.id,
        'farmerId': crop.farmer_id,
        'cropName': crop.crop_name,
        'areaPlanted': float(crop.area_planted) if crop.area_planted else None,
        'plantingDate': crop.planting_date.isoformat() if crop.planting_date else None,
        'expectedHarvest': crop.expected_harvest.isoformat() if crop.expected_harvest else None,
        'status': crop.status
    })

# ==================== DISTRIBUTOR ROUTES ====================

@app.route('/api/distributor/inventory', methods=['GET'])
@login_required
@role_required('distributor')
def get_distributor_inventory():
    inventory = Inventory.query.filter_by(distributor_id=current_user.id).all()
    return jsonify([{
        'id': i.id,
        'distributorId': i.distributor_id,
        'productId': i.product_id,
        'quantity': i.quantity,
        'status': i.status,
        'product': {
            'id': i.product.id,
            'name': i.product.name,
            'category': i.product.category,
            'currentPrice': float(i.product.current_price) if i.product.current_price else None,
            'unit': i.product.unit
        } if i.product else None
    } for i in inventory])

@app.route('/api/distributor/inventory', methods=['POST'])
@login_required
@role_required('distributor')
def create_inventory():
    data = request.get_json()
    inventory = Inventory(
        distributor_id=current_user.id,
        product_id=data['productId'],
        quantity=data.get('quantity', 0),
        status=data.get('status', 'available')
    )
    db.session.add(inventory)
    db.session.commit()
    return jsonify({
        'id': inventory.id,
        'distributorId': inventory.distributor_id,
        'productId': inventory.product_id,
        'quantity': inventory.quantity,
        'status': inventory.status
    }), 201

@app.route('/api/distributor/inventory/<int:id>', methods=['PATCH'])
@login_required
@role_required('distributor')
def update_inventory(id):
    inventory = Inventory.query.get_or_404(id)
    if inventory.distributor_id != current_user.id:
        return jsonify({'message': 'Access denied'}), 403
    
    data = request.get_json()
    if 'quantity' in data:
        inventory.quantity = data['quantity']
    if 'status' in data:
        inventory.status = data['status']
    
    db.session.commit()
    return jsonify({
        'id': inventory.id,
        'distributorId': inventory.distributor_id,
        'productId': inventory.product_id,
        'quantity': inventory.quantity,
        'status': inventory.status
    })

@app.route('/api/distributor/orders', methods=['GET'])
@login_required
@role_required('distributor')
def get_distributor_orders():
    orders = Order.query.filter_by(distributor_id=current_user.id).all()
    return jsonify([{
        'id': o.id,
        'customerId': o.customer_id,
        'distributorId': o.distributor_id,
        'productId': o.product_id,
        'quantity': o.quantity,
        'totalPrice': float(o.total_price) if o.total_price else None,
        'status': o.status,
        'createdAt': o.created_at.isoformat() if o.created_at else None,
        'product': {
            'id': o.product.id,
            'name': o.product.name
        } if o.product else None,
        'customer': {
            'id': o.customer.id,
            'name': o.customer.name
        } if o.customer else None
    } for o in orders])

# ==================== CONSUMER ROUTES ====================

@app.route('/api/consumer/orders', methods=['GET'])
@login_required
@role_required('consumer')
def get_consumer_orders():
    orders = Order.query.filter_by(customer_id=current_user.id).all()
    return jsonify([{
        'id': o.id,
        'customerId': o.customer_id,
        'distributorId': o.distributor_id,
        'productId': o.product_id,
        'quantity': o.quantity,
        'totalPrice': float(o.total_price) if o.total_price else None,
        'status': o.status,
        'createdAt': o.created_at.isoformat() if o.created_at else None,
        'product': {
            'id': o.product.id,
            'name': o.product.name,
            'currentPrice': float(o.product.current_price) if o.product.current_price else None
        } if o.product else None
    } for o in orders])

# ==================== ORDER ROUTES ====================

@app.route('/api/orders', methods=['POST'])
@login_required
def create_order():
    data = request.get_json()
    product = Product.query.get(data['productId'])
    
    order = Order(
        customer_id=current_user.id,
        distributor_id=data.get('distributorId'),
        product_id=data['productId'],
        quantity=data['quantity'],
        total_price=float(product.current_price) * data['quantity'] if product and product.current_price else None,
        status='pending'
    )
    db.session.add(order)
    db.session.commit()
    return jsonify({
        'id': order.id,
        'customerId': order.customer_id,
        'distributorId': order.distributor_id,
        'productId': order.product_id,
        'quantity': order.quantity,
        'totalPrice': float(order.total_price) if order.total_price else None,
        'status': order.status,
        'createdAt': order.created_at.isoformat()
    }), 201

@app.route('/api/orders/<int:id>/status', methods=['PATCH'])
@login_required
def update_order_status(id):
    order = Order.query.get_or_404(id)
    data = request.get_json()
    order.status = data['status']
    db.session.commit()
    return jsonify({
        'id': order.id,
        'customerId': order.customer_id,
        'distributorId': order.distributor_id,
        'productId': order.product_id,
        'quantity': order.quantity,
        'totalPrice': float(order.total_price) if order.total_price else None,
        'status': order.status
    })

# ==================== PAGE ROUTES ====================

@app.route('/')
def home():
    return render_template('index.html')

@app.route('/login')
def login_page():
    return render_template('login.html')

@app.route('/dashboard/<role>')
@login_required
def dashboard(role):
    if current_user.role != role:
        return redirect(url_for('dashboard', role=current_user.role))
    return render_template('dashboard.html', role=role, user=current_user)

# ==================== INITIALIZE ====================

def init_db():
    with app.app_context():
        db.create_all()
        
        # Add seed products if none exist
        if Product.query.count() == 0:
            products = [
                Product(name='Tomatoes', category='Vegetables', current_price=2.50, unit='kg', trending=True, seasonal_peak='Summer'),
                Product(name='Potatoes', category='Vegetables', current_price=1.80, unit='kg', trending=False, seasonal_peak='Fall'),
                Product(name='Apples', category='Fruits', current_price=3.00, unit='kg', trending=True, seasonal_peak='Fall'),
                Product(name='Wheat', category='Grains', current_price=0.50, unit='kg', trending=False, seasonal_peak='Summer'),
                Product(name='Rice', category='Grains', current_price=1.20, unit='kg', trending=True, seasonal_peak='Fall'),
                Product(name='Corn', category='Grains', current_price=0.80, unit='kg', trending=False, seasonal_peak='Summer'),
                Product(name='Onions', category='Vegetables', current_price=1.50, unit='kg', trending=False, seasonal_peak='Winter'),
                Product(name='Carrots', category='Vegetables', current_price=2.00, unit='kg', trending=True, seasonal_peak='Spring'),
            ]
            db.session.add_all(products)
            db.session.commit()

if __name__ == '__main__':
    init_db()
    app.run(host='0.0.0.0', port=5000, debug=True)
