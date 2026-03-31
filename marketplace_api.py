"""
Marketplace API endpoints for Farmer-Distributor-Consumer workflow
"""
import os
import sqlite3
from datetime import datetime
from flask import jsonify, request
from functools import wraps
from flask_login import current_user, login_required

USER_DATA_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'user_data')
DB_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'instance', 'agriconnect.db')

def get_db_connection():
    """Get database connection"""
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn

def get_user_id():
    """Get user ID from either header (legacy) or Flask-Login session"""
    # Try header first (for backward compatibility)
    user_id = request.headers.get('X-User-Id')
    if user_id:
        return user_id
    # Use Flask-Login current_user
    if current_user.is_authenticated:
        return current_user.id
    # Debug: check if we can get user from request context
    if hasattr(request, 'current_user') and request.current_user:
        return request.current_user.id
    return None

def require_role(*allowed_roles):
    """Decorator to restrict API access to specific roles"""
    def decorator(f):
        @wraps(f)
        @login_required
        def decorated_function(*args, **kwargs):
            if current_user.role not in allowed_roles:
                return jsonify({'error': 'Forbidden'}), 403
            return f(*args, **kwargs)
        return decorated_function
    return decorator

# ==================== FARMER PRODUCT MANAGEMENT ====================

@login_required
def create_farmer_product():
    """Farmer creates a new product listing"""
    data = request.get_json()
    user_id = get_user_id()
    
    # Debug logging
    if not user_id:
        return jsonify({
            'error': 'User ID not found',
            'debug': {
                'is_authenticated': current_user.is_authenticated if hasattr(current_user, 'is_authenticated') else False,
                'has_request_user': hasattr(request, 'current_user'),
                'header': request.headers.get('X-User-Id')
            }
        }), 401
    
    required_fields = ['productName', 'category', 'quantity', 'pricePerUnit']
    if not all(field in data for field in required_fields):
        return jsonify({'error': 'Missing required fields'}), 400
    
    conn = get_db_connection()
    try:
        cursor = conn.execute('''
            INSERT INTO farmer_products 
            (farmer_id, product_name, category, quantity, unit, price_per_unit, 
             description, image_url, is_active, created_at, updated_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ''', (
            user_id,
            data['productName'],
            data['category'],
            data['quantity'],
            data.get('unit', 'kg'),
            data['pricePerUnit'],
            data.get('description', ''),
            data.get('imageUrl', ''),
            1,
            datetime.now().timestamp() * 1000,
            datetime.now().timestamp() * 1000
        ))
        conn.commit()
        product_id = cursor.lastrowid
        
        return jsonify({
            'message': 'Product created successfully',
            'productId': product_id
        }), 201
    except Exception as e:
        conn.rollback()
        return jsonify({'error': str(e)}), 500
    finally:
        conn.close()

def get_farmer_products():
    """Get all active products from all farmers"""
    conn = get_db_connection()
    try:
        products = conn.execute('''
            SELECT 
                fp.*,
                u.name as farmer_name,
                u.location as farmer_location,
                u.phone as farmer_phone
            FROM farmer_products fp
            JOIN users u ON fp.farmer_id = u.id
            WHERE fp.is_active = 1 AND fp.quantity > 0
            ORDER BY fp.created_at DESC
        ''').fetchall()
        
        return jsonify({
            'products': [dict(p) for p in products]
        }), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 500
    finally:
        conn.close()

@login_required
def get_my_farmer_products():
    """Get farmer's own product listings"""
    user_id = get_user_id()
    
    conn = get_db_connection()
    try:
        products = conn.execute('''
            SELECT * FROM farmer_products
            WHERE farmer_id = ?
            ORDER BY created_at DESC
        ''', (user_id,)).fetchall()
        
        return jsonify({
            'products': [dict(p) for p in products]
        }), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 500
    finally:
        conn.close()

@login_required
def update_farmer_product(product_id):
    """Update farmer product"""
    data = request.get_json()
    user_id = get_user_id()
    
    conn = get_db_connection()
    try:
        # Verify ownership
        product = conn.execute(
            'SELECT farmer_id FROM farmer_products WHERE id = ?',
            (product_id,)
        ).fetchone()
        
        if not product:
            return jsonify({'error': 'Product not found'}), 404
        
        if product['farmer_id'] != user_id:
            return jsonify({'error': 'Unauthorized'}), 403
        
        # Update product
        update_fields = []
        params = []
        
        if 'quantity' in data:
            update_fields.append('quantity = ?')
            params.append(data['quantity'])
        if 'pricePerUnit' in data:
            update_fields.append('price_per_unit = ?')
            params.append(data['pricePerUnit'])
        if 'isActive' in data:
            update_fields.append('is_active = ?')
            params.append(1 if data['isActive'] else 0)
        if 'description' in data:
            update_fields.append('description = ?')
            params.append(data['description'])
        
        if update_fields:
            update_fields.append('updated_at = ?')
            params.append(datetime.now().timestamp() * 1000)
            params.append(product_id)
            
            conn.execute(f'''
                UPDATE farmer_products
                SET {', '.join(update_fields)}
                WHERE id = ?
            ''', params)
            conn.commit()
        
        return jsonify({'message': 'Product updated successfully'}), 200
    except Exception as e:
        conn.rollback()
        return jsonify({'error': str(e)}), 500
    finally:
        conn.close()

@login_required
def delete_farmer_product(product_id):
    """Delete farmer product"""
    user_id = get_user_id()
    
    conn = get_db_connection()
    try:
        # Verify ownership
        product = conn.execute(
            'SELECT farmer_id FROM farmer_products WHERE id = ?',
            (product_id,)
        ).fetchone()
        
        if not product:
            return jsonify({'error': 'Product not found'}), 404
        
        if product['farmer_id'] != user_id:
            return jsonify({'error': 'Unauthorized'}), 403
        
        # Delete product
        conn.execute('DELETE FROM farmer_products WHERE id = ?', (product_id,))
        conn.commit()
        
        return jsonify({'message': 'Product deleted successfully'}), 200
    except Exception as e:
        conn.rollback()
        return jsonify({'error': str(e)}), 500
    finally:
        conn.close()

# ==================== DISTRIBUTOR BUYING FROM FARMERS ====================

@login_required
def create_distributor_order():
    """Distributor places order to buy from farmer"""
    data = request.get_json()
    user_id = get_user_id()
    
    required_fields = ['farmerProductId', 'quantity']
    if not all(field in data for field in required_fields):
        return jsonify({'error': 'Missing required fields'}), 400
    
    conn = get_db_connection()
    try:
        # Get farmer product details
        product = conn.execute('''
            SELECT * FROM farmer_products WHERE id = ?
        ''', (data['farmerProductId'],)).fetchone()
        
        if not product:
            return jsonify({'error': 'Product not found'}), 404
        
        if not product['is_active']:
            return jsonify({'error': 'Product is not active'}), 400
        
        if product['quantity'] < data['quantity']:
            return jsonify({'error': 'Insufficient quantity available'}), 400

        # Distributor must order at least 5 kg
        if data['quantity'] < 5:
            return jsonify({'error': 'Distributors must order at least 5 kg'}), 400

        # Distributor bulk discount: 2% per 50 kg, max 10%
        discount_pct = min(int(data['quantity'] // 50) * 2, 10)
        effective_price = product['price_per_unit'] * (1 - discount_pct / 100)
        
        # Calculate total price
        total_price = data['quantity'] * effective_price
        
        # Create order (status = pending)
        cursor = conn.execute('''
            INSERT INTO distributor_orders
            (distributor_id, farmer_id, farmer_product_id, quantity, unit, 
             price_per_unit, total_price, status, notes, created_at, updated_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ''', (
            user_id,
            product['farmer_id'],
            data['farmerProductId'],
            data['quantity'],
            product['unit'],
            product['price_per_unit'],
            total_price,
            'pending',
            data.get('notes', ''),
            datetime.now().timestamp() * 1000,
            datetime.now().timestamp() * 1000
        ))
        conn.commit()
        order_id = cursor.lastrowid
        
        return jsonify({
            'message': 'Order placed successfully',
            'orderId': order_id,
            'totalPrice': total_price
        }), 201
    except Exception as e:
        conn.rollback()
        return jsonify({'error': str(e)}), 500
    finally:
        conn.close()

@login_required
def get_distributor_orders():
    """Get all orders placed by distributor"""
    user_id = get_user_id()
    
    conn = get_db_connection()
    try:
        orders = conn.execute('''
            SELECT 
                do.*,
                u.name as farmer_name,
                u.phone as farmer_phone,
                u.location as farmer_location,
                fp.product_name,
                fp.category
            FROM distributor_orders do
            JOIN users u ON do.farmer_id = u.id
            JOIN farmer_products fp ON do.farmer_product_id = fp.id
            WHERE do.distributor_id = ?
            ORDER BY do.created_at DESC
        ''', (user_id,)).fetchall()
        
        return jsonify({
            'orders': [dict(o) for o in orders]
        }), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 500
    finally:
        conn.close()

@login_required
def get_farmer_pending_orders():
    """Get orders received by farmer that need approval"""
    user_id = get_user_id()
    
    conn = get_db_connection()
    try:
        orders = conn.execute('''
            SELECT 
                do.*,
                u.name as distributor_name,
                u.phone as distributor_phone,
                u.location as distributor_location,
                fp.product_name,
                fp.category,
                fp.quantity as available_quantity
            FROM distributor_orders do
            JOIN users u ON do.distributor_id = u.id
            JOIN farmer_products fp ON do.farmer_product_id = fp.id
            WHERE do.farmer_id = ?
            ORDER BY do.created_at DESC
        ''', (user_id,)).fetchall()
        
        return jsonify({
            'orders': [dict(o) for o in orders]
        }), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 500
    finally:
        conn.close()

@login_required
def farmer_respond_to_order(order_id):
    """Farmer accepts or rejects distributor order"""
    data = request.get_json()
    user_id = get_user_id()
    
    action = data.get('action')  # 'accept' or 'reject'
    if action not in ['accept', 'reject']:
        return jsonify({'error': 'Invalid action'}), 400
    
    conn = get_db_connection()
    try:
        # Get order details
        order = conn.execute('''
            SELECT do.*, fp.quantity as product_quantity, fp.product_name, fp.category
            FROM distributor_orders do
            JOIN farmer_products fp ON do.farmer_product_id = fp.id
            WHERE do.id = ? AND do.farmer_id = ?
        ''', (order_id, user_id)).fetchone()
        
        if not order:
            return jsonify({'error': 'Order not found'}), 404
        
        if order['status'] != 'pending':
            return jsonify({'error': 'Order already processed'}), 400
        
        if action == 'accept':
            # Check if sufficient quantity is still available
            if order['product_quantity'] < order['quantity']:
                return jsonify({'error': 'Insufficient quantity available'}), 400
            
            # Start transaction
            # 1. Update order status
            conn.execute('''
                UPDATE distributor_orders
                SET status = 'accepted', updated_at = ?
                WHERE id = ?
            ''', (datetime.now().timestamp() * 1000, order_id))
            
            # 2. Reduce farmer product quantity
            conn.execute('''
                UPDATE farmer_products
                SET quantity = quantity - ?, updated_at = ?
                WHERE id = ?
            ''', (order['quantity'], datetime.now().timestamp() * 1000, order['farmer_product_id']))
            
            # 3. Add to distributor inventory or update existing
            existing = conn.execute('''
                SELECT id, quantity FROM distributor_inventory
                WHERE distributor_id = ? AND product_name = ?
            ''', (order['distributor_id'], order['product_name'])).fetchone()
            
            if existing:
                # Update existing inventory
                conn.execute('''
                    UPDATE distributor_inventory
                    SET quantity = quantity + ?,
                        cost_price = ?,
                        updated_at = ?
                    WHERE id = ?
                ''', (
                    order['quantity'],
                    order['price_per_unit'],
                    datetime.now().timestamp() * 1000,
                    existing['id']
                ))
            else:
                # Create new inventory entry
                conn.execute('''
                    INSERT INTO distributor_inventory
                    (distributor_id, product_name, category, quantity, unit, 
                     cost_price, selling_price, is_active, created_at, updated_at)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                ''', (
                    order['distributor_id'],
                    order['product_name'],
                    order['category'],
                    order['quantity'],
                    order['unit'],
                    order['price_per_unit'],
                    order['price_per_unit'] * 1.2,  # Default 20% markup
                    0,  # Not active by default
                    datetime.now().timestamp() * 1000,
                    datetime.now().timestamp() * 1000
                ))
            
            conn.commit()
            return jsonify({'message': 'Order accepted successfully'}), 200
            
        else:  # reject
            conn.execute('''
                UPDATE distributor_orders
                SET status = 'rejected', updated_at = ?
                WHERE id = ?
            ''', (datetime.now().timestamp() * 1000, order_id))
            conn.commit()
            return jsonify({'message': 'Order rejected'}), 200
            
    except Exception as e:
        conn.rollback()
        return jsonify({'error': str(e)}), 500
    finally:
        conn.close()

# ==================== DISTRIBUTOR INVENTORY MANAGEMENT ====================

@login_required
def get_distributor_inventory():
    """Get distributor's inventory"""
    user_id = get_user_id()
    
    conn = get_db_connection()
    try:
        inventory = conn.execute('''
            SELECT * FROM distributor_inventory
            WHERE distributor_id = ?
            ORDER BY created_at DESC
        ''', (user_id,)).fetchall()
        
        return jsonify({
            'inventory': [dict(i) for i in inventory]
        }), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 500
    finally:
        conn.close()

@login_required
def update_distributor_inventory(inventory_id):
    """Update distributor inventory item (price, activation, etc.)"""
    data = request.get_json()
    user_id = get_user_id()
    
    conn = get_db_connection()
    try:
        # Verify ownership
        item = conn.execute(
            'SELECT distributor_id FROM distributor_inventory WHERE id = ?',
            (inventory_id,)
        ).fetchone()
        
        if not item:
            return jsonify({'error': 'Inventory item not found'}), 404
        
        if item['distributor_id'] != user_id:
            return jsonify({'error': 'Unauthorized'}), 403
        
        # Update inventory
        update_fields = []
        params = []
        
        if 'sellingPrice' in data:
            update_fields.append('selling_price = ?')
            params.append(data['sellingPrice'])
        if 'isActive' in data:
            update_fields.append('is_active = ?')
            params.append(1 if data['isActive'] else 0)
        if 'description' in data:
            update_fields.append('description = ?')
            params.append(data['description'])
        if 'imageUrl' in data:
            update_fields.append('image_url = ?')
            params.append(data['imageUrl'])
        
        if update_fields:
            update_fields.append('updated_at = ?')
            params.append(datetime.now().timestamp() * 1000)
            params.append(inventory_id)
            
            conn.execute(f'''
                UPDATE distributor_inventory
                SET {', '.join(update_fields)}
                WHERE id = ?
            ''', params)
            conn.commit()
        
        return jsonify({'message': 'Inventory updated successfully'}), 200
    except Exception as e:
        conn.rollback()
        return jsonify({'error': str(e)}), 500
    finally:
        conn.close()

# ==================== CONSUMER MARKETPLACE ====================

def get_active_distributor_products():
    """Get all active products from distributors for consumers"""
    conn = get_db_connection()
    try:
        products = conn.execute('''
            SELECT 
                di.*,
                u.name as distributor_name,
                u.location as distributor_location,
                u.phone as distributor_phone
            FROM distributor_inventory di
            JOIN users u ON di.distributor_id = u.id
            WHERE di.is_active = 1 AND di.quantity > 0
            ORDER BY di.created_at DESC
        ''').fetchall()
        
        return jsonify({
            'products': [dict(p) for p in products]
        }), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 500
    finally:
        conn.close()

@login_required
def create_consumer_order():
    """Consumer places order to buy from distributor"""
    data = request.get_json()
    user_id = get_user_id()
    
    required_fields = ['distributorInventoryId', 'quantity', 'deliveryAddress']
    if not all(field in data for field in required_fields):
        return jsonify({'error': 'Missing required fields'}), 400
    
    conn = get_db_connection()
    try:
        # Get distributor inventory details
        inventory = conn.execute('''
            SELECT * FROM distributor_inventory WHERE id = ?
        ''', (data['distributorInventoryId'],)).fetchone()
        
        if not inventory:
            return jsonify({'error': 'Product not found'}), 404
        
        if not inventory['is_active']:
            return jsonify({'error': 'Product is not available'}), 400
        
        if inventory['quantity'] < data['quantity']:
            return jsonify({'error': 'Insufficient quantity available'}), 400

        # Consumer can order a maximum of 5 kg
        if data['quantity'] > 5:
            return jsonify({'error': 'Consumers can order a maximum of 5 kg per order'}), 400
        
        # Calculate total price
        total_price = data['quantity'] * inventory['selling_price']
        
        # Create order (status = pending)
        cursor = conn.execute('''
            INSERT INTO consumer_orders
            (consumer_id, distributor_id, distributor_inventory_id, quantity, unit,
             price_per_unit, total_price, status, delivery_address, notes, created_at, updated_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ''', (
            user_id,
            inventory['distributor_id'],
            data['distributorInventoryId'],
            data['quantity'],
            inventory['unit'],
            inventory['selling_price'],
            total_price,
            'pending',
            data['deliveryAddress'],
            data.get('notes', ''),
            datetime.now().timestamp() * 1000,
            datetime.now().timestamp() * 1000
        ))
        conn.commit()
        order_id = cursor.lastrowid
        
        return jsonify({
            'message': 'Order placed successfully',
            'orderId': order_id,
            'totalPrice': total_price
        }), 201
    except Exception as e:
        conn.rollback()
        return jsonify({'error': str(e)}), 500
    finally:
        conn.close()

@login_required
def get_consumer_orders():
    """Get orders placed by consumer"""
    user_id = get_user_id()
    
    conn = get_db_connection()
    try:
        orders = conn.execute('''
            SELECT 
                co.*,
                u.name as distributor_name,
                u.phone as distributor_phone,
                u.location as distributor_location,
                di.product_name,
                di.category
            FROM consumer_orders co
            JOIN users u ON co.distributor_id = u.id
            JOIN distributor_inventory di ON co.distributor_inventory_id = di.id
            WHERE co.consumer_id = ?
            ORDER BY co.created_at DESC
        ''', (user_id,)).fetchall()
        
        return jsonify({
            'orders': [dict(o) for o in orders]
        }), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 500
    finally:
        conn.close()

@login_required
def get_distributor_consumer_orders():
    """Get orders received by distributor from consumers"""
    user_id = get_user_id()
    
    conn = get_db_connection()
    try:
        orders = conn.execute('''
            SELECT 
                co.*,
                u.name as consumer_name,
                u.phone as consumer_phone,
                di.product_name,
                di.category,
                di.quantity as available_quantity
            FROM consumer_orders co
            JOIN users u ON co.consumer_id = u.id
            JOIN distributor_inventory di ON co.distributor_inventory_id = di.id
            WHERE co.distributor_id = ?
            ORDER BY co.created_at DESC
        ''', (user_id,)).fetchall()
        
        return jsonify({
            'orders': [dict(o) for o in orders]
        }), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 500
    finally:
        conn.close()

@login_required
def distributor_respond_to_consumer_order(order_id):
    """Distributor accepts or rejects consumer order"""
    data = request.get_json()
    user_id = get_user_id()
    
    action = data.get('action')  # 'accept' or 'reject'
    if action not in ['accept', 'reject']:
        return jsonify({'error': 'Invalid action'}), 400
    
    conn = get_db_connection()
    try:
        # Get order details
        order = conn.execute('''
            SELECT co.*, di.quantity as inventory_quantity
            FROM consumer_orders co
            JOIN distributor_inventory di ON co.distributor_inventory_id = di.id
            WHERE co.id = ? AND co.distributor_id = ?
        ''', (order_id, user_id)).fetchone()
        
        if not order:
            return jsonify({'error': 'Order not found'}), 404
        
        if order['status'] != 'pending':
            return jsonify({'error': 'Order already processed'}), 400
        
        if action == 'accept':
            # Check if sufficient quantity is still available
            if order['inventory_quantity'] < order['quantity']:
                return jsonify({'error': 'Insufficient quantity available'}), 400
            
            # Start transaction
            # 1. Update order status
            conn.execute('''
                UPDATE consumer_orders
                SET status = 'accepted', updated_at = ?
                WHERE id = ?
            ''', (datetime.now().timestamp() * 1000, order_id))
            
            # 2. Reduce distributor inventory quantity
            conn.execute('''
                UPDATE distributor_inventory
                SET quantity = quantity - ?, updated_at = ?
                WHERE id = ?
            ''', (order['quantity'], datetime.now().timestamp() * 1000, order['distributor_inventory_id']))
            
            conn.commit()
            return jsonify({'message': 'Order accepted successfully'}), 200
            
        else:  # reject
            conn.execute('''
                UPDATE consumer_orders
                SET status = 'rejected', updated_at = ?
                WHERE id = ?
            ''', (datetime.now().timestamp() * 1000, order_id))
            conn.commit()
            return jsonify({'message': 'Order rejected'}), 200
            
    except Exception as e:
        conn.rollback()
        return jsonify({'error': str(e)}), 500
    finally:
        conn.close()

def register_routes(app):
    """Register all marketplace routes with the Flask app"""
    
    # Farmer Product Management
    app.add_url_rule('/api/marketplace/farmer/products', 'create_farmer_product', 
                     create_farmer_product, methods=['POST'])
    app.add_url_rule('/api/marketplace/farmer/products', 'get_my_farmer_products',
                     get_my_farmer_products, methods=['GET'])
    app.add_url_rule('/api/marketplace/farmer/products/<int:product_id>', 'update_farmer_product',
                     update_farmer_product, methods=['PUT'])
    app.add_url_rule('/api/marketplace/farmer/products/<int:product_id>', 'delete_farmer_product',
                     delete_farmer_product, methods=['DELETE'])
    
    # Distributor Buying from Farmers
    app.add_url_rule('/api/marketplace/farmer/products/all', 'get_farmer_products',
                     get_farmer_products, methods=['GET'])
    app.add_url_rule('/api/marketplace/distributor/orders', 'create_distributor_order',
                     create_distributor_order, methods=['POST'])
    app.add_url_rule('/api/marketplace/distributor/orders', 'get_distributor_orders',
                     get_distributor_orders, methods=['GET'])
    
    # Farmer Order Management
    app.add_url_rule('/api/marketplace/farmer/orders', 'get_farmer_pending_orders',
                     get_farmer_pending_orders, methods=['GET'])
    app.add_url_rule('/api/marketplace/farmer/orders/<int:order_id>/respond', 'farmer_respond_to_order',
                     farmer_respond_to_order, methods=['POST'])
    
    # Distributor Inventory Management
    app.add_url_rule('/api/marketplace/distributor/inventory', 'get_distributor_inventory',
                     get_distributor_inventory, methods=['GET'])
    app.add_url_rule('/api/marketplace/distributor/inventory/<int:inventory_id>', 'update_distributor_inventory',
                     update_distributor_inventory, methods=['PUT'])
    
    # Consumer Marketplace
    app.add_url_rule('/api/marketplace/consumer/products', 'get_active_distributor_products',
                     get_active_distributor_products, methods=['GET'])
    app.add_url_rule('/api/marketplace/consumer/orders', 'create_consumer_order',
                     create_consumer_order, methods=['POST'])
    app.add_url_rule('/api/marketplace/consumer/orders', 'get_consumer_orders',
                     get_consumer_orders, methods=['GET'])
    
    # Distributor Consumer Order Management
    app.add_url_rule('/api/marketplace/distributor/consumer-orders', 'get_distributor_consumer_orders',
                     get_distributor_consumer_orders, methods=['GET'])
    app.add_url_rule('/api/marketplace/distributor/consumer-orders/<int:order_id>/respond', 
                     'distributor_respond_to_consumer_order',
                     distributor_respond_to_consumer_order, methods=['POST'])
