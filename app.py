import os
import json
import shutil
import math
import requests
import smtplib
import random
import string
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from datetime import datetime, timedelta, timezone
from collections import Counter
from decimal import Decimal
import jwt
from functools import wraps
from urllib.parse import urljoin
from dotenv import load_dotenv
import errno
import socket
import flask
from flask import Flask, request, jsonify, render_template, redirect, url_for, session, send_from_directory, make_response, abort
from flask_sqlalchemy import SQLAlchemy
from flask_login import LoginManager, UserMixin, login_user, logout_user, login_required, current_user
from flask_cors import CORS
from werkzeug.security import generate_password_hash, check_password_hash
from flask_compress import Compress
from sqlalchemy import create_engine
from sqlalchemy.exc import OperationalError
import razorpay
import hmac
import hashlib
import qrcode
import io
import base64

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
load_dotenv(os.path.join(BASE_DIR, '.env'))
REACT_BUILD_DIR = os.path.join(BASE_DIR, 'dist', 'public')
USER_DATA_DIR = os.path.join(BASE_DIR, 'user_data')

# Ensure user_data directory exists
os.makedirs(USER_DATA_DIR, exist_ok=True)

FRONTEND_DEV_URL = os.environ.get('FRONTEND_DEV_URL', 'http://127.0.0.1:5173')

# Serve the built React app from dist/public so Flask + React share one host/port
# Don't use static_folder/template_folder - we handle all routing explicitly in serve_react()
app = Flask(__name__)
app.config['SECRET_KEY'] = os.environ.get('SECRET_KEY', 'dev-secret-key-change-in-production')
app.config['SESSION_COOKIE_HTTPONLY'] = True
app.config['SESSION_COOKIE_SAMESITE'] = 'Lax'  # Changed from 'None' to 'Lax' for development
app.config['SESSION_COOKIE_SECURE'] = False
app.config['PERMANENT_SESSION_LIFETIME'] = timedelta(days=7)
app.config['SESSION_COOKIE_NAME'] = 'session'
app.config['SESSION_COOKIE_PATH'] = '/'  # Ensure cookie is available for all paths

# JWT Configuration for fallback authentication (for browsers that don't support cookies well)
JWT_SECRET_KEY = os.environ.get('JWT_SECRET_KEY', 'farmpulse-jwt-secret-key-change-in-production')
JWT_ALGORITHM = 'HS256'
JWT_EXPIRATION_HOURS = 24

# ==================== RAZORPAY PAYMENT GATEWAY ====================
RAZORPAY_KEY_ID = os.environ.get('RAZORPAY_KEY_ID', '')
RAZORPAY_KEY_SECRET = os.environ.get('RAZORPAY_KEY_SECRET', '')
razorpay_client = None
if RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET:
    razorpay_client = razorpay.Client(auth=(RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET))
    print(f"[Razorpay] Initialized with key: {RAZORPAY_KEY_ID[:12]}...")
else:
    print("[Razorpay] WARNING: RAZORPAY_KEY_ID or RAZORPAY_KEY_SECRET not set. Payments will not work.")

# Compress responses so large market payloads stay small over the wire
Compress(app)


def utcnow() -> datetime:
    """Return a timezone-aware UTC datetime for defaults."""
    return datetime.now(timezone.utc)


def normalize_sqlite_url(raw_url: str) -> str:
    """Convert a sqlite file URL into an SQLAlchemy-friendly URL."""
    path = raw_url[len('file:') :]
    if path.startswith("///"):
        path = path[3:]
    abs_path = os.path.abspath(os.path.join(BASE_DIR, path)) if not os.path.isabs(path) else path
    normalized = abs_path.replace('\\', '/')
    return f'sqlite:///{normalized}'


def resolve_database_url(raw_url: str | None) -> str:
    """Validate the configured database URL and fall back to SQLite if it cannot be reached."""
    fallback = 'sqlite:///farmpulse.db'
    if not raw_url:
        return fallback

    normalized_url = raw_url
    if raw_url.startswith('postgres://'):
        normalized_url = raw_url.replace('postgres://', 'postgresql://', 1)
    elif raw_url.startswith('file:'):
        normalized_url = normalize_sqlite_url(raw_url)
    elif raw_url.startswith('sqlite:') and not raw_url.startswith('sqlite:///'):
        # ensure triple slash so SQLAlchemy treats it as file path
        normalized_url = raw_url.replace('sqlite:/', 'sqlite:///', 1)

    try:
        test_engine = create_engine(normalized_url)
        with test_engine.connect():
            pass
        test_engine.dispose()
        return normalized_url
    except OperationalError as exc:
        app.logger.warning(
            'Unable to connect to %s; falling back to SQLite (%s). Error: %s',
            normalized_url,
            fallback,
            exc,
        )
        return fallback

# Prefer DATABASE_URL; fall back to local SQLite for easy dev.
db_url = resolve_database_url(os.environ.get('DATABASE_URL'))
app.config['SQLALCHEMY_DATABASE_URI'] = db_url
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False

db = SQLAlchemy(app)
login_manager = LoginManager(app)
# Allow credentials and set allowed origins for React dev server
CORS(app, supports_credentials=True, origins=[
    'http://localhost:3000',  # React dev server
    'http://127.0.0.1:3000',
    'http://localhost:5173',  # Vite dev server (main app)
    'http://127.0.0.1:5173',
    'http://localhost:5174',  # Vite dev server (delivery app)
    'http://127.0.0.1:5174',
    'http://localhost:5175',  # Vite dev server (delivery app alt)
    'http://127.0.0.1:5175',
    'http://localhost:5178',  # Vite dev server (admin/support panel)
    'http://127.0.0.1:5178',
    'http://localhost:5179',  # Vite dev server (support console)
    'http://127.0.0.1:5179',
    'http://localhost:5000',  # Flask server
    'http://127.0.0.1:5000',
])

# Global error handler to ensure all errors return JSON
@app.errorhandler(Exception)
def handle_error(error):
    """Global error handler that returns JSON for all errors"""
    print(f"[ERROR] Unhandled exception: {error}")
    import traceback
    tb = traceback.format_exc()
    traceback.print_exc()
    
    # Log to system_error_logs table for admin panel visibility
    try:
        err_log = SystemErrorLog(
            error_type='api_error',
            endpoint=request.path if request else None,
            message=str(error),
            stack_trace=tb,
            user_id=current_user.id if current_user and current_user.is_authenticated else None,
        )
        db.session.add(err_log)
        db.session.commit()
    except Exception:
        db.session.rollback()  # Don't let logging failure cascade
    
    # Return JSON error response
    return jsonify({
        'message': 'An unexpected error occurred. Please try again later.',
        'code': 'INTERNAL_ERROR',
        'error': str(error) if app.debug else None
    }), 500

# Import and register blueprints
from ai_insights import ai_bp
from chatbot import chatbot_bp
app.register_blueprint(ai_bp)
app.register_blueprint(chatbot_bp)

# Import and register marketplace routes
import marketplace_api
marketplace_api.register_routes(app)

# Import and register admin panel API (init_admin_api called after models are defined)
from admin_api import admin_bp, init_admin_api
app.register_blueprint(admin_bp)

# Import and register user support API (init_support_api called after models are defined)
from support_api import support_bp, init_support_api
app.register_blueprint(support_bp)

# Proper teardown handlers to prevent "Working outside of application context" errors
@app.teardown_appcontext
def shutdown_session(exception=None):
    """Clean up database session after each request"""
    try:
        db.session.remove()
    except Exception as e:
        app.logger.warning(f"Error removing database session: {e}")

# Default to fast mode in dev to avoid slow external calls; set FAST_MARKET_PRICES=0 to re-enable live lookups
FAST_MARKET_PRICES = os.environ.get('FAST_MARKET_PRICES', '1').lower() in ('1', 'true', 'yes')

AGMARKNET_API_URL = os.environ.get('AGMARKNET_API_URL', 'https://api.data.gov.in/resource/9ef84268-d588-465a-a308-a864a43d0070')
AGMARKNET_API_KEY = os.environ.get('AGMARKNET_API_KEY', '579b464db66ec23bdd000001cdd3946e44ce4aad7209ff7b23ac571b')
AGMARKNET_CACHE_TTL = int(os.environ.get('AGMARKNET_CACHE_TTL', '900'))  # seconds (15 minutes)
MANDI_PRICE_MARGIN = 0.20  # ±20% guardrail for farmer listings

# ==================== EMAIL OTP CONFIGURATION ====================
 
# In-memory OTP storage (in production, use Redis or database)
otp_store = {}

# SMTP Configuration
SMTP_HOST = os.environ.get('SMTP_HOST', 'smtp.gmail.com')
SMTP_PORT = int(os.environ.get('SMTP_PORT', 587))
SMTP_USER = os.environ.get('SMTP_USER', 'rahulsprojectagri@gmail.com')
SMTP_PASS = os.environ.get('SMTP_PASS', 'upofmllqyhylgdbn')
SMTP_FROM = os.environ.get('SMTP_FROM', 'rahulsprojectagri@gmail.com')

def generate_otp():
    """Generate 6-digit OTP"""
    return ''.join(random.choices(string.digits, k=6))

def send_otp_email(email, otp):
    """Send OTP email using SMTP"""
    try:
        msg = MIMEMultipart('alternative')
        msg['Subject'] = 'Email Verification OTP - FARMPULSE'
        msg['From'] = SMTP_FROM
        msg['To'] = email

        # Plain text version
        text = f"""
FARMPULSE - Email Verification

Your OTP Code: {otp}

This code is valid for 10 minutes.

If you didn't request this verification, please ignore this email.

- The FARMPULSE Team
        """

        # HTML version
        html = f"""
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body {{ font-family: Arial, sans-serif; line-height: 1.6; color: #333; }}
    .container {{ max-width: 600px; margin: 0 auto; padding: 20px; }}
    .header {{ background: linear-gradient(135deg, #22c55e, #16a34a); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }}
    .content {{ background: #f9fafb; padding: 30px; border-radius: 0 0 10px 10px; }}
    .otp-box {{ background: white; border: 2px dashed #22c55e; border-radius: 10px; padding: 20px; text-align: center; margin: 20px 0; }}
    .otp-code {{ font-size: 36px; font-weight: bold; color: #22c55e; letter-spacing: 8px; }}
    .footer {{ text-align: center; margin-top: 20px; color: #666; font-size: 12px; }}
    .warning {{ background: #fef3c7; border-left: 4px solid #f59e0b; padding: 10px 15px; margin: 20px 0; }}
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>🌾 FARMPULSE</h1>
      <p>Email Verification</p>
    </div>
    <div class="content">
      <h2>Verify Your Email Address</h2>
      <p>Hello,</p>
      <p>Thank you for registering with FARMPULSE! To complete your registration, please use the following One-Time Password (OTP):</p>
      
      <div class="otp-box">
        <p style="margin: 0; color: #666;">Your OTP Code</p>
        <p class="otp-code">{otp}</p>
        <p style="margin: 0; color: #666; font-size: 14px;">Valid for 10 minutes</p>
      </div>
      
      <div class="warning">
        <strong>⚠️ Security Notice:</strong> Never share this OTP with anyone. FARMPULSE staff will never ask for your OTP.
      </div>
      
      <p>If you didn't request this verification, please ignore this email.</p>
      
      <p>Best regards,<br><strong>The FARMPULSE Team</strong></p>
    </div>
    <div class="footer">
      <p>This is an automated message. Please do not reply to this email.</p>
      <p>© {datetime.now().year} FARMPULSE. All rights reserved.</p>
    </div>
  </div>
</body>
</html>
        """

        part1 = MIMEText(text, 'plain')
        part2 = MIMEText(html, 'html')
        msg.attach(part1)
        msg.attach(part2)

        # Connect to SMTP server and send
        with smtplib.SMTP(SMTP_HOST, SMTP_PORT) as server:
            server.starttls()
            server.login(SMTP_USER, SMTP_PASS)
            server.sendmail(SMTP_FROM, email, msg.as_string())
        
        print(f"OTP sent successfully to {email}")
        return True
    except Exception as e:
        print(f"Error sending OTP email: {e}")
        return False

def store_otp(email, otp, user_data=None):
    """Store OTP with expiration (10 minutes)"""
    expires_at = datetime.now() + timedelta(minutes=10)
    otp_store[email.lower()] = {
        'otp': otp,
        'expires_at': expires_at,
        'user_data': user_data
    }

def verify_otp(email, otp):
    """Verify OTP"""
    stored = otp_store.get(email.lower())
    
    if not stored:
        return {'valid': False, 'message': 'No OTP found. Please request a new one.'}
    
    if datetime.now() > stored['expires_at']:
        del otp_store[email.lower()]
        return {'valid': False, 'message': 'OTP has expired. Please request a new one.'}
    
    if stored['otp'] != otp:
        return {'valid': False, 'message': 'Invalid OTP. Please try again.'}
    
    # OTP is valid
    user_data = stored.get('user_data')
    del otp_store[email.lower()]
    return {'valid': True, 'user_data': user_data, 'message': 'OTP verified successfully!'}

def has_active_otp(email):
    """Check if OTP exists and is not expired"""
    stored = otp_store.get(email.lower())
    if not stored:
        return False
    if datetime.now() > stored['expires_at']:
        del otp_store[email.lower()]
        return False
    return True

# Custom unauthorized handler for API

# Custom unauthorized handler for API
@login_manager.unauthorized_handler
def unauthorized():
    return jsonify({'message': 'Authentication required', 'code': 'UNAUTHORIZED'}), 401

# ==================== MODELS ====================

class User(UserMixin, db.Model):
    __tablename__ = 'users'
    id = db.Column(db.String(36), primary_key=True, default=lambda: str(__import__('uuid').uuid4()))
    email = db.Column(db.String(255), unique=True, nullable=False)
    password = db.Column(db.String(255), nullable=False)
    name = db.Column(db.String(255), nullable=False)
    role = db.Column(db.String(50), nullable=False)  # farmer, distributor, consumer, delivery_partner
    phone = db.Column(db.String(50))
    location = db.Column(db.String(255))
    location_lat = db.Column(db.Numeric(10, 7))  # GPS latitude for primary location
    location_lng = db.Column(db.Numeric(10, 7))  # GPS longitude for primary location
    
    # Extended profile fields
    avatar_url = db.Column(db.String(500))
    bio = db.Column(db.Text)
    company_name = db.Column(db.String(255))  # For distributors
    gstin = db.Column(db.String(50))  # For distributors
    farm_size = db.Column(db.String(100))  # For farmers
    farm_type = db.Column(db.String(100))  # For farmers (organic, conventional, etc.)
    delivery_address = db.Column(db.Text)  # For consumers
    delivery_lat = db.Column(db.Numeric(10, 7))  # GPS latitude for delivery address
    delivery_lng = db.Column(db.Numeric(10, 7))  # GPS longitude for delivery address
    pickup_address = db.Column(db.Text)  # Dedicated pickup location for farmers/distributors
    pickup_lat = db.Column(db.Numeric(10, 7))  # GPS latitude for pickup address
    pickup_lng = db.Column(db.Numeric(10, 7))  # GPS longitude for pickup address
    preferences = db.Column(db.Text)  # JSON string for user preferences
    
    # Razorpay Route — linked account ID for receiving payouts (distributors / farmers)
    razorpay_account_id = db.Column(db.String(255))  # e.g. acc_XXXXXXXXXXXXXXX
    bank_account_name = db.Column(db.String(255))  # Account holder name
    bank_account_number = db.Column(db.String(50))  # Bank account number (masked in to_dict)
    bank_ifsc = db.Column(db.String(20))  # IFSC code
    upi_id = db.Column(db.String(255))  # UPI ID for direct payments e.g. seller@upi
    
    created_at = db.Column(db.DateTime, default=utcnow)
    updated_at = db.Column(db.DateTime, default=utcnow, onupdate=utcnow)
    last_login = db.Column(db.DateTime)
    is_verified = db.Column(db.Boolean, default=False)
    is_suspended = db.Column(db.Boolean, default=False)
    payout_verified = db.Column(db.Boolean, default=False)
    
    crops = db.relationship('Crop', backref='farmer', lazy=True, foreign_keys='Crop.farmer_id')
    inventory = db.relationship('Inventory', backref='distributor', lazy=True, foreign_keys='Inventory.distributor_id')
    
    def to_dict(self, include_private=False):
        """Convert user to dictionary"""
        data = {
            'id': self.id,
            'email': self.email,
            'name': self.name,
            'role': self.role,
            'phone': self.phone,
            'location': self.location,
            'locationLat': float(self.location_lat) if self.location_lat else None,
            'locationLng': float(self.location_lng) if self.location_lng else None,
            'avatarUrl': self.avatar_url,
            'bio': self.bio,
            'companyName': self.company_name,
            'gstin': self.gstin,
            'farmSize': self.farm_size,
            'farmType': self.farm_type,
            'deliveryAddress': self.delivery_address,
            'deliveryLat': float(self.delivery_lat) if self.delivery_lat else None,
            'deliveryLng': float(self.delivery_lng) if self.delivery_lng else None,
            'pickupAddress': self.pickup_address,
            'pickupLat': float(self.pickup_lat) if self.pickup_lat else None,
            'pickupLng': float(self.pickup_lng) if self.pickup_lng else None,
            'upiId': self.upi_id,
            'preferences': json.loads(self.preferences) if self.preferences else {},
            'createdAt': self.created_at.isoformat() if self.created_at else None,
            'updatedAt': self.updated_at.isoformat() if self.updated_at else None,
            'lastLogin': self.last_login.isoformat() if self.last_login else None,
            'isVerified': self.is_verified,
            'isSuspended': self.is_suspended if self.is_suspended is not None else False,
            'payoutVerified': self.payout_verified if self.payout_verified is not None else False,
        }
        return data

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
    quantity = db.Column(db.Numeric(12, 2), default=0)
    status = db.Column(db.String(50), default='in_stock')  # in_stock, low_stock, out_of_stock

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
    created_at = db.Column(db.DateTime, default=utcnow)
    
    customer = db.relationship('User', foreign_keys=[customer_id], backref='customer_orders')
    distributor_user = db.relationship('User', foreign_keys=[distributor_id], backref='distributor_orders')

class PriceHistory(db.Model):
    __tablename__ = 'price_history'
    id = db.Column(db.Integer, primary_key=True)
    product_id = db.Column(db.Integer, db.ForeignKey('products.id'), nullable=False)
    price = db.Column(db.Numeric(10, 2), nullable=False)
    recorded_at = db.Column(db.DateTime, default=utcnow)

class ActivityLog(db.Model):
    __tablename__ = 'activity_logs'
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.String(36), db.ForeignKey('users.id'), nullable=False)
    action = db.Column(db.String(100), nullable=False)  # login, view_product, place_order, etc.
    details = db.Column(db.Text)  # JSON string with action details
    page = db.Column(db.String(255))  # page/route visited
    ip_address = db.Column(db.String(50))
    user_agent = db.Column(db.String(500))
    created_at = db.Column(db.DateTime, default=utcnow)
    
    user = db.relationship('User', backref='activities')

class FarmerProductListing(db.Model):
    __tablename__ = 'farmer_product_listings'
    id = db.Column(db.Integer, primary_key=True)
    farmer_id = db.Column(db.String(36), db.ForeignKey('users.id'), nullable=False)
    product_name = db.Column(db.String(255), nullable=False)
    category = db.Column(db.String(100), nullable=False)
    quantity = db.Column(db.Numeric(12, 2), nullable=False)
    unit = db.Column(db.String(50), nullable=False)
    price_per_kg = db.Column(db.Numeric(10, 2), nullable=False)
    mandi_price_per_kg = db.Column(db.Numeric(10, 2), nullable=False)
    min_allowed_price = db.Column(db.Numeric(10, 2), nullable=False)
    max_allowed_price = db.Column(db.Numeric(10, 2), nullable=False)
    harvest_date = db.Column(db.Date)
    location = db.Column(db.String(255))
    image_url = db.Column(db.Text)
    status = db.Column(db.String(50), default='available')  # available, sold_out, archived
    created_at = db.Column(db.DateTime, default=utcnow)
    updated_at = db.Column(db.DateTime, default=utcnow, onupdate=utcnow)

    farmer = db.relationship('User', backref='farmer_listings')

    def to_dict(self):
        return {
            'id': self.id,
            'farmerId': self.farmer_id,
            'productName': self.product_name,
            'category': self.category,
            'quantity': float(self.quantity),
            'unit': self.unit,
            'pricePerKg': float(self.price_per_kg),
            'mandiPricePerKg': float(self.mandi_price_per_kg),
            'minAllowedPrice': float(self.min_allowed_price),
            'maxAllowedPrice': float(self.max_allowed_price),
            'harvestDate': self.harvest_date.isoformat() if self.harvest_date else None,
            'location': self.location,
            'imageUrl': self.image_url,
            'status': self.status,
            'createdAt': self.created_at.isoformat() if self.created_at else None,
            'updatedAt': self.updated_at.isoformat() if self.updated_at else None,
        }

class MarketplaceOrder(db.Model):
    __tablename__ = 'marketplace_orders'
    id = db.Column(db.Integer, primary_key=True)
    listing_id = db.Column(db.Integer, db.ForeignKey('farmer_product_listings.id'), nullable=False)
    buyer_id = db.Column(db.String(36), db.ForeignKey('users.id'), nullable=False)
    buyer_role = db.Column(db.String(50), nullable=False)  # distributor or consumer
    quantity = db.Column(db.Numeric(12, 2), nullable=False)
    price_per_kg = db.Column(db.Numeric(10, 2), nullable=False)
    status = db.Column(db.String(50), default='pending')  # pending, accepted, rejected, completed, cancelled
    message = db.Column(db.Text)
    created_at = db.Column(db.DateTime, default=utcnow)

    listing = db.relationship('FarmerProductListing', backref='orders')
    buyer = db.relationship('User', backref='marketplace_orders')

    def to_dict(self):
        return {
            'id': self.id,
            'listingId': self.listing_id,
            'buyerId': self.buyer_id,
            'buyerRole': self.buyer_role,
            'quantity': float(self.quantity),
            'pricePerKg': float(self.price_per_kg),
            'status': self.status,
            'message': self.message,
            'createdAt': self.created_at.isoformat() if self.created_at else None,
        }

class DistributorInventory(db.Model):
    __tablename__ = 'distributor_inventory'
    id = db.Column(db.Integer, primary_key=True)
    distributor_id = db.Column(db.String(36), db.ForeignKey('users.id'), nullable=False)
    product_name = db.Column(db.String(255), nullable=False)
    category = db.Column(db.String(100), nullable=False)
    quantity = db.Column(db.Numeric(12, 2), nullable=False)
    unit = db.Column(db.String(50), nullable=False)
    cost_per_kg = db.Column(db.Numeric(10, 2), nullable=False)  # What distributor paid
    selling_price_per_kg = db.Column(db.Numeric(10, 2), nullable=False)  # What distributor sells for
    source_order_id = db.Column(db.Integer, db.ForeignKey('marketplace_orders.id'), nullable=True)  # If from farmer order
    status = db.Column(db.String(50), default='available')  # available, out_of_stock
    created_at = db.Column(db.DateTime, default=utcnow)
    updated_at = db.Column(db.DateTime, default=utcnow, onupdate=utcnow)

    distributor = db.relationship('User', backref='inventory_items')
    source_order = db.relationship('MarketplaceOrder', backref='inventory_items')

    def to_dict(self):
        return {
            'id': self.id,
            'distributorId': self.distributor_id,
            'productName': self.product_name,
            'category': self.category,
            'quantity': float(self.quantity),
            'unit': self.unit,
            'costPerKg': float(self.cost_per_kg),
            'sellingPricePerKg': float(self.selling_price_per_kg),
            'sourceOrderId': self.source_order_id,
            'status': self.status,
            'createdAt': self.created_at.isoformat() if self.created_at else None,
            'updatedAt': self.updated_at.isoformat() if self.updated_at else None,
        }

class ConsumerOrder(db.Model):
    __tablename__ = 'consumer_orders'
    id = db.Column(db.Integer, primary_key=True)
    inventory_id = db.Column(db.Integer, db.ForeignKey('distributor_inventory.id'), nullable=False)
    consumer_id = db.Column(db.String(36), db.ForeignKey('users.id'), nullable=False)
    distributor_id = db.Column(db.String(36), db.ForeignKey('users.id'), nullable=False)  # seller ID (farmer or distributor)
    seller_type = db.Column(db.String(50), default='distributor')  # 'farmer' or 'distributor'
    quantity = db.Column(db.Numeric(12, 2), nullable=False)
    price_per_kg = db.Column(db.Numeric(10, 2), nullable=False)
    status = db.Column(db.String(50), default='pending')  # pending, accepted, rejected, confirmed, completed, cancelled
    message = db.Column(db.Text)
    created_at = db.Column(db.DateTime, default=utcnow)
    
    # Payment fields
    payment_status = db.Column(db.String(50), default='pending')  # pending, paid, failed
    payment_id = db.Column(db.String(255))  # Razorpay payment ID
    payment_method = db.Column(db.String(50))  # UPI, Card, Net Banking, Cash on Delivery
    payment_timestamp = db.Column(db.DateTime)

    # Delivery & Pickup addresses (set by consumer/distributor before order is confirmed)
    delivery_address = db.Column(db.Text)  # Consumer's delivery address
    pickup_address = db.Column(db.Text)    # Seller's pickup address
    delivery_fee = db.Column(db.Numeric(10, 2), default=0)  # Delivery charge added to payment

    inventory_item = db.relationship('DistributorInventory', backref='consumer_orders')
    consumer = db.relationship('User', foreign_keys=[consumer_id], backref='consumer_orders')
    distributor = db.relationship('User', foreign_keys=[distributor_id], backref='distributor_consumer_orders')

    def to_dict(self):
        return {
            'id': self.id,
            'inventoryId': self.inventory_id,
            'consumerId': self.consumer_id,
            'distributorId': self.distributor_id,
            'quantity': float(self.quantity),
            'pricePerKg': float(self.price_per_kg),
            'status': self.status,
            'message': self.message,
            'createdAt': self.created_at.isoformat() if self.created_at else None,
            'paymentStatus': self.payment_status or 'pending',
            'paymentId': self.payment_id,
            'paymentMethod': self.payment_method,
            'paymentTimestamp': self.payment_timestamp.isoformat() if self.payment_timestamp else None,
            'deliveryAddress': self.delivery_address,
            'pickupAddress': self.pickup_address,
            'deliveryFee': float(self.delivery_fee) if self.delivery_fee else 0,
            'sellerType': self.seller_type or 'distributor',
        }


# ---- Distance & delivery-fee helpers ----

def haversine_distance(lat1, lng1, lat2, lng2):
    """Return the great-circle distance in km between two GPS points."""
    R = 6371  # Earth radius in km
    dlat = math.radians(lat2 - lat1)
    dlng = math.radians(lng2 - lng1)
    a = (math.sin(dlat / 2) ** 2
         + math.cos(math.radians(lat1)) * math.cos(math.radians(lat2))
         * math.sin(dlng / 2) ** 2)
    return R * 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))


def calculate_delivery_fee(distance_km):
    """Delivery-fee schedule:
    • ₹20 minimum for distances up to 3 km
    • Above 3 km → ₹20 + ₹7 for every additional 1 km (rounded up)
    """
    BASE_FEE = 20          # ₹20 for the first 3 km
    BASE_KM = 3            # km covered by the base fee
    PER_KM_EXTRA = 7       # ₹7 per extra km

    if distance_km is None:
        return BASE_FEE     # default to minimum when GPS unavailable

    if distance_km <= BASE_KM:
        return BASE_FEE

    extra_km = math.ceil(distance_km - BASE_KM)
    return BASE_FEE + extra_km * PER_KM_EXTRA


def get_seller_pickup_coords(distributor):
    """Get seller's pickup GPS coordinates.
    Priority: location_lat/lng (set from profile map) > pickup_lat/lng (legacy/fallback).
    """
    if not distributor:
        return None, None
    lat = float(distributor.location_lat) if distributor.location_lat else (float(distributor.pickup_lat) if distributor.pickup_lat else None)
    lng = float(distributor.location_lng) if distributor.location_lng else (float(distributor.pickup_lng) if distributor.pickup_lng else None)
    return lat, lng


def get_buyer_delivery_coords(consumer):
    """Get buyer's delivery GPS coordinates.
    Priority: delivery_lat/lng (set from profile) > location_lat/lng (fallback).
    """
    if not consumer:
        return None, None
    lat = float(consumer.delivery_lat) if consumer.delivery_lat else (float(consumer.location_lat) if consumer.location_lat else None)
    lng = float(consumer.delivery_lng) if consumer.delivery_lng else (float(consumer.location_lng) if consumer.location_lng else None)
    return lat, lng


class DeliveryTask(db.Model):
    """Delivery task created automatically when an order is confirmed & paid."""
    __tablename__ = 'delivery_tasks'
    id = db.Column(db.Integer, primary_key=True)
    order_id = db.Column(db.Integer, db.ForeignKey('consumer_orders.id'), nullable=False, unique=True)
    delivery_partner_id = db.Column(db.String(36), db.ForeignKey('users.id'), nullable=True)  # null = unassigned
    status = db.Column(db.String(50), default='available')  # available, accepted, picked_up, in_transit, delivered, cancelled

    # Pickup info (from distributor)
    pickup_name = db.Column(db.String(255))
    pickup_phone = db.Column(db.String(50))
    pickup_address = db.Column(db.Text)
    pickup_lat = db.Column(db.Numeric(10, 7))
    pickup_lng = db.Column(db.Numeric(10, 7))

    # Drop-off info (consumer)
    dropoff_name = db.Column(db.String(255))
    dropoff_phone = db.Column(db.String(50))
    dropoff_address = db.Column(db.Text)
    dropoff_lat = db.Column(db.Numeric(10, 7))
    dropoff_lng = db.Column(db.Numeric(10, 7))

    product_name = db.Column(db.String(255))
    quantity = db.Column(db.Numeric(12, 2))
    unit = db.Column(db.String(50))
    order_value = db.Column(db.Numeric(12, 2))  # total price of the order
    delivery_fee = db.Column(db.Numeric(10, 2), default=20)  # minimum ₹20
    distance_km = db.Column(db.Numeric(10, 2))  # calculated distance between pickup & dropoff
    notes = db.Column(db.Text)

    accepted_at = db.Column(db.DateTime)
    picked_up_at = db.Column(db.DateTime)
    delivered_at = db.Column(db.DateTime)
    created_at = db.Column(db.DateTime, default=utcnow)
    updated_at = db.Column(db.DateTime, default=utcnow, onupdate=utcnow)

    # Relationships
    order = db.relationship('ConsumerOrder', backref=db.backref('delivery_task', uselist=False))
    delivery_partner = db.relationship('User', foreign_keys=[delivery_partner_id], backref='delivery_tasks')

    def to_dict(self):
        return {
            'id': self.id,
            'orderId': self.order_id,
            'deliveryPartnerId': self.delivery_partner_id,
            'status': self.status,
            'pickupName': self.pickup_name,
            'pickupPhone': self.pickup_phone,
            'pickupAddress': self.pickup_address,
            'pickupLat': float(self.pickup_lat) if self.pickup_lat else None,
            'pickupLng': float(self.pickup_lng) if self.pickup_lng else None,
            'dropoffName': self.dropoff_name,
            'dropoffPhone': self.dropoff_phone,
            'dropoffAddress': self.dropoff_address,
            'dropoffLat': float(self.dropoff_lat) if self.dropoff_lat else None,
            'dropoffLng': float(self.dropoff_lng) if self.dropoff_lng else None,
            'productName': self.product_name,
            'quantity': float(self.quantity) if self.quantity else None,
            'unit': self.unit,
            'orderValue': float(self.order_value) if self.order_value else None,
            'deliveryFee': float(self.delivery_fee) if self.delivery_fee else 0,
            'distanceKm': float(self.distance_km) if self.distance_km else None,
            'notes': self.notes,
            'acceptedAt': self.accepted_at.isoformat() if self.accepted_at else None,
            'pickedUpAt': self.picked_up_at.isoformat() if self.picked_up_at else None,
            'deliveredAt': self.delivered_at.isoformat() if self.delivered_at else None,
            'createdAt': self.created_at.isoformat() if self.created_at else None,
            'updatedAt': self.updated_at.isoformat() if self.updated_at else None,
        }


# ==================== ADMIN PANEL MODELS ====================

class SupportTicket(db.Model):
    """Customer support tickets submitted by users, resolved by admins."""
    __tablename__ = 'support_tickets'
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.String(36), db.ForeignKey('users.id'), nullable=False)
    subject = db.Column(db.String(255), nullable=False)
    description = db.Column(db.Text, nullable=False)
    category = db.Column(db.String(100), default='general')  # general, order, payment, delivery, account
    status = db.Column(db.String(50), default='open')  # open, in_progress, resolved, closed
    priority = db.Column(db.String(50), default='medium')  # low, medium, high, urgent
    created_at = db.Column(db.DateTime, default=utcnow)
    updated_at = db.Column(db.DateTime, default=utcnow, onupdate=utcnow)
    resolved_at = db.Column(db.DateTime)

    user = db.relationship('User', backref='support_tickets')

    def to_dict(self):
        return {
            'id': self.id,
            'userId': self.user_id,
            'subject': self.subject,
            'description': self.description,
            'category': self.category,
            'status': self.status,
            'priority': self.priority,
            'createdAt': self.created_at.isoformat() if self.created_at else None,
            'updatedAt': self.updated_at.isoformat() if self.updated_at else None,
            'resolvedAt': self.resolved_at.isoformat() if self.resolved_at else None,
        }


class TicketReply(db.Model):
    """Replies on support tickets from users or admins."""
    __tablename__ = 'ticket_replies'
    id = db.Column(db.Integer, primary_key=True)
    ticket_id = db.Column(db.Integer, db.ForeignKey('support_tickets.id'), nullable=False)
    user_id = db.Column(db.String(36), db.ForeignKey('users.id'), nullable=False)
    message = db.Column(db.Text, nullable=False)
    is_admin = db.Column(db.Boolean, default=False)
    created_at = db.Column(db.DateTime, default=utcnow)

    ticket = db.relationship('SupportTicket', backref='replies')
    user = db.relationship('User')

    def to_dict(self):
        return {
            'id': self.id,
            'ticketId': self.ticket_id,
            'userId': self.user_id,
            'message': self.message,
            'isAdmin': self.is_admin,
            'createdAt': self.created_at.isoformat() if self.created_at else None,
        }


class AdminActionLog(db.Model):
    """Audit log of admin actions (suspend user, verify payout, etc.)."""
    __tablename__ = 'admin_action_logs'
    id = db.Column(db.Integer, primary_key=True)
    admin_id = db.Column(db.String(36), db.ForeignKey('users.id'), nullable=False)
    action = db.Column(db.String(100), nullable=False)  # e.g. suspend_user, verify_payout, resolve_ticket
    target_type = db.Column(db.String(50))  # user, order, ticket
    target_id = db.Column(db.String(100))
    details = db.Column(db.Text)  # JSON details
    created_at = db.Column(db.DateTime, default=utcnow)

    admin = db.relationship('User', backref='admin_actions')

    def to_dict(self):
        return {
            'id': self.id,
            'adminId': self.admin_id,
            'action': self.action,
            'targetType': self.target_type,
            'targetId': self.target_id,
            'details': self.details,
            'createdAt': self.created_at.isoformat() if self.created_at else None,
        }


class SystemErrorLog(db.Model):
    """Captures API errors, payment failures, and delivery assignment issues."""
    __tablename__ = 'system_error_logs'
    id = db.Column(db.Integer, primary_key=True)
    error_type = db.Column(db.String(100), nullable=False)  # api_error, payment_failure, delivery_issue
    endpoint = db.Column(db.String(255))
    message = db.Column(db.Text, nullable=False)
    stack_trace = db.Column(db.Text)
    user_id = db.Column(db.String(36), db.ForeignKey('users.id'), nullable=True)
    metadata_json = db.Column(db.Text)  # JSON string with extra context
    created_at = db.Column(db.DateTime, default=utcnow)

    user = db.relationship('User', backref='error_logs')

    def to_dict(self):
        return {
            'id': self.id,
            'errorType': self.error_type,
            'endpoint': self.endpoint,
            'message': self.message,
            'stackTrace': self.stack_trace,
            'userId': self.user_id,
            'metadata': self.metadata_json,
            'createdAt': self.created_at.isoformat() if self.created_at else None,
        }


def create_delivery_task_for_order(order):
    """Auto-create a delivery task when an order is confirmed & paid."""
    # Check if task already exists
    existing = DeliveryTask.query.filter_by(order_id=order.id).first()
    if existing:
        return existing

    distributor = User.query.get(order.distributor_id)
    consumer = User.query.get(order.consumer_id)
    inventory_item = order.inventory_item

    # Resolve pickup address: order override > profile pickup_address > profile location
    resolved_pickup = order.pickup_address
    if not resolved_pickup and distributor:
        resolved_pickup = distributor.pickup_address or distributor.location
    if not resolved_pickup:
        resolved_pickup = 'Contact seller'

    # Resolve pickup coordinates from profile (prefer location_lat set from profile map)
    resolved_pickup_lat, resolved_pickup_lng = get_seller_pickup_coords(distributor)

    # Resolve dropoff GPS coordinates from consumer profile
    resolved_dropoff_lat, resolved_dropoff_lng = get_buyer_delivery_coords(consumer)

    # Calculate distance and delivery fee
    dist = None
    if resolved_pickup_lat and resolved_pickup_lng and resolved_dropoff_lat and resolved_dropoff_lng:
        dist = round(haversine_distance(resolved_pickup_lat, resolved_pickup_lng, resolved_dropoff_lat, resolved_dropoff_lng), 2)
    fee = calculate_delivery_fee(dist)
    app.logger.info(f"[DELIVERY] Distance: {dist} km | Fee: ₹{fee}")

    task = DeliveryTask(
        order_id=order.id,
        status='available',
        pickup_name=distributor.name if distributor else 'Unknown',
        pickup_phone=distributor.phone if distributor else None,
        pickup_address=resolved_pickup,
        pickup_lat=resolved_pickup_lat,
        pickup_lng=resolved_pickup_lng,
        dropoff_name=consumer.name if consumer else 'Unknown',
        dropoff_phone=consumer.phone if consumer else None,
        dropoff_address=order.delivery_address or consumer.delivery_address or consumer.location or 'Contact buyer',
        dropoff_lat=resolved_dropoff_lat,
        dropoff_lng=resolved_dropoff_lng,
        product_name=inventory_item.product_name if inventory_item else 'Product',
        quantity=order.quantity,
        unit=inventory_item.unit if inventory_item else 'kg',
        order_value=float(order.quantity * order.price_per_kg),
        delivery_fee=fee,
        distance_km=dist,
    )
    db.session.add(task)
    db.session.commit()
    app.logger.info(f"[DELIVERY] Created task #{task.id} for order #{order.id}")
    return task


# ==================== USER DATA FOLDER MANAGEMENT ====================

def get_user_folder(user_id):
    """Get or create user's personal data folder"""
    user_folder = os.path.join(USER_DATA_DIR, str(user_id))
    os.makedirs(user_folder, exist_ok=True)
    
    # Create subfolders for different data types
    subfolders = ['activities', 'analytics', 'exports', 'preferences', 'profile', 'orders', 'products', 'fields']
    for subfolder in subfolders:
        os.makedirs(os.path.join(user_folder, subfolder), exist_ok=True)
    
    return user_folder

def init_user_role_data(user_id, role, user_data):
    """Initialize role-specific data structure for new user"""
    user_folder = get_user_folder(user_id)
    
    # Save main profile data
    profile_file = os.path.join(user_folder, 'profile', 'main.json')
    with open(profile_file, 'w') as f:
        json.dump(user_data, f, indent=2, default=str)
    
    # Initialize role-specific data
    if role == 'farmer':
        # Farmer-specific data files
        farmer_data = {
            'crops': [],
            'harvests': [],
            'equipment': [],
            'farmDetails': {
                'farmSize': user_data.get('farmSize'),
                'farmType': user_data.get('farmType'),
                'location': user_data.get('location')
            },
            'createdAt': utcnow().isoformat()
        }
        with open(os.path.join(user_folder, 'profile', 'farmer_data.json'), 'w') as f:
            json.dump(farmer_data, f, indent=2)
            
    elif role == 'distributor':
        # Distributor-specific data files
        distributor_data = {
            'inventory': [],
            'suppliers': [],
            'deliveryRoutes': [],
            'businessDetails': {
                'companyName': user_data.get('companyName'),
                'gstin': user_data.get('gstin'),
                'serviceArea': user_data.get('location')
            },
            'createdAt': utcnow().isoformat()
        }
        with open(os.path.join(user_folder, 'profile', 'distributor_data.json'), 'w') as f:
            json.dump(distributor_data, f, indent=2)
            
    elif role == 'consumer':
        # Consumer-specific data files
        consumer_data = {
            'cart': [],
            'wishlist': [],
            'orderHistory': [],
            'savedAddresses': [user_data.get('deliveryAddress')] if user_data.get('deliveryAddress') else [],
            'preferences': {
                'preferredCategories': [],
                'dietaryRestrictions': []
            },
            'createdAt': utcnow().isoformat()
        }
        with open(os.path.join(user_folder, 'profile', 'consumer_data.json'), 'w') as f:
            json.dump(consumer_data, f, indent=2)
    
    # Initialize activity log
    activity_log = {
        'signupDate': utcnow().isoformat(),
        'role': role,
        'activities': []
    }
    with open(os.path.join(user_folder, 'activities', 'log.json'), 'w') as f:
        json.dump(activity_log, f, indent=2)


def save_user_activity(user_id, activity_data):
    """Save activity to user's folder as JSON file"""
    user_folder = get_user_folder(user_id)
    activities_folder = os.path.join(user_folder, 'activities')
    
    # Create daily activity file
    today = datetime.now().strftime('%Y-%m-%d')
    activity_file = os.path.join(activities_folder, f'{today}.json')
    
    # Load existing activities or create new list
    activities = []
    if os.path.exists(activity_file):
        try:
            with open(activity_file, 'r') as f:
                activities = json.load(f)
                if not isinstance(activities, list):
                    activities = []
        except (json.JSONDecodeError, ValueError):
            # If file is corrupted, back it up and start fresh
            backup_file = os.path.join(activities_folder, f'{today}_backup.json')
            try:
                shutil.copy2(activity_file, backup_file)
            except Exception:
                pass
            activities = []
    
    activities.append(activity_data)
    
    with open(activity_file, 'w') as f:
        json.dump(activities, f, indent=2, default=str)
    
    return activity_file

def get_user_activities(user_id, days=30):
    """Get user activities from the last N days"""
    user_folder = get_user_folder(user_id)
    activities_folder = os.path.join(user_folder, 'activities')
    
    all_activities = []
    
    for i in range(days):
        date = (datetime.now() - timedelta(days=i)).strftime('%Y-%m-%d')
        activity_file = os.path.join(activities_folder, f'{date}.json')
        
        if os.path.exists(activity_file):
            with open(activity_file, 'r') as f:
                activities = json.load(f)
                all_activities.extend(activities)
    
    return all_activities

def save_user_analytics(user_id, analytics_data):
    """Save AI-generated analytics to user folder"""
    user_folder = get_user_folder(user_id)
    analytics_folder = os.path.join(user_folder, 'analytics')
    
    timestamp = datetime.now().strftime('%Y-%m-%d_%H-%M-%S')
    analytics_file = os.path.join(analytics_folder, f'analysis_{timestamp}.json')
    
    with open(analytics_file, 'w') as f:
        json.dump(analytics_data, f, indent=2, default=str)
    
    return analytics_file

# ==================== AI ACTIVITY ANALYSIS ====================

def analyze_user_activity(user_id, role):
    """AI-powered analysis of user activity patterns"""
    activities = get_user_activities(user_id, days=30)
    
    if not activities:
        return {
            'summary': 'No activity data available yet. Start using the platform to see AI insights!',
            'recommendations': ['Explore the dashboard features', 'Set up your profile'],
            'patterns': {},
            'engagement_score': 0
        }
    
    # Basic analytics
    action_counts = Counter([a.get('action', 'unknown') for a in activities])
    page_visits = Counter([a.get('page', 'unknown') for a in activities])
    
    # Time-based analysis
    hours = [datetime.fromisoformat(a['timestamp']).hour if 'timestamp' in a else 12 for a in activities]
    peak_hours = Counter(hours).most_common(3)
    
    # Calculate engagement score (0-100)
    activity_count = len(activities)
    unique_actions = len(action_counts)
    engagement_score = min(100, (activity_count * 2) + (unique_actions * 10))
    
    # Role-specific analysis and recommendations
    recommendations = []
    insights = []
    
    if role == 'farmer':
        recommendations = generate_farmer_recommendations(activities, action_counts)
        insights = generate_farmer_insights(activities)
    elif role == 'distributor':
        recommendations = generate_distributor_recommendations(activities, action_counts)
        insights = generate_distributor_insights(activities)
    elif role == 'consumer':
        recommendations = generate_consumer_recommendations(activities, action_counts)
        insights = generate_consumer_insights(activities)
    
    # Generate summary
    summary = generate_activity_summary(activities, role, engagement_score)
    
    analysis = {
        'summary': summary,
        'recommendations': recommendations,
        'insights': insights,
        'patterns': {
            'most_common_actions': dict(action_counts.most_common(5)),
            'most_visited_pages': dict(page_visits.most_common(5)),
            'peak_activity_hours': [{'hour': h, 'count': c} for h, c in peak_hours],
            'total_activities': activity_count,
            'unique_action_types': unique_actions
        },
        'engagement_score': engagement_score,
        'activity_trend': calculate_activity_trend(activities),
        'generated_at': datetime.now().isoformat()
    }
    
    # Save analysis to user folder
    save_user_analytics(user_id, analysis)
    
    return analysis

def generate_farmer_recommendations(activities, action_counts):
    """Generate AI recommendations for farmers"""
    recommendations = []
    
    if action_counts.get('view_weather', 0) < 3:
        recommendations.append({
            'type': 'tip',
            'title': 'Check Weather Regularly',
            'description': 'Regular weather monitoring can help optimize irrigation and protect crops.',
            'priority': 'high'
        })
    
    if action_counts.get('view_prices', 0) < 5:
        recommendations.append({
            'type': 'opportunity',
            'title': 'Monitor Market Prices',
            'description': 'Track price trends to time your sales for maximum profit.',
            'priority': 'medium'
        })
    
    if action_counts.get('add_crop', 0) == 0:
        recommendations.append({
            'type': 'action',
            'title': 'Add Your Crops',
            'description': 'Register your crops to get personalized recommendations and connect with buyers.',
            'priority': 'high'
        })
    
    if action_counts.get('view_analytics', 0) < 2:
        recommendations.append({
            'type': 'tip',
            'title': 'Review Your Analytics',
            'description': 'AI-powered insights can help optimize your farming operations.',
            'priority': 'medium'
        })
    
    return recommendations[:4]

def generate_distributor_recommendations(activities, action_counts):
    """Generate AI recommendations for distributors"""
    recommendations = []
    
    if action_counts.get('manage_inventory', 0) < 3:
        recommendations.append({
            'type': 'action',
            'title': 'Update Inventory Regularly',
            'description': 'Keep your inventory updated for accurate order fulfillment.',
            'priority': 'high'
        })
    
    if action_counts.get('view_orders', 0) < 5:
        recommendations.append({
            'type': 'opportunity',
            'title': 'Monitor Orders',
            'description': 'Regular order monitoring improves delivery times and customer satisfaction.',
            'priority': 'medium'
        })
    
    if action_counts.get('connect_farmer', 0) == 0:
        recommendations.append({
            'type': 'tip',
            'title': 'Connect with Farmers',
            'description': 'Build relationships with local farmers for better supply chain management.',
            'priority': 'high'
        })
    
    return recommendations[:4]

def generate_consumer_recommendations(activities, action_counts):
    """Generate AI recommendations for consumers"""
    recommendations = []
    
    if action_counts.get('view_product', 0) > 10 and action_counts.get('place_order', 0) < 2:
        recommendations.append({
            'type': 'opportunity',
            'title': 'Ready to Order?',
            'description': "You've been browsing! Our fresh produce is ready for delivery.",
            'priority': 'medium'
        })
    
    if action_counts.get('compare_prices', 0) < 2:
        recommendations.append({
            'type': 'tip',
            'title': 'Compare Prices',
            'description': 'Use our price comparison tool to find the best deals.',
            'priority': 'low'
        })
    
    if action_counts.get('save_favorite', 0) == 0:
        recommendations.append({
            'type': 'action',
            'title': 'Save Your Favorites',
            'description': 'Mark products as favorites for quick access and price alerts.',
            'priority': 'medium'
        })
    
    return recommendations[:4]

def generate_farmer_insights(activities):
    """Generate insights for farmers based on ACTUAL activity data"""
    insights = []
    
    # Calculate actual activity stats
    action_counts = Counter([a.get('action', 'unknown') for a in activities])
    total = len(activities)
    
    # Only show real data-based insights
    if total > 0:
        # Most common activity
        most_common = action_counts.most_common(1)
        if most_common:
            action, count = most_common[0]
            insights.append({'icon': 'activity', 'text': f'Your most frequent action: {action.replace("_", " ").title()} ({count} times)'})
        
        # Activity frequency
        if total >= 10:
            insights.append({'icon': 'trending-up', 'text': f'You have logged {total} activities in the last 30 days'})
        elif total >= 5:
            insights.append({'icon': 'info', 'text': f'You have {total} recorded activities. Keep using the app for better insights.'})
    
    if not insights:
        insights.append({'icon': 'info', 'text': 'Start using the app to see your personalized insights here'})
    
    return insights

def generate_distributor_insights(activities):
    """Generate insights for distributors based on ACTUAL activity data"""
    insights = []
    
    action_counts = Counter([a.get('action', 'unknown') for a in activities])
    total = len(activities)
    
    if total > 0:
        if action_counts.get('manage_inventory', 0) > 0:
            insights.append({'icon': 'package', 'text': f'Inventory updates: {action_counts.get("manage_inventory", 0)} times'})
        if action_counts.get('view_orders', 0) > 0:
            insights.append({'icon': 'shopping-cart', 'text': f'Order reviews: {action_counts.get("view_orders", 0)} times'})
        
        insights.append({'icon': 'activity', 'text': f'Total activities: {total} in the last 30 days'})
    
    if not insights:
        insights.append({'icon': 'info', 'text': 'Start managing inventory to see your business insights'})
    
    return insights

def generate_consumer_insights(activities):
    """Generate insights for consumers based on ACTUAL activity data"""
    insights = []
    
    action_counts = Counter([a.get('action', 'unknown') for a in activities])
    total = len(activities)
    
    if total > 0:
        if action_counts.get('view_product', 0) > 0:
            insights.append({'icon': 'eye', 'text': f'Products viewed: {action_counts.get("view_product", 0)}'})
        if action_counts.get('place_order', 0) > 0:
            insights.append({'icon': 'shopping-cart', 'text': f'Orders placed: {action_counts.get("place_order", 0)}'})
        
        insights.append({'icon': 'activity', 'text': f'Your activity score: {min(100, total * 3)}/100'})
    
    if not insights:
        insights.append({'icon': 'info', 'text': 'Browse products to see personalized insights'})
    
    return insights

def generate_activity_summary(activities, role, engagement_score):
    """Generate a natural language summary of user activity"""
    count = len(activities)
    
    if count < 5:
        return f"You're just getting started! As a {role}, explore the dashboard to unlock AI-powered insights."
    elif count < 20:
        return f"Good progress! With {count} activities, you're actively engaging with the platform. Keep going to unlock more personalized recommendations."
    elif count < 50:
        return f"Great engagement! Your {count} activities show you're making the most of FARMPULSE. Your engagement score is {engagement_score}/100."
    else:
        return f"Power user! With {count} activities and an engagement score of {engagement_score}/100, you're a FARMPULSE champion. Check out your detailed analytics below."

def calculate_activity_trend(activities):
    """Calculate if activity is trending up, down, or stable"""
    if len(activities) < 7:
        return 'insufficient_data'
    
    # Simple trend calculation based on activity distribution
    from datetime import timezone
    now = datetime.now(timezone.utc)
    def _parse_ts(ts_str):
        dt = datetime.fromisoformat(ts_str)
        if dt.tzinfo is None:
            dt = dt.replace(tzinfo=timezone.utc)
        return dt
    recent = len([a for a in activities if 'timestamp' in a and 
                  _parse_ts(a['timestamp']) > now - timedelta(days=7)])
    older = len(activities) - recent
    
    if recent > older * 1.2:
        return 'increasing'
    elif recent < older * 0.8:
        return 'decreasing'
    return 'stable'

# ==================== AUTH HELPERS ====================

@login_manager.user_loader
def load_user(user_id):
    return User.query.get(user_id)

def role_required(*roles):
    """Decorator to require one or more roles for endpoint access"""
    def decorator(f):
        @wraps(f)
        def decorated_function(*args, **kwargs):
            # Get user from either session or JWT
            user = getattr(request, 'current_user', None) or current_user
            
            if not user or not user.is_authenticated:
                return jsonify({'message': 'Not authenticated'}), 401
            if user.role not in roles:
                if len(roles) == 1:
                    return jsonify({'message': f'Access denied. {roles[0].capitalize()}s only.'}), 403
                else:
                    role_names = ', '.join([r.capitalize() + 's' for r in roles])
                    return jsonify({'message': f'Access denied. Only {role_names} can access this.'}), 403
            return f(*args, **kwargs)
        return decorated_function
    return decorator

# Cache decorator for public endpoints
def cache_response(max_age_seconds=300):
    """Add caching headers to response"""
    def decorator(f):
        @wraps(f)
        def decorated_function(*args, **kwargs):
            response = make_response(f(*args, **kwargs))
            response.headers['Cache-Control'] = f'public, max-age={max_age_seconds}, must-revalidate'
            response.headers['Pragma'] = 'cache'
            return response
        return decorated_function
    return decorator

# Cache decorator for private (authenticated) endpoints  
def cache_private_response(max_age_seconds=300):
    """Add caching headers to private response"""
    def decorator(f):
        @wraps(f)
        def decorated_function(*args, **kwargs):
            response = make_response(f(*args, **kwargs))
            response.headers['Cache-Control'] = f'private, max-age={max_age_seconds}, must-revalidate'
            return response
        return decorated_function
    return decorator

# ==================== JWT TOKEN HELPERS ====================

def generate_jwt_token(user):
    """Generate JWT token for user authentication"""
    payload = {
        'user_id': user.id,
        'email': user.email,
        'role': user.role,
        'exp': datetime.now(timezone.utc) + timedelta(hours=JWT_EXPIRATION_HOURS),
        'iat': datetime.now(timezone.utc)
    }
    return jwt.encode(payload, JWT_SECRET_KEY, algorithm=JWT_ALGORITHM)

def verify_jwt_token(token):
    """Verify and decode JWT token"""
    try:
        payload = jwt.decode(token, JWT_SECRET_KEY, algorithms=[JWT_ALGORITHM])
        return payload
    except jwt.ExpiredSignatureError:
        return None
    except jwt.InvalidTokenError:
        return None

def jwt_required(f):
    """Decorator to require JWT token authentication"""
    @wraps(f)
    def decorated_function(*args, **kwargs):
        auth_header = request.headers.get('Authorization')
        token = None

        if auth_header and auth_header.startswith('Bearer '):
            token = auth_header.split(' ')[1]
        elif request.headers.get('X-Auth-Token'):
            token = request.headers.get('X-Auth-Token')

        if not token:
            return jsonify({'message': 'Token required', 'code': 'NO_TOKEN'}), 401

        payload = verify_jwt_token(token)
        if not payload:
            return jsonify({'message': 'Invalid or expired token', 'code': 'INVALID_TOKEN'}), 401

        # Load user from database
        user = User.query.get(payload['user_id'])
        if not user:
            return jsonify({'message': 'User not found', 'code': 'USER_NOT_FOUND'}), 401

        # Make user available in request context
        request.current_user = user
        return f(*args, **kwargs)

    return decorated_function

def dual_auth_required(f):
    """Decorator that accepts both session cookies and JWT tokens"""
    @wraps(f)
    def decorated_function(*args, **kwargs):
        # First try session-based auth (Flask-Login)
        if current_user.is_authenticated:
            return f(*args, **kwargs)

        # Fallback to JWT token auth
        auth_header = request.headers.get('Authorization')
        token = None

        if auth_header and auth_header.startswith('Bearer '):
            token = auth_header.split(' ')[1]
        elif request.headers.get('X-Auth-Token'):
            token = request.headers.get('X-Auth-Token')

        if token:
            payload = verify_jwt_token(token)
            if payload:
                user = User.query.get(payload['user_id'])
                if user:
                    # Temporarily set current_user for this request
                    # Note: This won't work with Flask-Login's current_user proxy
                    # but we can access the user via request.current_user
                    request.current_user = user
                    return f(*args, **kwargs)

        return jsonify({'message': 'Authentication required', 'code': 'AUTH_REQUIRED'}), 401

    return decorated_function

def get_current_user_from_request():
    """Get current user from either session or JWT token"""
    # First try session-based auth
    if current_user.is_authenticated:
        return current_user

    # Fallback to JWT token auth
    auth_header = request.headers.get('Authorization')
    token = None

    if auth_header and auth_header.startswith('Bearer '):
        token = auth_header.split(' ')[1]
    elif request.headers.get('X-Auth-Token'):
        token = request.headers.get('X-Auth-Token')

    if token:
        payload = verify_jwt_token(token)
        if payload:
            user = User.query.get(payload['user_id'])
            if user:
                return user

    return None

# Initialize admin API with model references (must be after models + get_current_user_from_request)
init_admin_api(
    db=db,
    User=User,
    ConsumerOrder=ConsumerOrder,
    DeliveryTask=DeliveryTask,
    AdminActionLog=AdminActionLog,
    SystemErrorLog=SystemErrorLog,
    SupportTicket=SupportTicket,
    TicketReply=TicketReply,
    DistributorInventory=DistributorInventory,
    get_current_user_from_request=get_current_user_from_request,
)

# Initialize support API with model references (user-facing support tickets)
init_support_api(
    db=db,
    SupportTicket=SupportTicket,
    TicketReply=TicketReply,
    User=User,
    get_current_user_from_request=get_current_user_from_request,
)

# ==================== AUTH ROUTES ====================

@app.route('/api/auth/register', methods=['POST'])
def register():
    try:
        data = request.get_json()
        
        # Check if email already exists
        existing_user = User.query.filter_by(email=data.get('email')).first()
        if existing_user:
            return jsonify({
                'message': 'This email is already registered. Please go to Login page to sign in.',
                'code': 'EMAIL_EXISTS',
                'existingRole': existing_user.role
            }), 400
        
        # Validate required fields
        if not data.get('email') or not data.get('password') or not data.get('name') or not data.get('role'):
            return jsonify({'message': 'Please fill all required fields (Name, Email, Password)', 'code': 'MISSING_FIELDS'}), 400
        
        if len(data.get('password', '')) < 6:
            return jsonify({'message': 'Password must be at least 6 characters long', 'code': 'WEAK_PASSWORD'}), 400
        
        user = User(
            email=data['email'].lower().strip(),
            password=generate_password_hash(data['password']),
            name=data['name'].strip(),
            role=data['role'],
            phone=data.get('phone', '').strip() if data.get('phone') else None,
            location=data.get('location', '').strip() if data.get('location') else None,
            location_lat=data.get('locationLat'),
            location_lng=data.get('locationLng'),
            bio=data.get('bio'),
            company_name=data.get('companyName'),
            gstin=data.get('gstin'),
            farm_size=data.get('farmSize'),
            farm_type=data.get('farmType'),
            delivery_address=data.get('deliveryAddress'),
            delivery_lat=data.get('deliveryLat'),
            delivery_lng=data.get('deliveryLng'),
            created_at=utcnow(),
            last_login=utcnow()
        )
        
        db.session.add(user)
        db.session.commit()
        
        # Create user data folder with role-specific structure
        user_folder = get_user_folder(user.id)
        
        # Initialize role-specific data files
        try:
            init_user_role_data(user.id, user.role, {
                'name': user.name,
                'email': user.email,
                'phone': user.phone,
                'location': user.location,
                'role': user.role,
                'companyName': user.company_name,
                'gstin': user.gstin,
                'farmSize': user.farm_size,
                'farmType': user.farm_type,
                'deliveryAddress': user.delivery_address,
                'createdAt': utcnow().isoformat()
            })
        except Exception as init_error:
            # Log initialization error but don't fail registration
            print(f"Warning: Failed to initialize user role data: {init_error}")
        
        login_user(user)
        
        return jsonify(user.to_dict()), 201
    except Exception as e:
        print(f"Registration error: {e}")
        import traceback
        traceback.print_exc()
        db.session.rollback()
        return jsonify({'message': 'An error occurred during registration. Please try again.', 'code': 'REGISTRATION_ERROR'}), 500


# Login route: sets session cookie on success
@app.route('/api/auth/login', methods=['POST'])
def login():
    try:
        data = request.get_json()
        if not data:
            return jsonify({'message': 'Invalid request. Please send JSON data.', 'code': 'INVALID_REQUEST'}), 400
        
        email = data.get('email', '').lower().strip()
        password = data.get('password', '')
        if not email or not password:
            return jsonify({'message': 'Please enter both email and password', 'code': 'MISSING_FIELDS'}), 400
        
        try:
            user = User.query.filter_by(email=email).first()
        except Exception as db_error:
            print(f"[LOGIN] Database query error: {db_error}")
            return jsonify({'message': f'Database error: {str(db_error)}', 'code': 'DB_ERROR'}), 500
        
        if not user:
            return jsonify({'message': 'No account found with this email. Please sign up first to create an account.', 'code': 'USER_NOT_FOUND'}), 404
        
        try:
            if not check_password_hash(user.password, password):
                return jsonify({'message': 'Incorrect password. Please try again.', 'code': 'WRONG_PASSWORD'}), 401
        except Exception as hash_error:
            print(f"[LOGIN] Password hash error: {hash_error}")
            return jsonify({'message': f'Authentication error: {str(hash_error)}', 'code': 'AUTH_ERROR'}), 500
        
        try:
            user.last_login = utcnow()
            db.session.commit()
        except Exception as commit_error:
            print(f"[LOGIN] Database commit error: {commit_error}")
            db.session.rollback()
            return jsonify({'message': f'Failed to update login time: {str(commit_error)}', 'code': 'COMMIT_ERROR'}), 500
        
        activity_data = {
            'action': 'login',
            'timestamp': utcnow().isoformat(),
            'role': user.role
        }
        try:
            save_user_activity(user.id, activity_data)
        except Exception as activity_error:
            print(f"[LOGIN] Warning: Failed to save user activity: {activity_error}")
            # Don't fail login if activity save fails
            
        try:
            login_user(user)
        except Exception as session_error:
            print(f"[LOGIN] Session error: {session_error}")
            return jsonify({'message': f'Failed to create session: {str(session_error)}', 'code': 'SESSION_ERROR'}), 500
        
        try:
            token = generate_jwt_token(user)
            response_data = user.to_dict()
            response_data['token'] = token
            return jsonify(response_data)
        except Exception as token_error:
            print(f"[LOGIN] Token generation error: {token_error}")
            return jsonify({'message': f'Failed to generate token: {str(token_error)}', 'code': 'TOKEN_ERROR'}), 500
            
    except Exception as e:
        print(f"[LOGIN] Unexpected error: {e}")
        import traceback
        traceback.print_exc()
        return jsonify({'message': f'Server error: {str(e)}', 'code': 'SERVER_ERROR'}), 500

@app.route('/api/auth/logout', methods=['POST'])
@login_required
def logout():
    logout_user()
    return jsonify({'message': 'Logged out successfully'})



# Auth check route: returns user if authenticated, else null
@app.route('/api/auth/me', methods=['GET'])
def get_current_user():
    try:
        user = get_current_user_from_request()
        if not user:
            return jsonify({'message': 'Not authenticated'}), 401
        return jsonify(user.to_dict())
    except Exception as e:
        print(f"[AUTH/ME] Error: {e}")
        import traceback
        traceback.print_exc()
        return jsonify({'message': 'Authentication check failed'}), 500

# ==================== OTP EMAIL VERIFICATION ROUTES ====================

@app.route('/api/auth/send-otp', methods=['POST'])
def send_otp():
    """Send OTP to email for registration verification"""
    data = request.get_json()
    email = data.get('email', '').lower().strip()
    
    if not email:
        return jsonify({'message': 'Email is required', 'code': 'MISSING_EMAIL'}), 400
    
    # Check if email already registered
    existing_user = User.query.filter_by(email=email).first()
    if existing_user:
        return jsonify({
            'message': 'Email already registered. Please login instead.',
            'code': 'EMAIL_EXISTS'
        }), 400
    
    # Check rate limiting (OTP already sent recently)
    if has_active_otp(email):
        return jsonify({
            'message': 'OTP already sent. Please wait before requesting a new one.',
            'code': 'OTP_ALREADY_SENT'
        }), 429
    
    # Generate and send OTP
    otp = generate_otp()
    email_sent = send_otp_email(email, otp)
    
    if not email_sent:
        return jsonify({
            'message': 'Failed to send verification email. Please try again.',
            'code': 'EMAIL_SEND_FAILED'
        }), 500
    
    # Store OTP with user data
    store_otp(email, otp, data)
    
    return jsonify({
        'message': 'OTP sent successfully to your email',
        'email': email
    })

@app.route('/api/auth/verify-otp', methods=['POST'])
def verify_otp_route():
    """Verify OTP and complete registration"""
    data = request.get_json()
    email = data.get('email', '').lower().strip()
    otp = data.get('otp', '')
    password = data.get('password', '')
    
    if not email or not otp or not password:
        return jsonify({'message': 'Email, OTP, and password are required', 'code': 'MISSING_FIELDS'}), 400
    
    # Verify OTP
    verification = verify_otp(email, otp)
    
    if not verification['valid']:
        return jsonify({
            'message': verification['message'],
            'code': 'INVALID_OTP'
        }), 400
    
    # Get stored user data
    user_data = verification.get('user_data')
    if not user_data:
        return jsonify({
            'message': 'Registration data not found. Please start registration again.',
            'code': 'NO_USER_DATA'
        }), 400
    
    # Create user
    user = User(
        email=email,
        password=generate_password_hash(password),
        name=user_data.get('name', '').strip(),
        role=user_data.get('role', 'consumer'),
        phone=user_data.get('phone', '').strip() if user_data.get('phone') else None,
        location=user_data.get('location', '').strip() if user_data.get('location') else None,
        location_lat=user_data.get('locationLat'),
        location_lng=user_data.get('locationLng'),
        bio=user_data.get('bio'),
        company_name=user_data.get('companyName'),
        gstin=user_data.get('gstin'),
        farm_size=user_data.get('farmSize'),
        farm_type=user_data.get('farmType'),
        delivery_address=user_data.get('deliveryAddress'),
        delivery_lat=user_data.get('deliveryLat'),
        delivery_lng=user_data.get('deliveryLng'),
        is_verified=True,
        created_at=utcnow(),
        last_login=utcnow()
    )
    
    db.session.add(user)
    db.session.commit()
    
    # Create user data folder
    user_folder = get_user_folder(user.id)
    init_user_role_data(user.id, user.role, {
        'name': user.name,
        'email': user.email,
        'phone': user.phone,
        'location': user.location,
        'role': user.role,
        'companyName': user.company_name,
        'gstin': user.gstin,
        'farmSize': user.farm_size,
        'farmType': user.farm_type,
        'deliveryAddress': user.delivery_address,
        'createdAt': utcnow().isoformat()
    })
    
    # Auto-login
    login_user(user)
    
    return jsonify({
        **user.to_dict(),
        'verified': True
    }), 201

@app.route('/api/auth/resend-otp', methods=['POST'])
def resend_otp():
    """Resend OTP to email"""
    data = request.get_json()
    email = data.get('email', '').lower().strip()
    
    if not email:
        return jsonify({'message': 'Email is required', 'code': 'MISSING_EMAIL'}), 400
    
    # Generate and send new OTP
    otp = generate_otp()
    email_sent = send_otp_email(email, otp)
    
    if not email_sent:
        return jsonify({
            'message': 'Failed to send verification email. Please try again.',
            'code': 'EMAIL_SEND_FAILED'
        }), 500
    
    # Store new OTP (overwrites old one)
    store_otp(email, otp)
    
    return jsonify({
        'message': 'New OTP sent successfully to your email',
        'email': email
    })

# ==================== USER PROFILE ROUTES ====================

@app.route('/api/user/profile', methods=['GET'])
@login_required
def get_user_profile():
    """Get full user profile with additional data from user folder"""
    user_folder = get_user_folder(current_user.id)
    preferences_file = os.path.join(user_folder, 'preferences', 'profile.json')
    
    # Load additional profile data if exists
    additional_data = {}
    if os.path.exists(preferences_file):
        with open(preferences_file, 'r') as f:
            additional_data = json.load(f)
    
    profile = current_user.to_dict()
    profile['profileData'] = additional_data
    
    # Get activity stats
    activity_count = ActivityLog.query.filter_by(user_id=current_user.id).count()
    profile['stats'] = {
        'totalActivities': activity_count,
        'memberSince': current_user.created_at.strftime('%B %Y') if current_user.created_at else 'N/A'
    }
    
    return jsonify(profile)

@app.route('/api/user/profile', methods=['PUT', 'PATCH'])
@login_required
def update_user_profile():
    """Update user profile"""
    data = request.get_json()
    
    # Debug: log pickup-related fields received
    pickup_keys = {k: v for k, v in data.items() if 'pickup' in k.lower() or 'Pickup' in k}
    app.logger.info(f"[PROFILE UPDATE] User: {current_user.email} | Role: {current_user.role} | Pickup data received: {pickup_keys}")
    
    # Update basic user fields in database
    if 'name' in data:
        current_user.name = data['name']
    if 'phone' in data:
        current_user.phone = data['phone']
    if 'location' in data:
        current_user.location = data['location']
    if 'locationLat' in data:
        current_user.location_lat = data['locationLat']
    if 'locationLng' in data:
        current_user.location_lng = data['locationLng']
    if 'bio' in data:
        current_user.bio = data['bio']
    if 'avatarUrl' in data:
        current_user.avatar_url = data['avatarUrl']
    
    # Role-specific fields
    if current_user.role == 'farmer':
        if 'farmSize' in data:
            current_user.farm_size = data['farmSize']
        if 'farmType' in data:
            current_user.farm_type = data['farmType']
        if 'upiId' in data:
            upi_val = data['upiId'].strip() if data['upiId'] else ''
            if upi_val and '@' not in upi_val:
                return jsonify({'message': 'Invalid UPI ID format. It should be like yourname@upi or number@ybl'}), 400
            current_user.upi_id = upi_val or None
        if 'pickupAddress' in data:
            current_user.pickup_address = data['pickupAddress']
        if 'pickupLat' in data:
            current_user.pickup_lat = data['pickupLat']
        if 'pickupLng' in data:
            current_user.pickup_lng = data['pickupLng']
    elif current_user.role == 'distributor':
        if 'companyName' in data:
            current_user.company_name = data['companyName']
        if 'gstin' in data:
            current_user.gstin = data['gstin']
        if 'upiId' in data:
            upi_val = data['upiId'].strip() if data['upiId'] else ''
            if upi_val and '@' not in upi_val:
                return jsonify({'message': 'Invalid UPI ID format. It should be like yourname@upi or number@ybl'}), 400
            current_user.upi_id = upi_val or None
        if 'pickupAddress' in data:
            current_user.pickup_address = data['pickupAddress']
        if 'pickupLat' in data:
            current_user.pickup_lat = data['pickupLat']
        if 'pickupLng' in data:
            current_user.pickup_lng = data['pickupLng']
    elif current_user.role == 'consumer':
        if 'deliveryAddress' in data:
            current_user.delivery_address = data['deliveryAddress']
        if 'deliveryLat' in data:
            current_user.delivery_lat = data['deliveryLat']
        if 'deliveryLng' in data:
            current_user.delivery_lng = data['deliveryLng']
    
    # Update preferences if provided
    if 'preferences' in data:
        current_user.preferences = json.dumps(data['preferences'])
    
    current_user.updated_at = utcnow()
    db.session.commit()
    
    app.logger.info(f"[PROFILE UPDATE] After commit — pickup_address: {current_user.pickup_address!r} | pickup_lat: {current_user.pickup_lat!r} | pickup_lng: {current_user.pickup_lng!r}")
    
    # Save additional profile data to user folder
    user_folder = get_user_folder(current_user.id)
    preferences_folder = os.path.join(user_folder, 'preferences')
    profile_file = os.path.join(preferences_folder, 'profile.json')
    
    # Load existing or create new
    if os.path.exists(profile_file):
        with open(profile_file, 'r') as f:
            profile_data = json.load(f)
    else:
        profile_data = {}
    
    # Update with new data (excluding sensitive fields)
    exclude_fields = ['password', 'email', 'id']
    for key, value in data.items():
        if key not in exclude_fields:
            profile_data[key] = value
    
    profile_data['updatedAt'] = datetime.now().isoformat()
    
    with open(profile_file, 'w') as f:
        json.dump(profile_data, f, indent=2, default=str)
    
    # Log activity
    activity_data = {
        'action': 'update_profile',
        'details': {'fields_updated': list(data.keys())},
        'timestamp': datetime.now().isoformat()
    }
    save_user_activity(current_user.id, activity_data)
    
    return jsonify({
        'message': 'Profile updated successfully',
        'user': current_user.to_dict()
    })

@app.route('/api/user/profile/avatar', methods=['POST'])
@login_required
def upload_avatar():
    """Upload user avatar (base64 or URL)"""
    data = request.get_json()
    
    if 'avatarUrl' in data:
        current_user.avatar_url = data['avatarUrl']
        db.session.commit()
        return jsonify({'message': 'Avatar updated', 'avatarUrl': current_user.avatar_url})
    
    return jsonify({'message': 'No avatar provided'}), 400

@app.route('/api/user/password', methods=['PUT'])
@login_required
def change_password():
    """Change user password"""
    data = request.get_json()
    
    if not check_password_hash(current_user.password, data.get('currentPassword', '')):
        return jsonify({'message': 'Current password is incorrect'}), 400
    
    if len(data.get('newPassword', '')) < 6:
        return jsonify({'message': 'New password must be at least 6 characters'}), 400
    
    current_user.password = generate_password_hash(data['newPassword'])
    db.session.commit()
    
    # Log activity
    activity_data = {
        'action': 'change_password',
        'timestamp': datetime.now().isoformat()
    }
    save_user_activity(current_user.id, activity_data)
    
    return jsonify({'message': 'Password changed successfully'})

@app.route('/api/user/preferences', methods=['GET'])
@login_required
def get_user_preferences():
    """Get user preferences"""
    prefs = json.loads(current_user.preferences) if current_user.preferences else {}
    return jsonify(prefs)

@app.route('/api/user/preferences', methods=['PUT'])
@login_required
def update_user_preferences():
    """Update user preferences"""
    data = request.get_json()
    
    # Merge with existing preferences
    existing = json.loads(current_user.preferences) if current_user.preferences else {}
    existing.update(data)
    
    current_user.preferences = json.dumps(existing)
    db.session.commit()
    
    return jsonify({'message': 'Preferences updated', 'preferences': existing})

@app.route('/api/user/delete', methods=['DELETE'])
@login_required
def delete_account():
    """Delete user account and all associated data"""
    data = request.get_json()
    
    # Verify password before deletion
    if not check_password_hash(current_user.password, data.get('password', '')):
        return jsonify({'message': 'Password verification failed'}), 400
    
    user_id = current_user.id
    user_folder = get_user_folder(user_id)
    
    # Delete user data folder
    if os.path.exists(user_folder):
        shutil.rmtree(user_folder)
    
    # Delete activity logs
    ActivityLog.query.filter_by(user_id=user_id).delete()
    
    # Delete user
    db.session.delete(current_user)
    db.session.commit()
    
    logout_user()
    
    return jsonify({'message': 'Account deleted successfully'})

# ==================== ACTIVITY TRACKING ROUTES ====================

@app.route('/api/activity/log', methods=['POST'])
def log_activity():
    """Log user activity - works for both authenticated and unauthenticated users"""
    try:
        data = request.get_json()
        
        # Only log if user is authenticated
        if current_user.is_authenticated:
            try:
                # Create activity log in database
                activity = ActivityLog(
                    user_id=current_user.id,
                    action=data.get('action', 'unknown'),
                    details=json.dumps(data.get('details', {})),
                    page=data.get('page'),
                    ip_address=request.remote_addr,
                    user_agent=request.user_agent.string[:500] if request.user_agent else None
                )
                db.session.add(activity)
                db.session.commit()
                
                # Also save to user's folder
                activity_data = {
                    'action': data.get('action'),
                    'details': data.get('details', {}),
                    'page': data.get('page'),
                    'timestamp': datetime.now().isoformat(),
                    'ip_address': request.remote_addr
                }
                save_user_activity(current_user.id, activity_data)
                
                return jsonify({'message': 'Activity logged', 'id': activity.id}), 201
            except Exception as db_error:
                db.session.rollback()
                print(f"Database error logging activity: {db_error}")
                return jsonify({'message': 'Failed to log activity', 'error': str(db_error)}), 500
        else:
            # Return success for unauthenticated users (don't log, but don't error)
            return jsonify({'message': 'Activity logging skipped - not authenticated'}), 200
    except Exception as e:
        print(f"Error in log_activity: {e}")
        return jsonify({'message': 'Failed to process activity log', 'error': str(e)}), 500

@app.route('/api/activity/history', methods=['GET'])
@login_required
def get_activity_history():
    """Get user's activity history"""
    days = request.args.get('days', 30, type=int)
    limit = request.args.get('limit', 100, type=int)
    
    activities = ActivityLog.query.filter_by(user_id=current_user.id)\
        .order_by(ActivityLog.created_at.desc())\
        .limit(limit).all()
    
    return jsonify([{
        'id': a.id,
        'action': a.action,
        'details': json.loads(a.details) if a.details else {},
        'page': a.page,
        'createdAt': a.created_at.isoformat()
    } for a in activities])

@app.route('/api/activity/analysis', methods=['GET'])
@login_required
def get_activity_analysis():
    """Get AI-powered analysis of user activity"""
    analysis = analyze_user_activity(current_user.id, current_user.role)
    return jsonify(analysis)

@app.route('/api/activity/summary', methods=['GET'])
@login_required
def get_activity_summary():
    """Get quick activity summary stats"""
    today = datetime.now().date()
    week_ago = today - timedelta(days=7)
    month_ago = today - timedelta(days=30)
    
    today_count = ActivityLog.query.filter(
        ActivityLog.user_id == current_user.id,
        db.func.date(ActivityLog.created_at) == today
    ).count()
    
    week_count = ActivityLog.query.filter(
        ActivityLog.user_id == current_user.id,
        ActivityLog.created_at >= week_ago
    ).count()
    
    month_count = ActivityLog.query.filter(
        ActivityLog.user_id == current_user.id,
        ActivityLog.created_at >= month_ago
    ).count()
    
    return jsonify({
        'today': today_count,
        'thisWeek': week_count,
        'thisMonth': month_count,
        'userFolder': get_user_folder(current_user.id)
    })

@app.route('/api/user/data-export', methods=['GET'])
@login_required
def export_user_data():
    """Export all user data"""
    user_folder = get_user_folder(current_user.id)
    activities = get_user_activities(current_user.id, days=365)
    
    # Get user profile
    user_data = {
        'profile': {
            'id': current_user.id,
            'email': current_user.email,
            'name': current_user.name,
            'role': current_user.role,
            'phone': current_user.phone,
            'location': current_user.location
        },
        'activities': activities,
        'exportedAt': datetime.now().isoformat()
    }
    
    # Save export to user folder
    export_folder = os.path.join(user_folder, 'exports')
    timestamp = datetime.now().strftime('%Y-%m-%d_%H-%M-%S')
    export_file = os.path.join(export_folder, f'data_export_{timestamp}.json')
    
    with open(export_file, 'w') as f:
        json.dump(user_data, f, indent=2, default=str)
    
    return jsonify(user_data)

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
    try:
        print(f"[GET /api/farmer/crops] Fetching crops for user: {current_user.id}")
        crops = Crop.query.filter_by(farmer_id=current_user.id).all()
        print(f"[GET /api/farmer/crops] Found {len(crops)} crops")
        return jsonify([{
            'id': c.id,
            'farmerId': c.farmer_id,
            'cropName': c.crop_name,
            'areaPlanted': float(c.area_planted) if c.area_planted else None,
            'plantingDate': c.planting_date.isoformat() if c.planting_date else None,
            'expectedHarvest': c.expected_harvest.isoformat() if c.expected_harvest else None,
            'status': c.status
        } for c in crops])
    except Exception as e:
        print(f"[GET /api/farmer/crops] ERROR: {e}")
        import traceback
        traceback.print_exc()
        return jsonify({
            'message': 'Failed to fetch crops',
            'error': str(e),
            'code': 'DATABASE_ERROR'
        }), 500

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


@app.route('/api/farmer/crops/<int:id>', methods=['DELETE'])
@login_required
@role_required('farmer')
def delete_crop(id):
    crop = Crop.query.get_or_404(id)
    if crop.farmer_id != current_user.id:
        return jsonify({'message': 'Access denied'}), 403

    try:
        db.session.delete(crop)
        db.session.commit()
        return jsonify({'message': 'Crop deleted successfully'}), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({'message': 'Failed to delete crop', 'error': str(e)}), 500


# ==================== FARMER PRODUCT LISTINGS ====================

def _state_hint_from_location(location: str | None) -> str | None:
    if not location:
        return None
    parts = [p.strip() for p in location.split(',') if p.strip()]
    return parts[-1] if parts else None

def _serialize_listing(listing: FarmerProductListing, include_farmer: bool = True):
    payload = listing.to_dict()
    if include_farmer and listing.farmer:
        payload['farmerName'] = listing.farmer.name
    return payload

@app.route('/api/market/mandi-price', methods=['GET'])
def api_get_mandi_price():
    product_name = request.args.get('productName')
    state = request.args.get('state')
    if not product_name:
        return jsonify({'message': 'productName is required'}), 400

    mandi_price, info = get_mandi_price_per_kg(product_name, state)
    if mandi_price is None:
        return jsonify({'message': 'Mandi price unavailable for this product'}), 404

    min_price = round(mandi_price * (1 - MANDI_PRICE_MARGIN), 2)
    max_price = round(mandi_price * (1 + MANDI_PRICE_MARGIN), 2)
    return jsonify({
        'productName': product_name,
        'mandiPricePerKg': mandi_price,
        'minPrice': min_price,
        'maxPrice': max_price,
        'unit': 'kg',
        'source': info.get('source') if info else 'mandi',
    })

@app.route('/api/farmer/listings', methods=['GET'])
@login_required
@role_required('farmer', 'distributor')
def get_farmer_listings():
    listings = FarmerProductListing.query.filter_by(farmer_id=current_user.id).order_by(FarmerProductListing.created_at.desc()).all()
    return jsonify([_serialize_listing(listing, include_farmer=False) for listing in listings])

@app.route('/api/farmer/listings', methods=['POST'])
@login_required
@role_required('farmer', 'distributor')
def create_farmer_listing():
    data = request.get_json() or {}
    required = ['productName', 'category', 'quantity', 'unit', 'pricePerKg']
    missing = [field for field in required if not data.get(field)]
    if missing:
        return jsonify({'message': 'Missing required fields', 'missing': missing}), 400

    try:
        quantity = float(data.get('quantity'))
    except (TypeError, ValueError):
        return jsonify({'message': 'Quantity must be numeric'}), 400
    if quantity <= 0:
        return jsonify({'message': 'Quantity must be greater than zero'}), 400

    try:
        price_per_kg = float(data.get('pricePerKg'))
    except (TypeError, ValueError):
        return jsonify({'message': 'Price per kg must be numeric'}), 400
    if price_per_kg <= 0:
        return jsonify({'message': 'Price per kg must be greater than zero'}), 400

    harvest_date = None
    if data.get('harvestDate'):
        try:
            harvest_date = datetime.fromisoformat(data['harvestDate']).date()
        except Exception:
            return jsonify({'message': 'Invalid harvestDate format; use ISO date'}), 400

    product_name = data.get('productName', '').strip()
    location_value = current_user.location or data.get('location')
    state_hint = _state_hint_from_location(location_value)

    is_valid, mandi_price, min_price, max_price, error_msg = validate_price_against_mandi(product_name, price_per_kg, state_hint)
    if not is_valid:
        return jsonify({
            'message': error_msg,
            'mandiPricePerKg': mandi_price,
            'minPrice': min_price,
            'maxPrice': max_price
        }), 400

    listing = FarmerProductListing(
        farmer_id=current_user.id,
        product_name=product_name,
        category=data.get('category', 'Other'),
        quantity=quantity,
        unit=data.get('unit'),
        price_per_kg=price_per_kg,
        mandi_price_per_kg=mandi_price,
        min_allowed_price=min_price,
        max_allowed_price=max_price,
        harvest_date=harvest_date,
        location=location_value,
        image_url=data.get('imageUrl'),
        status='available'
    )
    db.session.add(listing)
    db.session.commit()

    return jsonify({
        'listing': _serialize_listing(listing, include_farmer=False),
        'mandiPricePerKg': mandi_price,
        'minPrice': min_price,
        'maxPrice': max_price,
        'message': 'Listing created with mandi price guardrail applied.'
    }), 201

@app.route('/api/farmer/listings/<int:listing_id>', methods=['PATCH'])
@login_required
@role_required('farmer', 'distributor')
def update_farmer_listing(listing_id):
    listing = FarmerProductListing.query.get_or_404(listing_id)
    if listing.farmer_id != current_user.id:
        return jsonify({'message': 'Access denied'}), 403

    data = request.get_json() or {}
    price_changed = False

    if 'productName' in data and data['productName']:
        listing.product_name = data['productName'].strip()
        price_changed = True
    if 'category' in data:
        listing.category = data['category'] or listing.category
    if 'quantity' in data:
        try:
            qty_val = float(data['quantity'])
            if qty_val <= 0:
                return jsonify({'message': 'Quantity must be greater than zero'}), 400
            listing.quantity = qty_val
        except (TypeError, ValueError):
            return jsonify({'message': 'Quantity must be numeric'}), 400
    if 'unit' in data and data['unit']:
        listing.unit = data['unit']
    if 'pricePerKg' in data:
        try:
            price_val = float(data['pricePerKg'])
            if price_val <= 0:
                return jsonify({'message': 'Price per kg must be greater than zero'}), 400
            listing.price_per_kg = price_val
            price_changed = True
        except (TypeError, ValueError):
            return jsonify({'message': 'Price per kg must be numeric'}), 400
    if 'status' in data and data['status']:
        listing.status = data['status']
    if 'harvestDate' in data:
        if data['harvestDate']:
            try:
                listing.harvest_date = datetime.fromisoformat(data['harvestDate']).date()
            except Exception:
                return jsonify({'message': 'Invalid harvestDate format; use ISO date'}), 400
        else:
            listing.harvest_date = None
    if 'imageUrl' in data:
        listing.image_url = data['imageUrl']

    if price_changed:
        location_value = current_user.location or listing.location
        state_hint = _state_hint_from_location(location_value)
        is_valid, mandi_price, min_price, max_price, error_msg = validate_price_against_mandi(
            listing.product_name,
            float(listing.price_per_kg),
            state_hint,
        )
        if not is_valid:
            return jsonify({
                'message': error_msg,
                'mandiPricePerKg': mandi_price,
                'minPrice': min_price,
                'maxPrice': max_price
            }), 400
        listing.mandi_price_per_kg = mandi_price
        listing.min_allowed_price = min_price
        listing.max_allowed_price = max_price

    listing.updated_at = utcnow()
    db.session.commit()
    return jsonify(_serialize_listing(listing, include_farmer=False))

@app.route('/api/farmer/listings/<int:listing_id>', methods=['DELETE'])
@login_required
@role_required('farmer', 'distributor')
def delete_farmer_listing(listing_id):
    listing = FarmerProductListing.query.get_or_404(listing_id)
    if listing.farmer_id != current_user.id:
        return jsonify({'message': 'Access denied'}), 403

    MarketplaceOrder.query.filter_by(listing_id=listing_id).delete()
    db.session.delete(listing)
    db.session.commit()
    return jsonify({'message': 'Listing deleted'})

# ==================== MARKETPLACE (PUBLIC / BUYER) ROUTES ====================

@app.route('/api/marketplace/products', methods=['GET'])
def list_marketplace_products():
    category = request.args.get('category')
    min_price = request.args.get('minPrice', type=float)
    max_price = request.args.get('maxPrice', type=float)
    location_query = request.args.get('location')
    search = request.args.get('search')

    query = FarmerProductListing.query.filter(FarmerProductListing.status == 'available')
    if category:
        query = query.filter(FarmerProductListing.category.ilike(f"%{category}%"))
    if min_price is not None:
        query = query.filter(FarmerProductListing.price_per_kg >= min_price)
    if max_price is not None:
        query = query.filter(FarmerProductListing.price_per_kg <= max_price)
    if location_query:
        query = query.filter(FarmerProductListing.location.ilike(f"%{location_query}%"))
    if search:
        query = query.filter(FarmerProductListing.product_name.ilike(f"%{search}%"))

    listings = query.order_by(FarmerProductListing.created_at.desc()).all()
    return jsonify([_serialize_listing(listing, include_farmer=True) for listing in listings])

@app.route('/api/marketplace/orders', methods=['GET'])
@login_required
def get_my_marketplace_orders():
    orders = MarketplaceOrder.query.filter_by(buyer_id=current_user.id).order_by(MarketplaceOrder.created_at.desc()).all()
    result = []
    for order in orders:
        payload = order.to_dict()
        if order.listing:
            payload['listing'] = _serialize_listing(order.listing)
        result.append(payload)
    return jsonify(result)

@app.route('/api/marketplace/orders', methods=['POST'])
@login_required
def create_marketplace_order():
    if current_user.role not in ['distributor', 'consumer']:
        return jsonify({'message': 'Only distributors or consumers can place orders'}), 403

    data = request.get_json() or {}
    listing_id = data.get('listingId')
    if not listing_id:
        return jsonify({'message': 'listingId is required'}), 400

    listing = FarmerProductListing.query.get_or_404(listing_id)
    if listing.status != 'available':
        return jsonify({'message': 'Listing is not available'}), 400

    try:
        quantity = float(data.get('quantity'))
    except (TypeError, ValueError):
        return jsonify({'message': 'Quantity must be numeric'}), 400
    if quantity <= 0:
        return jsonify({'message': 'Quantity must be greater than zero'}), 400

    # Role-based quantity limits
    if current_user.role == 'consumer' and quantity > 5:
        return jsonify({'message': 'Consumers can order a maximum of 5 kg per order'}), 400
    if current_user.role == 'distributor' and quantity < 5:
        return jsonify({'message': 'Distributors must order at least 5 kg'}), 400
    
    # Check if enough quantity is available
    if quantity > float(listing.quantity):
        return jsonify({'message': f'Not enough quantity available. Only {listing.quantity} {listing.unit} in stock.'}), 400

    # Distributor bulk discount: 2% per 50 kg, max 10%
    discount_pct = 0
    if current_user.role == 'distributor':
        discount_pct = min(int(quantity // 50) * 2, 10)
    effective_price = float(listing.price_per_kg) * (1 - discount_pct / 100)

    order = MarketplaceOrder(
        listing_id=listing.id,
        buyer_id=current_user.id,
        buyer_role=current_user.role,
        quantity=quantity,
        price_per_kg=effective_price,
        status='pending',
        message=data.get('message'),
    )
    db.session.add(order)
    db.session.commit()

    payload = order.to_dict()
    payload['listing'] = _serialize_listing(listing)
    if discount_pct > 0:
        payload['discountPercent'] = discount_pct
        payload['originalPricePerKg'] = float(listing.price_per_kg)
    return jsonify(payload), 201

# ==================== FARMER ORDER MANAGEMENT ROUTES ====================

@app.route('/api/farmer/orders', methods=['GET'])
@login_required
@role_required('farmer', 'distributor')
def get_farmer_orders():
    """Get all orders for products owned by the current farmer/distributor"""
    # Get all listings owned by current user
    my_listing_ids = [listing.id for listing in FarmerProductListing.query.filter_by(farmer_id=current_user.id).all()]
    
    if not my_listing_ids:
        return jsonify([])
    
    # Get all orders for these listings
    orders = MarketplaceOrder.query.filter(MarketplaceOrder.listing_id.in_(my_listing_ids)).order_by(MarketplaceOrder.created_at.desc()).all()
    
    result = []
    for order in orders:
        payload = order.to_dict()
        
        # Add buyer information
        buyer = User.query.get(order.buyer_id)
        if buyer:
            payload['buyerName'] = buyer.name
            payload['buyerPhone'] = buyer.phone
            payload['buyerLocation'] = buyer.location
        
        # Add listing/product information
        if order.listing:
            payload['productName'] = order.listing.product_name
            payload['productCategory'] = order.listing.category
            payload['productUnit'] = order.listing.unit
            payload['totalPrice'] = float(order.quantity * order.price_per_kg)
        
        result.append(payload)
    
    return jsonify(result)

@app.route('/api/farmer/orders/<int:order_id>/accept', methods=['POST'])
@login_required
@role_required('farmer', 'distributor')
def accept_farmer_order(order_id):
    """Accept an order and update product quantity"""
    order = MarketplaceOrder.query.get_or_404(order_id)
    listing = order.listing
    
    # Verify ownership
    if listing.farmer_id != current_user.id:
        return jsonify({'message': 'You can only accept orders for your own products'}), 403
    
    # Check if order is still pending
    if order.status != 'pending':
        return jsonify({'message': f'Order is already {order.status}'}), 400
    
    # Check if enough quantity is available
    if order.quantity > listing.quantity:
        return jsonify({'message': f'Not enough quantity available. Only {listing.quantity} {listing.unit} in stock.'}), 400
    
    try:
        # Update order status
        order.status = 'accepted'
        
        # Reduce farmer's product quantity
        listing.quantity = float(listing.quantity) - float(order.quantity)
        
        # If quantity becomes 0, mark as sold out
        if listing.quantity <= 0:
            listing.quantity = 0
            listing.status = 'sold'
        
        listing.updated_at = utcnow()
        
        # If buyer is a distributor, add to their inventory
        if order.buyer_role == 'distributor':
            # Check if distributor already has this product in inventory
            existing_inventory = DistributorInventory.query.filter_by(
                distributor_id=order.buyer_id,
                product_name=listing.product_name,
                category=listing.category,
                unit=listing.unit
            ).first()
            
            if existing_inventory:
                # Add to existing inventory
                existing_inventory.quantity = float(existing_inventory.quantity) + float(order.quantity)
                # Update average cost
                existing_inventory.cost_per_kg = float(order.price_per_kg)
                existing_inventory.status = 'available'
                existing_inventory.updated_at = utcnow()
            else:
                # Create new inventory item
                new_inventory = DistributorInventory(
                    distributor_id=order.buyer_id,
                    product_name=listing.product_name,
                    category=listing.category,
                    quantity=order.quantity,
                    unit=listing.unit,
                    cost_per_kg=order.price_per_kg,
                    selling_price_per_kg=float(order.price_per_kg) * 1.15,  # 15% markup default
                    source_order_id=order.id,
                    status='available'
                )
                db.session.add(new_inventory)

        # If buyer is a consumer, create inventory + ConsumerOrder so it
        # appears on their "My Orders" page ready for payment (same flow
        # as distributor-sold products).
        elif order.buyer_role == 'consumer':
            # Create a temporary inventory entry for the farmer
            inv_item = DistributorInventory(
                distributor_id=current_user.id,       # farmer is the seller
                product_name=listing.product_name,
                category=listing.category,
                quantity=order.quantity,
                unit=listing.unit,
                cost_per_kg=order.price_per_kg,
                selling_price_per_kg=float(order.price_per_kg),
                source_order_id=order.id,
                status='available'
            )
            db.session.add(inv_item)
            db.session.flush()  # get inv_item.id

            consumer_order = ConsumerOrder(
                inventory_id=inv_item.id,
                consumer_id=order.buyer_id,
                distributor_id=current_user.id,       # farmer is the seller
                seller_type='farmer',
                quantity=order.quantity,
                price_per_kg=order.price_per_kg,
                status='accepted',                    # already accepted by farmer
                payment_status='pending',
                message=order.message or '',
            )
            db.session.add(consumer_order)
            app.logger.info(f"[FARMER ACCEPT] Created ConsumerOrder for consumer {order.buyer_id}, inventory #{inv_item.id}, marketplace order #{order.id}")
        
        db.session.commit()
        
        return jsonify({
            'message': 'Order accepted successfully',
            'order': order.to_dict(),
            'remainingQuantity': float(listing.quantity)
        })
    
    except Exception as e:
        db.session.rollback()
        return jsonify({'message': f'Failed to accept order: {str(e)}'}), 500

@app.route('/api/farmer/orders/<int:order_id>/reject', methods=['POST'])
@login_required
@role_required('farmer', 'distributor')
def reject_farmer_order(order_id):
    """Reject an order without changing product quantity"""
    order = MarketplaceOrder.query.get_or_404(order_id)
    listing = order.listing
    
    # Verify ownership
    if listing.farmer_id != current_user.id:
        return jsonify({'message': 'You can only reject orders for your own products'}), 403
    
    # Check if order is still pending
    if order.status != 'pending':
        return jsonify({'message': f'Order is already {order.status}'}), 400
    
    try:
        order.status = 'rejected'
        db.session.commit()
        
        return jsonify({
            'message': 'Order rejected successfully',
            'order': order.to_dict()
        })
    
    except Exception as e:
        db.session.rollback()
        return jsonify({'message': f'Failed to reject order: {str(e)}'}), 500

# ==================== DISTRIBUTOR INVENTORY & ORDER MANAGEMENT ====================

@app.route('/api/distributor/inventory', methods=['GET'])
@login_required
@role_required('distributor', 'farmer')
def get_distributor_inventory_v2():
    """Get distributor's inventory"""
    inventory_items = DistributorInventory.query.filter_by(distributor_id=current_user.id).order_by(DistributorInventory.created_at.desc()).all()
    return jsonify([item.to_dict() for item in inventory_items])

@app.route('/api/distributor/inventory', methods=['POST'])
@login_required
@role_required('distributor', 'farmer')
def add_distributor_inventory_v2():
    """Manually add product to distributor inventory"""
    data = request.get_json() or {}
    required = ['productName', 'category', 'quantity', 'unit', 'costPerKg', 'sellingPricePerKg']
    missing = [field for field in required if not data.get(field)]
    if missing:
        return jsonify({'message': 'Missing required fields', 'missing': missing}), 400
    
    try:
        quantity = float(data.get('quantity'))
        cost_per_kg = float(data.get('costPerKg'))
        selling_price_per_kg = float(data.get('sellingPricePerKg'))
    except (TypeError, ValueError):
        return jsonify({'message': 'Quantity and prices must be numeric'}), 400
    
    if quantity <= 0:
        return jsonify({'message': 'Quantity must be greater than zero'}), 400
    if cost_per_kg < 0 or selling_price_per_kg < 0:
        return jsonify({'message': 'Prices cannot be negative'}), 400
    
    # Check if item already exists
    existing = DistributorInventory.query.filter_by(
        distributor_id=current_user.id,
        product_name=data.get('productName'),
        category=data.get('category'),
        unit=data.get('unit')
    ).first()
    
    if existing:
        existing.quantity = float(existing.quantity) + quantity
        existing.cost_per_kg = cost_per_kg
        existing.selling_price_per_kg = selling_price_per_kg
        existing.status = 'available'
        existing.updated_at = utcnow()
        db.session.commit()
        return jsonify(existing.to_dict())
    else:
        new_item = DistributorInventory(
            distributor_id=current_user.id,
            product_name=data.get('productName'),
            category=data.get('category'),
            quantity=quantity,
            unit=data.get('unit'),
            cost_per_kg=cost_per_kg,
            selling_price_per_kg=selling_price_per_kg,
            status='available'
        )
        db.session.add(new_item)
        db.session.commit()
        return jsonify(new_item.to_dict()), 201

@app.route('/api/distributor/inventory/<int:inventory_id>', methods=['PATCH'])
@login_required
@role_required('distributor', 'farmer')
def update_distributor_inventory_v2(inventory_id):
    """Update distributor inventory item"""
    item = DistributorInventory.query.get_or_404(inventory_id)
    
    if item.distributor_id != current_user.id:
        return jsonify({'message': 'You can only update your own inventory'}), 403
    
    data = request.get_json() or {}
    
    if 'quantity' in data:
        try:
            item.quantity = float(data['quantity'])
            if item.quantity <= 0:
                item.status = 'out_of_stock'
            else:
                item.status = 'available'
        except (TypeError, ValueError):
            return jsonify({'message': 'Quantity must be numeric'}), 400
    
    if 'sellingPricePerKg' in data:
        try:
            item.selling_price_per_kg = float(data['sellingPricePerKg'])
        except (TypeError, ValueError):
            return jsonify({'message': 'Selling price must be numeric'}), 400
    
    if 'status' in data:
        item.status = data['status']
    
    item.updated_at = utcnow()
    db.session.commit()
    return jsonify(item.to_dict())

@app.route('/api/distributor/consumer-orders', methods=['GET'])
@login_required
@role_required('distributor', 'farmer')
def get_distributor_consumer_orders_v2():
    """Get all consumer orders for the distributor/farmer, including delivery status."""
    orders = ConsumerOrder.query.filter_by(distributor_id=current_user.id).order_by(ConsumerOrder.created_at.desc()).all()
    
    result = []
    for order in orders:
        payload = order.to_dict()
        
        # Add consumer information
        consumer = User.query.get(order.consumer_id)
        if consumer:
            payload['consumerName'] = consumer.name
            payload['consumerPhone'] = consumer.phone
            payload['consumerLocation'] = consumer.location
        
        # Add product information
        if order.inventory_item:
            payload['productName'] = order.inventory_item.product_name
            payload['productCategory'] = order.inventory_item.category
            payload['productUnit'] = order.inventory_item.unit
            payload['totalPrice'] = float(order.quantity * order.price_per_kg)
            payload['deliveryFee'] = float(order.delivery_fee) if order.delivery_fee is not None else 0
            payload['grandTotal'] = payload['totalPrice'] + payload['deliveryFee']

        # Add delivery task information (available after payment is confirmed)
        task = order.delivery_task
        if task:
            partner = User.query.get(task.delivery_partner_id) if task.delivery_partner_id else None
            payload['deliveryTaskId'] = task.id
            payload['deliveryStatus'] = task.status
            payload['deliveryPartnerName'] = partner.name if partner else None
            payload['deliveryPartnerPhone'] = partner.phone if partner else None
            payload['deliveryAcceptedAt'] = task.accepted_at.isoformat() if task.accepted_at else None
            payload['deliveryPickedUpAt'] = task.picked_up_at.isoformat() if task.picked_up_at else None
            payload['deliveryDeliveredAt'] = task.delivered_at.isoformat() if task.delivered_at else None
        else:
            payload['deliveryTaskId'] = None
            payload['deliveryStatus'] = None
        
        result.append(payload)
    
    return jsonify(result)

@app.route('/api/distributor/consumer-orders/<int:order_id>/accept', methods=['POST'])
@login_required
@role_required('distributor', 'farmer')
def accept_consumer_order_v2(order_id):
    """Accept a consumer order and reduce inventory"""
    order = ConsumerOrder.query.get_or_404(order_id)
    
    # Verify ownership
    if order.distributor_id != current_user.id:
        return jsonify({'message': 'You can only accept your own orders'}), 403
    
    # Check if order is still pending
    if order.status != 'pending':
        return jsonify({'message': f'Order is already {order.status}'}), 400
    
    inventory_item = order.inventory_item
    
    # Check if enough quantity is available
    if order.quantity > inventory_item.quantity:
        return jsonify({'message': f'Not enough quantity available. Only {inventory_item.quantity} {inventory_item.unit} in stock.'}), 400
    
    try:
        # Update order status
        order.status = 'accepted'
        
        # Reduce inventory quantity
        inventory_item.quantity = float(inventory_item.quantity) - float(order.quantity)
        
        # If quantity becomes 0, mark as out of stock
        if inventory_item.quantity <= 0:
            inventory_item.quantity = 0
            inventory_item.status = 'out_of_stock'
        
        inventory_item.updated_at = utcnow()
        
        db.session.commit()
        
        return jsonify({
            'message': 'Order accepted successfully',
            'order': order.to_dict(),
            'remainingQuantity': float(inventory_item.quantity)
        })
    
    except Exception as e:
        db.session.rollback()
        return jsonify({'message': f'Failed to accept order: {str(e)}'}), 500

@app.route('/api/distributor/consumer-orders/<int:order_id>/reject', methods=['POST'])
@login_required
@role_required('distributor', 'farmer')
def reject_consumer_order_v2(order_id):
    """Reject a consumer order without changing inventory"""
    order = ConsumerOrder.query.get_or_404(order_id)
    
    # Verify ownership
    if order.distributor_id != current_user.id:
        return jsonify({'message': 'You can only reject your own orders'}), 403
    
    # Check if order is still pending
    if order.status != 'pending':
        return jsonify({'message': f'Order is already {order.status}'}), 400
    
    try:
        order.status = 'rejected'
        db.session.commit()
        
        return jsonify({
            'message': 'Order rejected successfully',
            'order': order.to_dict()
        })
    
    except Exception as e:
        db.session.rollback()
        return jsonify({'message': f'Failed to reject order: {str(e)}'}), 500

# ==================== REAL DATA & AI ANALYSIS ROUTES ====================

@app.route('/api/farmer/stats', methods=['GET'])
@dual_auth_required
@role_required('farmer')
@cache_private_response(max_age_seconds=300)  # Cache for 5 minutes
def get_farmer_stats():
    """Get real farmer stats from database and user data"""
    user = getattr(request, 'current_user', None) or current_user
    user_folder = get_user_folder(user.id)
    farmer_data_file = os.path.join(user_folder, 'profile', 'farmer_data.json')
    
    # Load farmer data
    farmer_data = {}
    if os.path.exists(farmer_data_file):
        with open(farmer_data_file, 'r') as f:
            farmer_data = json.load(f)
    
    # Get crops
    crops = Crop.query.filter_by(farmer_id=user.id).all()
    
    # Calculate stats
    total_area = sum(float(c.area_planted or 0) for c in crops)
    growing_crops = len([c for c in crops if c.status == 'growing'])
    harvested_crops = len([c for c in crops if c.status == 'harvested'])
    
    # Get total revenue from harvested crops (estimate based on average prices)
    total_revenue = farmer_data.get('totalRevenue', 0)
    expected_yield = farmer_data.get('expectedYield', 0)
    soil_moisture = farmer_data.get('soilMoisture', None)
    
    # Calculate crop health based on real crop data
    crop_health = 0
    if crops:
        healthy_crops = len([c for c in crops if c.status in ('growing', 'harvested')])
        crop_health = round((healthy_crops / len(crops)) * 100)
    
    # Calculate revenue goal progress
    revenue_goal = farmer_data.get('revenueGoal', 0)
    revenue_progress = 0
    if revenue_goal and revenue_goal > 0:
        revenue_progress = min(100, round((total_revenue / revenue_goal) * 100))
    elif total_revenue > 0:
        revenue_progress = 50  # If no goal set but has revenue, show 50%
    
    return jsonify({
        'totalArea': total_area,
        'totalCrops': len(crops),
        'growingCrops': growing_crops,
        'harvestedCrops': harvested_crops,
        'expectedYield': expected_yield,
        'totalRevenue': total_revenue,
        'soilMoisture': soil_moisture,
        'cropHealth': crop_health,
        'revenueGoal': revenue_goal,
        'revenueProgress': revenue_progress,
        'farmSize': user.farm_size,
        'farmType': user.farm_type,
        'location': user.location,
        'crops': [{
            'id': c.id,
            'name': c.crop_name,
            'area': float(c.area_planted) if c.area_planted else 0,
            'status': c.status,
            'plantingDate': c.planting_date.isoformat() if c.planting_date else None,
            'expectedHarvest': c.expected_harvest.isoformat() if c.expected_harvest else None
        } for c in crops]
    })

@app.route('/api/farmer/stats', methods=['PUT'])
@login_required
@role_required('farmer')
def update_farmer_stats():
    """Update farmer stats like yield, revenue, soil moisture"""
    data = request.get_json()
    user_folder = get_user_folder(current_user.id)
    farmer_data_file = os.path.join(user_folder, 'profile', 'farmer_data.json')
    
    # Load existing data
    farmer_data = {}
    if os.path.exists(farmer_data_file):
        with open(farmer_data_file, 'r') as f:
            farmer_data = json.load(f)
    
    # Update with new data
    if 'expectedYield' in data:
        farmer_data['expectedYield'] = data['expectedYield']
    if 'totalRevenue' in data:
        farmer_data['totalRevenue'] = data['totalRevenue']
    if 'soilMoisture' in data:
        farmer_data['soilMoisture'] = data['soilMoisture']
    if 'notes' in data:
        farmer_data['notes'] = data['notes']
    
    farmer_data['updatedAt'] = datetime.now().isoformat()
    
    # Save updated data
    with open(farmer_data_file, 'w') as f:
        json.dump(farmer_data, f, indent=2)
    
    return jsonify({'message': 'Stats updated', 'data': farmer_data})

# ==================== LOCATION-BASED MARKET PRICES ====================

# Regional price variations (base multipliers for different Indian states)
REGIONAL_PRICE_MULTIPLIERS = {
    # South India
    'tamil nadu': 1.05, 'kerala': 1.15, 'karnataka': 1.0, 'andhra pradesh': 0.95, 'telangana': 0.98,
    # North India  
    'punjab': 0.90, 'haryana': 0.92, 'uttar pradesh': 0.88, 'rajasthan': 0.95, 'delhi': 1.10,
    # West India
    'maharashtra': 1.02, 'gujarat': 0.96, 'goa': 1.20,
    # East India
    'west bengal': 0.94, 'odisha': 0.92, 'bihar': 0.85, 'jharkhand': 0.90,
    # Central India
    'madhya pradesh': 0.88, 'chhattisgarh': 0.86,
    # Northeast
    'assam': 1.05, 'meghalaya': 1.10, 'manipur': 1.15,
    # Default
    'default': 1.0
}

# Official MSP (Minimum Support Price) for Rabi 2024-25 from Government of India
# Source: Ministry of Agriculture - these are REAL official prices
OFFICIAL_MSP_PRICES = {
    'wheat': {'price': 2275, 'unit': 'quintal', 'category': 'Grains', 'source': 'MSP 2024-25', 'dataSource': 'MSP 2024-25', 'confidence': 'Medium'},
    'rice': {'price': 2320, 'unit': 'quintal', 'category': 'Grains', 'source': 'MSP 2024-25', 'dataSource': 'MSP 2024-25', 'confidence': 'Medium'},
    'corn': {'price': 2090, 'unit': 'quintal', 'category': 'Grains', 'source': 'MSP 2024-25', 'dataSource': 'MSP 2024-25', 'confidence': 'Medium'},
    'mustard': {'price': 5650, 'unit': 'quintal', 'category': 'Oilseeds', 'source': 'MSP 2024-25', 'dataSource': 'MSP 2024-25', 'confidence': 'Medium'},
    'groundnut': {'price': 6783, 'unit': 'quintal', 'category': 'Oilseeds', 'source': 'MSP 2024-25', 'dataSource': 'MSP 2024-25', 'confidence': 'Medium'},
    'soybean': {'price': 4892, 'unit': 'quintal', 'category': 'Oilseeds', 'source': 'MSP 2024-25', 'dataSource': 'MSP 2024-25', 'confidence': 'Medium'},
    'chickpea': {'price': 5440, 'unit': 'quintal', 'category': 'Pulses', 'source': 'MSP 2024-25', 'dataSource': 'MSP 2024-25', 'confidence': 'Medium'},
    'lentils': {'price': 6425, 'unit': 'quintal', 'category': 'Pulses', 'source': 'MSP 2024-25', 'dataSource': 'MSP 2024-25', 'confidence': 'Medium'},
    'cotton': {'price': 7121, 'unit': 'quintal', 'category': 'Cash Crops', 'source': 'MSP 2024-25', 'dataSource': 'MSP 2024-25', 'confidence': 'Medium'},
    'sugarcane': {'price': 340, 'unit': 'quintal', 'category': 'Cash Crops', 'source': 'FRP 2024-25', 'dataSource': 'FRP 2024-25', 'confidence': 'Medium'},
}

# Cache for external API data
_price_cache = {
    'data': None,
    'timestamp': None,
    'ttl': 3600  # 1 hour cache
}

_agmarknet_cache = {}

# In-memory caches to avoid repeated computation during fast mode
_market_prices_cache = {}
_market_prices_cache_ttl = 300  # seconds
_market_history_cache = {}
_market_history_cache_ttl = 300  # seconds

def fetch_verified_market_prices(state=None):
    """Fetch verified Agmarknet prices with caching and fallbacks"""
    if FAST_MARKET_PRICES:
        return OFFICIAL_MSP_PRICES, False

    state_key = (state or 'all').lower()
    cached = _agmarknet_cache.get(state_key)
    if cached:
        cache_age = (datetime.now() - cached['timestamp']).total_seconds()
        if cache_age < AGMARKNET_CACHE_TTL:
            return cached['data'], cached.get('live_data', False)

    params = {
        'api-key': AGMARKNET_API_KEY,
        'format': 'json',
        'limit': 200,
    }
    if state and state.lower() != 'default':
        params['filters[state]'] = state

    try:
        response = requests.get(AGMARKNET_API_URL, params=params, timeout=3)
        if response.ok:
            payload = response.json()
            records = payload.get('records', []) if isinstance(payload, dict) else []
            prices = {}
            for record in records:
                commodity = (record.get('commodity') or '').strip().lower()
                modal_price = record.get('modal_price')
                if not commodity or not modal_price:
                    continue
                try:
                    normalized_price = float(str(modal_price).replace(',', '').strip())
                except (ValueError, TypeError):
                    continue

                prices[commodity] = {
                    'price': normalized_price,
                    'unit': record.get('unit', 'quintal'),
                    'category': categorize_commodity(commodity),
                    'market': record.get('market', 'Agmarknet'),
                    'state': record.get('state', ''),
                    'source': 'Agmarknet Live',
                    'dataSource': 'Agmarknet (data.gov.in)',
                    'confidence': 'High',
                    'verified': True,
                    'lastUpdated': record.get('arrival_date', datetime.now().strftime('%Y-%m-%d')),
                }

            if prices:
                _agmarknet_cache[state_key] = {
                    'data': prices,
                    'timestamp': datetime.now(),
                    'live_data': True,
                }
                return prices, True
    except Exception as e:
        print(f"Agmarknet fetch failed: {e}")

    return OFFICIAL_MSP_PRICES, False

def categorize_commodity(commodity):
    """Categorize commodity into type"""
    grains = ['wheat', 'rice', 'corn', 'maize', 'bajra', 'jowar', 'barley', 'ragi']
    vegetables = ['tomato', 'potato', 'onion', 'carrot', 'cabbage', 'cauliflower', 'brinjal', 'beans', 'peas']
    fruits = ['apple', 'banana', 'mango', 'orange', 'grapes', 'papaya', 'guava']
    oilseeds = ['mustard', 'groundnut', 'soybean', 'sunflower', 'sesame']
    pulses = ['chickpea', 'lentil', 'moong', 'urad', 'arhar', 'gram']
    
    commodity_lower = commodity.lower()
    
    if any(g in commodity_lower for g in grains):
        return 'Grains'
    elif any(v in commodity_lower for v in vegetables):
        return 'Vegetables'
    elif any(f in commodity_lower for f in fruits):
        return 'Fruits'
    elif any(o in commodity_lower for o in oilseeds):
        return 'Oilseeds'
    elif any(p in commodity_lower for p in pulses):
        return 'Pulses'
    else:
        return 'Other'

# Tamil Nadu Mandi Prices - Comprehensive vegetable list (prices in Rs per quintal)
BASE_MANDI_PRICES = {
    # Leafy Vegetables
    'spinach': {'price': 1800, 'unit': 'quintal', 'category': 'Vegetables', 'source': 'TN Mandi', 'dataSource': 'Tamil Nadu Agricultural Market', 'confidence': 'Medium'},
    'palak': {'price': 1800, 'unit': 'quintal', 'category': 'Vegetables', 'source': 'TN Mandi', 'dataSource': 'Tamil Nadu Agricultural Market', 'confidence': 'Medium'},
    'methi': {'price': 2000, 'unit': 'quintal', 'category': 'Vegetables', 'source': 'TN Mandi', 'dataSource': 'Tamil Nadu Agricultural Market', 'confidence': 'Medium'},
    'fenugreek': {'price': 2000, 'unit': 'quintal', 'category': 'Vegetables', 'source': 'TN Mandi', 'dataSource': 'Tamil Nadu Agricultural Market', 'confidence': 'Medium'},
    'coriander leaves': {'price': 2200, 'unit': 'quintal', 'category': 'Vegetables', 'source': 'TN Mandi', 'dataSource': 'Tamil Nadu Agricultural Market', 'confidence': 'Medium'},
    'mint': {'price': 2500, 'unit': 'quintal', 'category': 'Vegetables', 'source': 'TN Mandi', 'dataSource': 'Tamil Nadu Agricultural Market', 'confidence': 'Medium'},
    
    # Common Vegetables
    'tomato': {'price': 2500, 'unit': 'quintal', 'category': 'Vegetables', 'source': 'TN Mandi', 'dataSource': 'Tamil Nadu Agricultural Market', 'confidence': 'High'},
    'tomatoes': {'price': 2500, 'unit': 'quintal', 'category': 'Vegetables', 'source': 'TN Mandi', 'dataSource': 'Tamil Nadu Agricultural Market', 'confidence': 'High'},
    'potato': {'price': 1450, 'unit': 'quintal', 'category': 'Vegetables', 'source': 'TN Mandi', 'dataSource': 'Tamil Nadu Agricultural Market', 'confidence': 'High'},
    'potatoes': {'price': 1450, 'unit': 'quintal', 'category': 'Vegetables', 'source': 'TN Mandi', 'dataSource': 'Tamil Nadu Agricultural Market', 'confidence': 'High'},
    'onion': {'price': 1800, 'unit': 'quintal', 'category': 'Vegetables', 'source': 'TN Mandi', 'dataSource': 'Tamil Nadu Agricultural Market', 'confidence': 'High'},
    'onions': {'price': 1800, 'unit': 'quintal', 'category': 'Vegetables', 'source': 'TN Mandi', 'dataSource': 'Tamil Nadu Agricultural Market', 'confidence': 'High'},
    'brinjal': {'price': 2300, 'unit': 'quintal', 'category': 'Vegetables', 'source': 'TN Mandi', 'dataSource': 'Tamil Nadu Agricultural Market', 'confidence': 'High'},
    'eggplant': {'price': 2300, 'unit': 'quintal', 'category': 'Vegetables', 'source': 'TN Mandi', 'dataSource': 'Tamil Nadu Agricultural Market', 'confidence': 'High'},
    'okra': {'price': 2800, 'unit': 'quintal', 'category': 'Vegetables', 'source': 'TN Mandi', 'dataSource': 'Tamil Nadu Agricultural Market', 'confidence': 'High'},
    'bhindi': {'price': 2800, 'unit': 'quintal', 'category': 'Vegetables', 'source': 'TN Mandi', 'dataSource': 'Tamil Nadu Agricultural Market', 'confidence': 'High'},
    'ladyfinger': {'price': 2800, 'unit': 'quintal', 'category': 'Vegetables', 'source': 'TN Mandi', 'dataSource': 'Tamil Nadu Agricultural Market', 'confidence': 'High'},
    
    # Root Vegetables
    'carrot': {'price': 2200, 'unit': 'quintal', 'category': 'Vegetables', 'source': 'TN Mandi', 'dataSource': 'Tamil Nadu Agricultural Market', 'confidence': 'High'},
    'carrots': {'price': 2200, 'unit': 'quintal', 'category': 'Vegetables', 'source': 'TN Mandi', 'dataSource': 'Tamil Nadu Agricultural Market', 'confidence': 'High'},
    'beetroot': {'price': 2400, 'unit': 'quintal', 'category': 'Vegetables', 'source': 'TN Mandi', 'dataSource': 'Tamil Nadu Agricultural Market', 'confidence': 'Medium'},
    'radish': {'price': 1600, 'unit': 'quintal', 'category': 'Vegetables', 'source': 'TN Mandi', 'dataSource': 'Tamil Nadu Agricultural Market', 'confidence': 'Medium'},
    'turnip': {'price': 1800, 'unit': 'quintal', 'category': 'Vegetables', 'source': 'TN Mandi', 'dataSource': 'Tamil Nadu Agricultural Market', 'confidence': 'Medium'},
    'sweet potato': {'price': 2000, 'unit': 'quintal', 'category': 'Vegetables', 'source': 'TN Mandi', 'dataSource': 'Tamil Nadu Agricultural Market', 'confidence': 'Medium'},
    'yam': {'price': 3500, 'unit': 'quintal', 'category': 'Vegetables', 'source': 'TN Mandi', 'dataSource': 'Tamil Nadu Agricultural Market', 'confidence': 'Medium'},
    'tapioca': {'price': 1500, 'unit': 'quintal', 'category': 'Vegetables', 'source': 'TN Mandi', 'dataSource': 'Tamil Nadu Agricultural Market', 'confidence': 'Medium'},
    
    # Gourds & Squash
    'bottle gourd': {'price': 1800, 'unit': 'quintal', 'category': 'Vegetables', 'source': 'TN Mandi', 'dataSource': 'Tamil Nadu Agricultural Market', 'confidence': 'Medium'},
    'ridge gourd': {'price': 2200, 'unit': 'quintal', 'category': 'Vegetables', 'source': 'TN Mandi', 'dataSource': 'Tamil Nadu Agricultural Market', 'confidence': 'Medium'},
    'bitter gourd': {'price': 2600, 'unit': 'quintal', 'category': 'Vegetables', 'source': 'TN Mandi', 'dataSource': 'Tamil Nadu Agricultural Market', 'confidence': 'Medium'},
    'snake gourd': {'price': 2000, 'unit': 'quintal', 'category': 'Vegetables', 'source': 'TN Mandi', 'dataSource': 'Tamil Nadu Agricultural Market', 'confidence': 'Medium'},
    'ash gourd': {'price': 1400, 'unit': 'quintal', 'category': 'Vegetables', 'source': 'TN Mandi', 'dataSource': 'Tamil Nadu Agricultural Market', 'confidence': 'Medium'},
    'pumpkin': {'price': 1600, 'unit': 'quintal', 'category': 'Vegetables', 'source': 'TN Mandi', 'dataSource': 'Tamil Nadu Agricultural Market', 'confidence': 'Medium'},
    'cucumber': {'price': 1800, 'unit': 'quintal', 'category': 'Vegetables', 'source': 'TN Mandi', 'dataSource': 'Tamil Nadu Agricultural Market', 'confidence': 'Medium'},
    
    # Beans & Peas
    'beans': {'price': 3500, 'unit': 'quintal', 'category': 'Vegetables', 'source': 'TN Mandi', 'dataSource': 'Tamil Nadu Agricultural Market', 'confidence': 'High'},
    'green beans': {'price': 3500, 'unit': 'quintal', 'category': 'Vegetables', 'source': 'TN Mandi', 'dataSource': 'Tamil Nadu Agricultural Market', 'confidence': 'High'},
    'french beans': {'price': 3500, 'unit': 'quintal', 'category': 'Vegetables', 'source': 'TN Mandi', 'dataSource': 'Tamil Nadu Agricultural Market', 'confidence': 'High'},
    'cluster beans': {'price': 2800, 'unit': 'quintal', 'category': 'Vegetables', 'source': 'TN Mandi', 'dataSource': 'Tamil Nadu Agricultural Market', 'confidence': 'Medium'},
    'broad beans': {'price': 3200, 'unit': 'quintal', 'category': 'Vegetables', 'source': 'TN Mandi', 'dataSource': 'Tamil Nadu Agricultural Market', 'confidence': 'Medium'},
    'peas': {'price': 4500, 'unit': 'quintal', 'category': 'Vegetables', 'source': 'TN Mandi', 'dataSource': 'Tamil Nadu Agricultural Market', 'confidence': 'Medium'},
    'green peas': {'price': 4500, 'unit': 'quintal', 'category': 'Vegetables', 'source': 'TN Mandi', 'dataSource': 'Tamil Nadu Agricultural Market', 'confidence': 'Medium'},
    
    # Capsicum & Chilies
    'capsicum': {'price': 3800, 'unit': 'quintal', 'category': 'Vegetables', 'source': 'TN Mandi', 'dataSource': 'Tamil Nadu Agricultural Market', 'confidence': 'High'},
    'bell pepper': {'price': 3800, 'unit': 'quintal', 'category': 'Vegetables', 'source': 'TN Mandi', 'dataSource': 'Tamil Nadu Agricultural Market', 'confidence': 'High'},
    'green chilli': {'price': 4500, 'unit': 'quintal', 'category': 'Vegetables', 'source': 'TN Mandi', 'dataSource': 'Tamil Nadu Agricultural Market', 'confidence': 'High'},
    'red chilli': {'price': 12000, 'unit': 'quintal', 'category': 'Vegetables', 'source': 'TN Mandi', 'dataSource': 'Tamil Nadu Agricultural Market', 'confidence': 'High'},
    
    # Cabbage & Cauliflower
    'cabbage': {'price': 1200, 'unit': 'quintal', 'category': 'Vegetables', 'source': 'TN Mandi', 'dataSource': 'Tamil Nadu Agricultural Market', 'confidence': 'High'},
    'cauliflower': {'price': 2500, 'unit': 'quintal', 'category': 'Vegetables', 'source': 'TN Mandi', 'dataSource': 'Tamil Nadu Agricultural Market', 'confidence': 'High'},
    'broccoli': {'price': 4500, 'unit': 'quintal', 'category': 'Vegetables', 'source': 'TN Mandi', 'dataSource': 'Tamil Nadu Agricultural Market', 'confidence': 'Medium'},
    
    # Other Common Vegetables
    'drumstick': {'price': 6000, 'unit': 'quintal', 'category': 'Vegetables', 'source': 'TN Mandi', 'dataSource': 'Tamil Nadu Agricultural Market', 'confidence': 'High'},
    'moringa': {'price': 6000, 'unit': 'quintal', 'category': 'Vegetables', 'source': 'TN Mandi', 'dataSource': 'Tamil Nadu Agricultural Market', 'confidence': 'High'},
    'banana stem': {'price': 800, 'unit': 'quintal', 'category': 'Vegetables', 'source': 'TN Mandi', 'dataSource': 'Tamil Nadu Agricultural Market', 'confidence': 'Medium'},
    'banana flower': {'price': 2500, 'unit': 'quintal', 'category': 'Vegetables', 'source': 'TN Mandi', 'dataSource': 'Tamil Nadu Agricultural Market', 'confidence': 'Medium'},
    'coconut': {'price': 15000, 'unit': 'quintal', 'category': 'Vegetables', 'source': 'TN Mandi', 'dataSource': 'Tamil Nadu Agricultural Market', 'confidence': 'High'},
    'garlic': {'price': 8000, 'unit': 'quintal', 'category': 'Vegetables', 'source': 'TN Mandi', 'dataSource': 'Tamil Nadu Agricultural Market', 'confidence': 'High'},
    'ginger': {'price': 6500, 'unit': 'quintal', 'category': 'Vegetables', 'source': 'TN Mandi', 'dataSource': 'Tamil Nadu Agricultural Market', 'confidence': 'High'},
    'turmeric': {'price': 7500, 'unit': 'quintal', 'category': 'Vegetables', 'source': 'TN Mandi', 'dataSource': 'Tamil Nadu Agricultural Market', 'confidence': 'High'},
    'coriander': {'price': 5500, 'unit': 'quintal', 'category': 'Vegetables', 'source': 'TN Mandi', 'dataSource': 'Tamil Nadu Agricultural Market', 'confidence': 'Medium'},
    'curry leaves': {'price': 8000, 'unit': 'quintal', 'category': 'Vegetables', 'source': 'TN Mandi', 'dataSource': 'Tamil Nadu Agricultural Market', 'confidence': 'Medium'},
    
    # Fruits (Common in TN)
    'banana': {'price': 2500, 'unit': 'quintal', 'category': 'Fruits', 'source': 'TN Mandi', 'dataSource': 'Tamil Nadu Agricultural Market', 'confidence': 'High'},
    'mango': {'price': 4500, 'unit': 'quintal', 'category': 'Fruits', 'source': 'TN Mandi', 'dataSource': 'Tamil Nadu Agricultural Market', 'confidence': 'High'},
    'papaya': {'price': 1800, 'unit': 'quintal', 'category': 'Fruits', 'source': 'TN Mandi', 'dataSource': 'Tamil Nadu Agricultural Market', 'confidence': 'High'},
    'guava': {'price': 3000, 'unit': 'quintal', 'category': 'Fruits', 'source': 'TN Mandi', 'dataSource': 'Tamil Nadu Agricultural Market', 'confidence': 'Medium'},
    'apple': {'price': 8500, 'unit': 'quintal', 'category': 'Fruits', 'source': 'TN Mandi', 'dataSource': 'Tamil Nadu Agricultural Market', 'confidence': 'Medium'},
    'apples': {'price': 8500, 'unit': 'quintal', 'category': 'Fruits', 'source': 'TN Mandi', 'dataSource': 'Tamil Nadu Agricultural Market', 'confidence': 'Medium'},
    'orange': {'price': 4000, 'unit': 'quintal', 'category': 'Fruits', 'source': 'TN Mandi', 'dataSource': 'Tamil Nadu Agricultural Market', 'confidence': 'Medium'},
    'pomegranate': {'price': 7000, 'unit': 'quintal', 'category': 'Fruits', 'source': 'TN Mandi', 'dataSource': 'Tamil Nadu Agricultural Market', 'confidence': 'Medium'},
    'watermelon': {'price': 1200, 'unit': 'quintal', 'category': 'Fruits', 'source': 'TN Mandi', 'dataSource': 'Tamil Nadu Agricultural Market', 'confidence': 'Medium'},
    'grapes': {'price': 6000, 'unit': 'quintal', 'category': 'Fruits', 'source': 'TN Mandi', 'dataSource': 'Tamil Nadu Agricultural Market', 'confidence': 'Medium'},
}

def normalize_price_to_per_kg(price_value, unit_value):
    """Normalize mandi price to per-kg regardless of source unit."""
    if price_value is None:
        return None
    try:
        numeric_price = float(price_value)
    except (TypeError, ValueError):
        return None

    unit_label = (unit_value or '').lower()
    if 'quintal' in unit_label:
        return round(numeric_price / 100.0, 2)
    if 'ton' in unit_label or 'tonne' in unit_label:
        return round(numeric_price / 1000.0, 2)
    return round(numeric_price, 2)

def get_mandi_price_per_kg(product_name: str, state: str | None = None):
    """Fetch mandi price per kg for a commodity using live/MSP data."""
    if not product_name:
        return None, None

    normalized = product_name.strip().lower()
    fallback_key = normalized[:-1] if normalized.endswith('s') else normalized

    prices, _ = fetch_verified_market_prices(state)
    price_sources = [prices, BASE_MANDI_PRICES, OFFICIAL_MSP_PRICES]

    for source in price_sources:
        if not source:
            continue
        info = source.get(normalized) or source.get(fallback_key)
        if info:
            price_per_kg = normalize_price_to_per_kg(info.get('price'), info.get('unit', 'kg'))
            return price_per_kg, info

    return None, None

def validate_price_against_mandi(product_name: str, price_per_kg: float, state: str | None = None):
    """Validate farmer-entered price against mandi price with ±20% rule."""
    mandi_price, info = get_mandi_price_per_kg(product_name, state)
    if mandi_price is None:
        return False, None, None, None, 'Mandi price unavailable for this product.'

    min_price = round(mandi_price * (1 - MANDI_PRICE_MARGIN), 2)
    max_price = round(mandi_price * (1 + MANDI_PRICE_MARGIN), 2)
    if price_per_kg < min_price or price_per_kg > max_price:
        return False, mandi_price, min_price, max_price, 'You can only set price within ±20% of current mandi price.'
    return True, mandi_price, min_price, max_price, None

# Location cache for reverse geocoding results (reduces API calls)
_location_cache = {}
_location_cache_ttl = 300  # 5 minutes cache for location

def validate_coordinates(lat, lon):
    """Validate that coordinates are valid GPS coordinates"""
    if lat is None or lon is None:
        return False, "Coordinates are required"
    
    try:
        lat = float(lat)
        lon = float(lon)
    except (ValueError, TypeError):
        return False, "Coordinates must be numeric"
    
    # Valid latitude range: -90 to 90
    if lat < -90 or lat > 90:
        return False, f"Latitude {lat} is out of range (-90 to 90)"
    
    # Valid longitude range: -180 to 180
    if lon < -180 or lon > 180:
        return False, f"Longitude {lon} is out of range (-180 to 180)"
    
    # Check for obviously fake coordinates (0,0 is in the ocean)
    if lat == 0 and lon == 0:
        return False, "Invalid coordinates (0,0)"
    
    return True, None

def get_cache_key(lat, lon):
    """Generate cache key for coordinates (rounded to ~100m precision)"""
    # Round to 3 decimal places (~100m accuracy) for caching
    return f"{round(lat, 3)}_{round(lon, 3)}"

def get_location_from_coords(lat, lon):
    """Get location name from coordinates using reverse geocoding with caching"""
    global _location_cache
    if FAST_MARKET_PRICES:
        return {'state': 'default', 'district': '', 'city': '', 'display': 'India', 'lat': lat, 'lon': lon}
    
    # Validate coordinates first
    is_valid, error = validate_coordinates(lat, lon)
    if not is_valid:
        print(f"Invalid coordinates: {error}")
        return {'state': '', 'district': '', 'city': '', 'display': 'Invalid Location', 'error': error}
    
    # Check cache
    cache_key = get_cache_key(lat, lon)
    if cache_key in _location_cache:
        cached = _location_cache[cache_key]
        cache_age = (datetime.now() - cached['timestamp']).total_seconds()
        if cache_age < _location_cache_ttl:
            print(f"Location cache hit: {cache_key}")
            return cached['data']
    
    try:
        response = requests.get(
            f'https://nominatim.openstreetmap.org/reverse?lat={lat}&lon={lon}&format=json&addressdetails=1',
            headers={'User-Agent': 'FARMPULSE/1.0 (Agricultural App)'},
            timeout=5
        )
        if response.ok:
            data = response.json()
            address = data.get('address', {})
            
            # Extract location details with multiple fallbacks
            state = address.get('state', '')
            state_district = address.get('state_district', '')
            county = address.get('county', '')
            city = address.get('city', '') or address.get('town', '') or address.get('village', '') or address.get('suburb', '')
            
            # Best district is state_district, then county
            district = state_district or county
            
            # Build display name
            display_parts = []
            if city:
                display_parts.append(city)
            if district and district != city:
                display_parts.append(district)
            if state and state not in display_parts:
                display_parts.append(state)
            
            display = ', '.join(display_parts) if display_parts else 'Your Location'
            
            result = {
                'state': state.lower() if state else '',
                'district': district,
                'city': city,
                'display': display,
                'raw_address': address,
                'lat': lat,
                'lon': lon
            }
            
            # Cache the result
            _location_cache[cache_key] = {
                'data': result,
                'timestamp': datetime.now()
            }
            
            print(f"Location resolved: {display} ({lat}, {lon})")
            return result
            
    except Exception as e:
        print(f"Geocoding error: {e}")
    
    return {'state': '', 'district': '', 'city': '', 'display': 'Location unavailable', 'lat': lat, 'lon': lon}

# API endpoint to resolve location from coordinates
@app.route('/api/location/resolve', methods=['GET', 'POST'])
def resolve_location():
    """
    Resolve coordinates to location details.
    Accepts lat/lon from device GPS only - no IP fallback.
    """
    if request.method == 'POST':
        data = request.get_json() or {}
        lat = data.get('lat') or data.get('latitude')
        lon = data.get('lon') or data.get('longitude')
        accuracy = data.get('accuracy')
    else:
        lat = request.args.get('lat', type=float)
        lon = request.args.get('lon', type=float)
        accuracy = request.args.get('accuracy', type=float)
    
    # Validate coordinates
    is_valid, error = validate_coordinates(lat, lon)
    if not is_valid:
        return jsonify({
            'success': False,
            'error': error,
            'message': 'Please enable GPS on your device for accurate location'
        }), 400
    
    # Get location details
    location = get_location_from_coords(lat, lon)
    
    return jsonify({
        'success': True,
        'location': location,
        'coordinates': {
            'latitude': lat,
            'longitude': lon,
            'accuracy': accuracy
        },
        'source': 'device_gps',
        'cached': get_cache_key(lat, lon) in _location_cache,
        'timestamp': datetime.now().isoformat()
    })

def calculate_local_price(base_price, state, season_factor=1.0):
    """Calculate location-adjusted price - NO random variation, only real multipliers"""
    state_lower = state.lower() if state else 'default'
    multiplier = REGIONAL_PRICE_MULTIPLIERS.get(state_lower, 1.0)
    
    # Apply only real factors - no random variation
    return round(base_price * multiplier * season_factor, 2)

def get_seasonal_factor(product_name):
    """Get seasonal price factor based on current month"""
    month = datetime.now().month
    
    # Seasonal adjustments
    seasonal_highs = {
        'tomatoes': [4, 5, 6],  # Summer - low production, high prices
        'onions': [8, 9, 10],   # Before new harvest
        'potatoes': [5, 6, 7],  # Summer shortage
        'apples': [3, 4, 5],    # Off-season
        'wheat': [9, 10, 11],   # Before rabi harvest
        'rice': [3, 4, 5],      # Before kharif
    }
    
    seasonal_lows = {
        'tomatoes': [11, 12, 1, 2],  # Winter - high production
        'onions': [1, 2, 3],         # Post-harvest
        'potatoes': [12, 1, 2],      # Post-harvest
        'apples': [9, 10, 11],       # Harvest season
        'wheat': [4, 5, 6],          # Post-harvest
        'rice': [10, 11, 12],        # Post-harvest
    }
    
    product_lower = product_name.lower()
    
    if product_lower in seasonal_highs and month in seasonal_highs[product_lower]:
        return 1.25  # 25% higher in off-season
    elif product_lower in seasonal_lows and month in seasonal_lows[product_lower]:
        return 0.80  # 20% lower in harvest season
    
    return 1.0

@app.route('/api/market/prices', methods=['GET'])
@cache_response(max_age_seconds=600)  # Cache public prices for 10 minutes
def get_market_prices():
    """Get real market prices based on user location - uses real API data"""
    lat = request.args.get('lat', type=float)
    lon = request.args.get('lon', type=float)
    limit = request.args.get('limit', type=int, default=25)
    limit = max(1, min(limit, 50))

    cache_key = f"{round(lat, 2) if lat else 'none'}_{round(lon, 2) if lon else 'none'}_{'fast' if FAST_MARKET_PRICES else 'live'}_{limit}"
    cached = _market_prices_cache.get(cache_key)
    if cached:
        age = (datetime.now() - cached['ts']).total_seconds()
        if age < _market_prices_cache_ttl:
            return jsonify(cached['data'])
    
    # Get location info from coordinates
    location_info = {'state': 'default', 'district': '', 'city': '', 'display': 'India'}
    if lat and lon:
        location_info = get_location_from_coords(lat, lon)
    
    # Fetch real prices from API or use official MSP
    state_name = location_info.get('state', 'default')
    real_prices, live_data_used = fetch_verified_market_prices(state_name if state_name != 'default' else None)
    
    # Combine with base prices for complete coverage
    all_prices = {**BASE_MANDI_PRICES, **OFFICIAL_MSP_PRICES}
    if real_prices:
        all_prices.update(real_prices)
    
    result = []
    
    for product_name, product_data in all_prices.items():
        base_price = product_data['price']
        source = product_data.get('source', 'Mandi Rate')
        
        # Apply regional multiplier only if using base/MSP prices
        if source in ['Estimated', 'MSP 2024-25', 'FRP 2024-25']:
            local_price = calculate_local_price(base_price, location_info['state'], 1.0)
        else:
            local_price = base_price  # Live data already location-specific
        
        # Calculate trend only for seasonal items
        seasonal_factor = get_seasonal_factor(product_name)
        if seasonal_factor > 1.1:
            trend = round((seasonal_factor - 1) * 100, 1)
        elif seasonal_factor < 0.9:
            trend = round((seasonal_factor - 1) * 100, 1)
        else:
            trend = 0.0  # Stable - no fake trend
        
        data_source_label = product_data.get('dataSource') or source or product_data.get('market') or 'Regional Reference'
        price_confidence = product_data.get('confidence', 'Medium')
        last_price_update = product_data.get('lastUpdated') or product_data.get('date') or datetime.now().strftime('%Y-%m-%d %H:%M:%S')
        result.append({
            'id': hash(product_name) % 10000,
            'name': product_name.title().replace('_', ' '),
            'category': product_data.get('category', 'Other'),
            'price': local_price,
            'unit': product_data.get('unit', 'quintal'),
            'trend': trend,
            'trending': abs(trend) > 5,
            'seasonalPeak': get_peak_season(product_name),
            'location': location_info['display'],
            'state': location_info['state'].title() if location_info['state'] != 'default' else 'India',
            'basePrice': base_price,
            'priceType': source,
            'market': product_data.get('market', 'Regional'),
            'dataSource': data_source_label,
            'confidence': price_confidence,
            'verified': product_data.get('verified', False),
            'lastUpdated': last_price_update
        })
    
    # Sort by category then name
    result.sort(key=lambda x: (x['category'], x['name']))
    
    # Limit results if requested
    if limit and limit > 0:
        result = result[:limit]
    
    overall_confidence = 'High' if live_data_used else 'Medium'
    payload = {
        'prices': result,
        'location': location_info,
        'lastUpdated': datetime.now().isoformat(),
        'lastSynced': datetime.now().isoformat(),
        'source': 'Agmarknet official data + MSP/FRP & regional multipliers',
        'dataSources': [
            'Agmarknet official feed (data.gov.in)',
            'MSP 2024-25 / FRP 2024-25 references',
            'Regional estimate fallback rates'
        ],
        'dataNote': 'Live Agmarknet prices are preferred; MSP/FRP rates maintain coverage when the live feed is empty.',
        'confidence': overall_confidence,
        'confidenceLegend': {
            'High': 'Verified live Agmarknet rates (confidence level high)',
            'Medium': 'Official MSP / FRP reference prices',
            'Low': 'Fallback regional estimate (used when official data is unavailable)'
        },
        'limit': limit,
    }
    _market_prices_cache[cache_key] = {'ts': datetime.now(), 'data': payload}
    return jsonify(payload)

def get_peak_season(product_name):
    """Get peak season for a product"""
    seasons = {
        'wheat': 'Winter (Rabi)', 'rice': 'Monsoon (Kharif)', 'corn': 'Monsoon',
        'tomatoes': 'Winter', 'potatoes': 'Winter', 'onions': 'Winter',
        'apples': 'Autumn', 'carrots': 'Winter', 'cotton': 'Autumn',
        'sugarcane': 'Winter', 'mustard': 'Winter', 'groundnut': 'Monsoon',
        'soybean': 'Monsoon', 'chickpea': 'Winter', 'lentils': 'Winter'
    }
    return seasons.get(product_name.lower(), 'Year-round')

@app.route('/api/market/price-history', methods=['GET'])
def get_market_price_history():
    """Get price history from database OR official MSP-based calculations"""
    months = request.args.get('months', 6, type=int)
    lat = request.args.get('lat', type=float)
    lon = request.args.get('lon', type=float)

    history_cache_key = f"{months}_{round(lat, 2) if lat else 'none'}_{round(lon, 2) if lon else 'none'}_{'fast' if FAST_MARKET_PRICES else 'live'}"
    cached = _market_history_cache.get(history_cache_key)
    if cached:
        age = (datetime.now() - cached['ts']).total_seconds()
        if age < _market_history_cache_ttl:
            return jsonify(cached['data'])
    
    # In fast mode, skip database and external lookups entirely
    if FAST_MARKET_PRICES:
        location_info = {'state': 'default'}
        result = []
        all_prices = {**BASE_MANDI_PRICES, **OFFICIAL_MSP_PRICES}
        for i in range(months - 1, -1, -1):
            date = datetime.now() - timedelta(days=i * 30)
            month_name = date.strftime('%b')
            month_num = date.month
            month_data = {'month': month_name}
            for product_name, product_data in all_prices.items():
                base = product_data['price']
                seasonal_var = 1.0
                if product_name.lower() in ['tomatoes', 'onions', 'potatoes', 'tomato', 'onion', 'potato']:
                    seasonal_var = 1 + 0.15 * math.sin((month_num - 3) * math.pi / 6)
                multiplier = REGIONAL_PRICE_MULTIPLIERS.get(location_info['state'].lower(), 1.0)
                historical_price = round(base * seasonal_var * multiplier, 0)
                month_data[product_name] = historical_price
            result.append(month_data)
        _market_history_cache[history_cache_key] = {'ts': datetime.now(), 'data': result}
        return jsonify(result)
    
    # Get location info
    location_info = {'state': 'default'}
    if lat and lon:
        location_info = get_location_from_coords(lat, lon)
    
    # First try to get actual price history from database
    db_history = PriceHistory.query.order_by(PriceHistory.recorded_at.desc()).limit(months * 20).all()
    
    if db_history and len(db_history) >= 10:
        # Use real database data
        result = []
        monthly_data = {}
        
        for record in db_history:
            month_key = record.recorded_at.strftime('%b')
            if month_key not in monthly_data:
                monthly_data[month_key] = {'month': month_key}
            
            product = Product.query.get(record.product_id)
            if product:
                product_name = product.name.lower()
                if product_name not in monthly_data[month_key]:
                    monthly_data[month_key][product_name] = float(record.price)
        
        result = list(monthly_data.values())[-months:]
        if result:
            return jsonify(result)
    
    # Fall back to MSP-based historical calculation
    result = []
    all_prices = {**BASE_MANDI_PRICES, **OFFICIAL_MSP_PRICES}
    
    for i in range(months - 1, -1, -1):
        date = datetime.now() - timedelta(days=i * 30)
        month_name = date.strftime('%b')
        month_num = date.month
        
        month_data = {'month': month_name}
        
        for product_name, product_data in all_prices.items():
            base = product_data['price']
            
            # Apply seasonal variation based on agricultural patterns
            seasonal_var = 1.0
            if product_name.lower() in ['tomatoes', 'onions', 'potatoes', 'tomato', 'onion', 'potato']:
                # Vegetables follow harvest cycles
                seasonal_var = 1 + 0.15 * math.sin((month_num - 3) * math.pi / 6)
            
            # Apply regional multiplier
            multiplier = REGIONAL_PRICE_MULTIPLIERS.get(location_info['state'].lower(), 1.0)
            
            historical_price = round(base * seasonal_var * multiplier, 0)
            month_data[product_name] = historical_price
        
        result.append(month_data)
    
    _market_history_cache[history_cache_key] = {'ts': datetime.now(), 'data': result}
    return jsonify(result)

# ==================== WEATHER ENDPOINTS ====================

@app.route('/api/weather/current', methods=['GET'])
@cache_response(max_age_seconds=600)  # Cache for 10 minutes
def get_current_weather():
    """Get current weather conditions"""
    lat = request.args.get('lat', type=float)
    lon = request.args.get('lon', type=float)
    
    # If coordinates provided, use default location otherwise
    location = {'lat': 11.0168, 'lon': 76.9558}
    if lat and lon:
        location = {'lat': lat, 'lon': lon}
    
    # Sample current weather data
    current_weather = {
        'temperature': 28,
        'condition': 'Partly Cloudy',
        'humidity': 72,
        'windSpeed': 14,
        'windDirection': 'NE',
        'pressure': 1013,
        'visibility': 10,
        'uvIndex': 6,
        'feelsLike': 30,
        'dewPoint': 22,
        'location': location,
        'lastUpdated': datetime.now().isoformat(),
    }
    
    return jsonify(current_weather)

@app.route('/api/weather/forecast', methods=['GET'])
@cache_response(max_age_seconds=1800)  # Cache for 30 minutes
def get_weather_forecast():
    """Get weather forecast for next 5 days"""
    lat = request.args.get('lat', type=float)
    lon = request.args.get('lon', type=float)
    
    # If coordinates provided, use default location otherwise
    location = {'lat': 11.0168, 'lon': 76.9558}
    if lat and lon:
        location = {'lat': lat, 'lon': lon}
    
    # Sample weather forecast data
    weather_data = {
        'forecast': [
            {
                'date': (datetime.now() + timedelta(days=1)).strftime('%Y-%m-%d'),
                'temp_max': 32,
                'temp_min': 24,
                'condition': 'Sunny',
                'humidity': 65,
                'precipitation': 0,
                'windSpeed': 12,
            },
            {
                'date': (datetime.now() + timedelta(days=2)).strftime('%Y-%m-%d'),
                'temp_max': 31,
                'temp_min': 23,
                'condition': 'Partly Cloudy',
                'humidity': 70,
                'precipitation': 2,
                'windSpeed': 15,
            },
            {
                'date': (datetime.now() + timedelta(days=3)).strftime('%Y-%m-%d'),
                'temp_max': 28,
                'temp_min': 22,
                'condition': 'Rainy',
                'humidity': 85,
                'precipitation': 15,
                'windSpeed': 20,
            },
            {
                'date': (datetime.now() + timedelta(days=4)).strftime('%Y-%m-%d'),
                'temp_max': 30,
                'temp_min': 23,
                'condition': 'Partly Cloudy',
                'humidity': 75,
                'precipitation': 5,
                'windSpeed': 14,
            },
            {
                'date': (datetime.now() + timedelta(days=5)).strftime('%Y-%m-%d'),
                'temp_max': 33,
                'temp_min': 25,
                'condition': 'Sunny',
                'humidity': 60,
                'precipitation': 0,
                'windSpeed': 10,
            },
        ],
        'location': location,
        'lastUpdated': datetime.now().isoformat(),
    }
    
    return jsonify(weather_data)

@app.route('/api/ai/crop-recommendations', methods=['GET'])
@login_required
def get_ai_crop_recommendations():
    """AI-powered crop recommendations based on user data, weather, and market"""
    lat = request.args.get('lat', type=float)
    lon = request.args.get('lon', type=float)
    
    # Get user's existing crops
    user_crops = []
    if current_user.role == 'farmer':
        crops = Crop.query.filter_by(farmer_id=current_user.id).all()
        user_crops = [c.crop_name.lower() for c in crops]
    
    # Get market data
    products = Product.query.all()
    trending_products = [p for p in products if p.trending]
    
    # Get season
    month = datetime.now().month
    if month in [12, 1, 2]:
        season = 'winter'
    elif month in [3, 4, 5]:
        season = 'spring'
    elif month in [6, 7, 8]:
        season = 'summer'
    else:
        season = 'fall'
    
    # Generate AI recommendations
    recommendations = []
    
    # Seasonal recommendations
    seasonal_crops = {
        'winter': [
            {'crop': 'Wheat', 'reason': 'Ideal growing conditions in cool weather. High market demand.', 'profitPotential': 'High'},
            {'crop': 'Mustard', 'reason': 'Low water requirement, good market prices.', 'profitPotential': 'Medium'},
            {'crop': 'Chickpea', 'reason': 'Nitrogen-fixing crop, good for soil health.', 'profitPotential': 'Medium'},
        ],
        'spring': [
            {'crop': 'Tomatoes', 'reason': 'High demand in summer markets, good profit margins.', 'profitPotential': 'High'},
            {'crop': 'Onions', 'reason': 'Storage capability, year-round demand.', 'profitPotential': 'Medium'},
            {'crop': 'Potatoes', 'reason': 'Consistent demand, good storage life.', 'profitPotential': 'Medium'},
        ],
        'summer': [
            {'crop': 'Rice', 'reason': 'Monsoon season ideal for paddy cultivation.', 'profitPotential': 'High'},
            {'crop': 'Corn', 'reason': 'Quick growing, multiple uses in market.', 'profitPotential': 'Medium'},
            {'crop': 'Cotton', 'reason': 'High value cash crop with good export potential.', 'profitPotential': 'High'},
        ],
        'fall': [
            {'crop': 'Carrots', 'reason': 'Cool weather improves sweetness, winter demand high.', 'profitPotential': 'Medium'},
            {'crop': 'Cabbage', 'reason': 'Hardy crop, good storage, consistent market.', 'profitPotential': 'Medium'},
            {'crop': 'Wheat', 'reason': 'Prepare for rabi season planting.', 'profitPotential': 'High'},
        ]
    }
    
    for idx, crop_rec in enumerate(seasonal_crops.get(season, [])):
        # Calculate confidence based on various factors
        confidence = 85 + (idx * -5)  # Base confidence decreases by rank
        
        # Boost confidence if not already growing this crop
        if crop_rec['crop'].lower() not in user_crops:
            confidence += 5
        
        # Boost if trending
        if any(p.name.lower() == crop_rec['crop'].lower() and p.trending for p in products):
            confidence += 5
            crop_rec['reason'] += ' Currently trending in market.'
        
        recommendations.append({
            'crop': crop_rec['crop'],
            'confidence': min(98, confidence),
            'reason': crop_rec['reason'],
            'profitPotential': crop_rec['profitPotential'],
            'season': season
        })
    
    # Log activity
    if current_user.is_authenticated:
        activity_data = {
            'action': 'view_ai_recommendations',
            'details': {'count': len(recommendations), 'season': season},
            'timestamp': datetime.now().isoformat()
        }
        save_user_activity(current_user.id, activity_data)
    
    return jsonify({
        'recommendations': recommendations[:3],
        'season': season,
        'generatedAt': datetime.now().isoformat()
    })

@app.route('/api/ai/market-analysis', methods=['GET'])
def get_ai_market_analysis():
    """AI-powered market analysis and price predictions"""
    products = Product.query.all()
    
    analysis = []
    for p in products:
        # Get price history
        history = PriceHistory.query.filter_by(product_id=p.id)\
            .order_by(PriceHistory.recorded_at.desc()).limit(30).all()
        
        if len(history) >= 2:
            prices = [float(h.price) for h in history]
            avg_price = sum(prices) / len(prices)
            current_price = float(p.current_price) if p.current_price else 0
            
            # Simple trend analysis
            if current_price > avg_price * 1.1:
                prediction = 'price_may_decrease'
                suggestion = f'{p.name} is above average price. Consider selling now.'
            elif current_price < avg_price * 0.9:
                prediction = 'price_may_increase'
                suggestion = f'{p.name} is below average. Good time to buy/hold.'
            else:
                prediction = 'stable'
                suggestion = f'{p.name} price is stable around average.'
            
            analysis.append({
                'product': p.name,
                'currentPrice': current_price,
                'averagePrice': round(avg_price, 2),
                'prediction': prediction,
                'suggestion': suggestion,
                'trending': p.trending
            })
    
    return jsonify({
        'analysis': analysis,
        'generatedAt': datetime.now().isoformat()
    })

@app.route('/api/ai/price-trends', methods=['GET'])
def get_price_trends():
    """
    Get price trend analysis and next-week predictions for crops
    Used by chatbot to answer future price questions with real data
    """
    try:
        from price_trend_service import get_price_trend_analyzer
        
        analyzer = get_price_trend_analyzer()
        
        # Get query parameters
        limit = request.args.get('limit', 5, type=int)
        crop_filter = request.args.get('crop', None)
        
        # Analyze all crops
        all_trends = analyzer.analyze_all_crops()
        
        # Filter by crop if specified
        if crop_filter:
            crop_filter_lower = crop_filter.lower()
            all_trends = [
                t for t in all_trends 
                if crop_filter_lower in t['crop'].lower()
            ]
        
        # Get top rising crops
        top_rising = analyzer.get_top_rising_crops(limit=limit)
        
        return jsonify({
            'status': 'success',
            'data': {
                'top_rising_crops': top_rising,
                'all_trends': all_trends[:limit] if not crop_filter else all_trends,
                'metadata': {
                    'generated_at': datetime.now().isoformat(),
                    'data_source': 'FarmPulse price history',
                    'analysis_period_days': 30,
                    'forecast_period': 'next 7 days',
                    'disclaimer': 'This is a trend-based estimate, not a guaranteed price.'
                }
            }
        }), 200
        
    except Exception as e:
        print(f"[ERROR] Price trends API: {e}")
        import traceback
        traceback.print_exc()
        return jsonify({
            'status': 'error',
            'message': 'Market data is currently unavailable',
            'error': str(e) if app.debug else None
        }), 500


# ==================== DISTRIBUTOR AI INSIGHTS ====================

@app.route('/api/ai/distributor/recommendations', methods=['GET'])
@login_required
@role_required('distributor', 'farmer')
def get_distributor_ai_recommendations():
    """AI-powered recommendations for distributors based on inventory, orders, and market data"""
    try:
        # Get distributor's inventory
        inventory = DistributorInventory.query.filter_by(distributor_id=current_user.id).all()
        
        # Get orders data
        orders = ConsumerOrder.query.filter_by(distributor_id=current_user.id).all()
        pending_orders = [o for o in orders if o.status in ('pending', 'processing')]
        completed_orders = [o for o in orders if o.status == 'delivered']
        
        # Get market products
        products = Product.query.all()
        trending_products = [p for p in products if p.trending]
        
        recommendations = []
        
        # 1. Low stock alerts & restock recommendations
        low_stock_items = [item for item in inventory if float(item.quantity) < 10]
        out_of_stock_items = [item for item in inventory if float(item.quantity) <= 0]
        
        if out_of_stock_items:
            for item in out_of_stock_items[:2]:
                recommendations.append({
                    'type': 'urgent',
                    'title': f'Restock {item.product_name} Immediately',
                    'description': f'{item.product_name} is out of stock. You may be losing sales. Check farmer marketplace for available supply.',
                    'priority': 'high',
                    'action': 'restock',
                    'product': item.product_name,
                    'confidence': 95,
                    'expectedBenefit': 'Prevent lost sales and maintain customer satisfaction'
                })
        
        if low_stock_items:
            for item in low_stock_items[:2]:
                if float(item.quantity) > 0:
                    recommendations.append({
                        'type': 'action',
                        'title': f'Low Stock Alert: {item.product_name}',
                        'description': f'Only {item.quantity} {item.unit} remaining. Based on order patterns, this may run out soon.',
                        'priority': 'high',
                        'action': 'restock',
                        'product': item.product_name,
                        'confidence': 88,
                        'expectedBenefit': 'Maintain uninterrupted supply chain'
                    })
        
        # 2. Trending product recommendations
        inventory_names = [item.product_name.lower() for item in inventory]
        for tp in trending_products[:3]:
            if tp.name.lower() not in inventory_names:
                recommendations.append({
                    'type': 'opportunity',
                    'title': f'Add Trending Product: {tp.name}',
                    'description': f'{tp.name} is currently trending in the market with high demand. Consider adding it to your inventory.',
                    'priority': 'medium',
                    'action': 'add_product',
                    'product': tp.name,
                    'confidence': 82,
                    'expectedBenefit': f'Tap into growing demand – current price ₹{float(tp.current_price) if tp.current_price else 0}/kg'
                })
        
        # 3. Pricing optimization
        for item in inventory[:5]:
            product = Product.query.filter(Product.name.ilike(f'%{item.product_name}%')).first()
            if product and product.current_price:
                market_price = float(product.current_price)
                selling_price = float(item.selling_price_per_kg) if item.selling_price_per_kg else 0
                if selling_price > 0 and selling_price > market_price * 1.3:
                    recommendations.append({
                        'type': 'tip',
                        'title': f'Review Pricing: {item.product_name}',
                        'description': f'Your price (₹{selling_price}/kg) is significantly above market rate (₹{market_price}/kg). Consider adjusting for better sales.',
                        'priority': 'medium',
                        'action': 'adjust_price',
                        'product': item.product_name,
                        'confidence': 78,
                        'expectedBenefit': 'Competitive pricing can increase order volume by 15-25%'
                    })
                elif selling_price > 0 and selling_price < market_price * 0.8:
                    recommendations.append({
                        'type': 'tip',
                        'title': f'Price Opportunity: {item.product_name}',
                        'description': f'Your price (₹{selling_price}/kg) is below market rate (₹{market_price}/kg). You can increase margins.',
                        'priority': 'low',
                        'action': 'adjust_price',
                        'product': item.product_name,
                        'confidence': 75,
                        'expectedBenefit': 'Increase profit margins without losing customers'
                    })
        
        # 4. Order management recommendations
        if len(pending_orders) > 5:
            recommendations.append({
                'type': 'action',
                'title': 'Process Pending Orders',
                'description': f'You have {len(pending_orders)} pending orders. Timely processing improves customer satisfaction ratings.',
                'priority': 'high',
                'action': 'process_orders',
                'product': None,
                'confidence': 92,
                'expectedBenefit': 'Higher customer satisfaction and repeat orders'
            })
        
        # 5. Diversification recommendation
        if len(inventory) < 5:
            recommendations.append({
                'type': 'opportunity',
                'title': 'Diversify Your Product Range',
                'description': f'You currently stock {len(inventory)} products. Expanding variety attracts more customers.',
                'priority': 'medium',
                'action': 'diversify',
                'product': None,
                'confidence': 76,
                'expectedBenefit': 'Broader product range can increase customer base by 20-30%'
            })
        
        # If no data-driven recommendations, provide general ones
        if not recommendations:
            recommendations = [
                {
                    'type': 'tip',
                    'title': 'Build Your Inventory',
                    'description': 'Start by adding products from the Farmer Marketplace to build your inventory and attract customers.',
                    'priority': 'high',
                    'action': 'add_product',
                    'product': None,
                    'confidence': 90,
                    'expectedBenefit': 'Essential first step to start getting orders'
                },
                {
                    'type': 'opportunity',
                    'title': 'Explore Trending Products',
                    'description': 'Check the marketplace for trending products that are in high demand right now.',
                    'priority': 'medium',
                    'action': 'explore',
                    'product': None,
                    'confidence': 85,
                    'expectedBenefit': 'Stock trending items for higher sales potential'
                },
                {
                    'type': 'tip',
                    'title': 'Set Competitive Prices',
                    'description': 'Research market prices and set competitive selling prices to attract consumers.',
                    'priority': 'medium',
                    'action': 'pricing',
                    'product': None,
                    'confidence': 80,
                    'expectedBenefit': 'Right pricing increases order volume and profit margins'
                }
            ]
        
        # Sort by priority
        priority_order = {'high': 0, 'medium': 1, 'low': 2}
        recommendations.sort(key=lambda r: priority_order.get(r['priority'], 3))
        
        return jsonify({
            'status': 'success',
            'data': {
                'recommendations': recommendations[:8],
                'summary': {
                    'total_inventory_items': len(inventory),
                    'low_stock_count': len(low_stock_items),
                    'out_of_stock_count': len(out_of_stock_items),
                    'pending_orders': len(pending_orders),
                    'completed_orders': len(completed_orders),
                    'trending_opportunities': len([tp for tp in trending_products if tp.name.lower() not in inventory_names])
                },
                'generatedAt': datetime.now().isoformat(),
                'source': 'FarmPulse AI Engine'
            }
        }), 200
        
    except Exception as e:
        print(f"[ERROR] Distributor AI recommendations: {e}")
        import traceback
        traceback.print_exc()
        return jsonify({
            'status': 'error',
            'message': 'Failed to generate recommendations',
            'data': {'recommendations': [], 'summary': {}}
        }), 500


@app.route('/api/ai/distributor/insights', methods=['GET'])
@login_required
@role_required('distributor', 'farmer')
def get_distributor_ai_insights():
    """AI-powered business insights for distributors"""
    try:
        # Get inventory data
        inventory = DistributorInventory.query.filter_by(distributor_id=current_user.id).all()
        
        # Get orders
        orders = ConsumerOrder.query.filter_by(distributor_id=current_user.id).all()
        
        # Get market data
        products = Product.query.all()
        
        insights = []
        
        # Inventory insights
        total_value = sum(float(item.quantity) * float(item.selling_price_per_kg or 0) for item in inventory)
        total_cost = sum(float(item.quantity) * float(item.cost_per_kg or 0) for item in inventory)
        potential_profit = total_value - total_cost
        
        if total_value > 0:
            insights.append({
                'category': 'Inventory Value',
                'title': 'Stock Portfolio Summary',
                'description': f'Total inventory value: ₹{total_value:,.0f}. Potential profit margin: ₹{potential_profit:,.0f} ({(potential_profit/total_value*100):.1f}% margin).',
                'impact': 'High',
                'icon': 'package',
                'metric': f'₹{total_value:,.0f}'
            })
        
        # Order insights
        total_orders = len(orders)
        if total_orders > 0:
            delivered = len([o for o in orders if o.status == 'delivered'])
            cancelled = len([o for o in orders if o.status in ('cancelled', 'rejected')])
            fulfillment_rate = (delivered / total_orders * 100) if total_orders > 0 else 0
            
            insights.append({
                'category': 'Order Performance',
                'title': 'Order Fulfillment Rate',
                'description': f'{fulfillment_rate:.0f}% of orders fulfilled successfully. {delivered} delivered out of {total_orders} total orders.',
                'impact': 'High' if fulfillment_rate >= 80 else 'Medium',
                'icon': 'truck',
                'metric': f'{fulfillment_rate:.0f}%'
            })
            
            if cancelled > 0:
                insights.append({
                    'category': 'Order Issues',
                    'title': 'Cancellation Analysis',
                    'description': f'{cancelled} orders were cancelled/rejected ({(cancelled/total_orders*100):.0f}%). Reducing cancellations can improve revenue.',
                    'impact': 'Medium',
                    'icon': 'alert',
                    'metric': f'{cancelled} cancelled'
                })
        
        # Market position insights
        if inventory:
            categories = set(item.category for item in inventory if item.category)
            insights.append({
                'category': 'Market Position',
                'title': 'Product Diversity Score',
                'description': f'You stock {len(inventory)} products across {len(categories)} categories. Broader range increases customer reach.',
                'impact': 'Medium',
                'icon': 'grid',
                'metric': f'{len(categories)} categories'
            })
        
        # Price competitiveness insight
        competitive_count = 0
        total_compared = 0
        for item in inventory:
            product = Product.query.filter(Product.name.ilike(f'%{item.product_name}%')).first()
            if product and product.current_price and item.selling_price_per_kg:
                total_compared += 1
                if float(item.selling_price_per_kg) <= float(product.current_price) * 1.15:
                    competitive_count += 1
        
        if total_compared > 0:
            competitiveness = (competitive_count / total_compared * 100)
            insights.append({
                'category': 'Pricing',
                'title': 'Price Competitiveness',
                'description': f'{competitiveness:.0f}% of your products are competitively priced vs market rates. {"Excellent pricing strategy!" if competitiveness >= 80 else "Consider reviewing prices for better competitiveness."}',
                'impact': 'High' if competitiveness >= 80 else 'Medium',
                'icon': 'dollar',
                'metric': f'{competitiveness:.0f}%'
            })
        
        # Seasonal insight
        month = datetime.now().month
        if month in [10, 11, 12]:
            season_tip = 'Festival season ahead! Stock up on high-demand items like fruits, vegetables, and specialty products.'
        elif month in [3, 4, 5]:
            season_tip = 'Summer approaching. Increase stock of perishables and ensure proper cold storage.'
        elif month in [6, 7, 8]:
            season_tip = 'Monsoon season. Focus on non-perishable grains and pulses with longer shelf life.'
        else:
            season_tip = 'Winter season. Root vegetables and leafy greens are in high demand.'
        
        insights.append({
            'category': 'Seasonal Trend',
            'title': 'Seasonal Strategy',
            'description': season_tip,
            'impact': 'Medium',
            'icon': 'calendar',
            'metric': 'Seasonal'
        })
        
        # If no data-driven insights, provide general ones
        if len(insights) <= 1:
            insights.extend([
                {
                    'category': 'Getting Started',
                    'title': 'Build Your Business',
                    'description': 'Add products to your inventory from the marketplace to start receiving consumer orders.',
                    'impact': 'High',
                    'icon': 'rocket',
                    'metric': 'Start Now'
                },
                {
                    'category': 'Market Opportunity',
                    'title': 'High Demand Products',
                    'description': 'Vegetables like Tomatoes, Onions, and Potatoes have consistent year-round demand.',
                    'impact': 'Medium',
                    'icon': 'trending',
                    'metric': 'Trending'
                },
                {
                    'category': 'Business Tip',
                    'title': 'Customer Retention',
                    'description': 'Maintaining consistent stock and competitive prices leads to repeat customers and steady revenue.',
                    'impact': 'Medium',
                    'icon': 'users',
                    'metric': 'Growth'
                }
            ])
        
        return jsonify({
            'status': 'success',
            'data': {
                'insights': insights,
                'generatedAt': datetime.now().isoformat(),
                'source': 'FarmPulse Analytics'
            }
        }), 200
        
    except Exception as e:
        print(f"[ERROR] Distributor AI insights: {e}")
        import traceback
        traceback.print_exc()
        return jsonify({
            'status': 'error',
            'message': 'Failed to generate insights',
            'data': {'insights': []}
        }), 500


@app.route('/api/distributor/stats', methods=['GET'])
@login_required
@role_required('distributor', 'farmer')
def get_distributor_stats():
    """Get real distributor stats from distributor_inventory and consumer_orders"""
    # Use DistributorInventory (real data) instead of old Inventory table
    inventory = DistributorInventory.query.filter_by(distributor_id=current_user.id).all()
    
    # Calculate stats
    total_items = len(inventory)
    total_quantity = sum(float(i.quantity or 0) for i in inventory)
    low_stock = len([i for i in inventory if float(i.quantity or 0) > 0 and float(i.quantity or 0) <= 5])
    out_of_stock = len([i for i in inventory if i.status == 'out_of_stock' or float(i.quantity or 0) == 0])
    
    # Calculate stock value from real inventory
    total_value = 0
    for inv in inventory:
        total_value += float(inv.quantity or 0) * float(inv.selling_price_per_kg or 0)
    
    # Use ConsumerOrder (real data) instead of old Order table
    orders = ConsumerOrder.query.filter_by(distributor_id=current_user.id).all()
    pending_orders = len([o for o in orders if o.status in ('pending', 'accepted')])
    processing_orders = len([o for o in orders if o.status in ('confirmed', 'processing')])
    
    return jsonify({
        'totalItems': total_items,
        'totalQuantity': round(total_quantity, 1),
        'totalValue': round(total_value, 2),
        'lowStock': low_stock,
        'outOfStock': out_of_stock,
        'pendingOrders': pending_orders,
        'processingOrders': processing_orders,
        'totalOrders': len(orders),
        'inventory': [{
            'id': i.id,
            'productId': i.id,
            'product': i.product_name,
            'quantity': round(float(i.quantity or 0), 1),
            'status': i.status or 'available',
            'price': float(i.selling_price_per_kg) if i.selling_price_per_kg else 0
        } for i in inventory]
    })

@app.route('/api/distributor/analytics', methods=['GET'])
@login_required
@role_required('distributor', 'farmer')
def get_distributor_analytics():
    """Get comprehensive analytics data for distributor dashboard"""
    distributor_id = current_user.id

    # Get inventory data
    inventory = DistributorInventory.query.filter_by(distributor_id=distributor_id).all()
    active_products = len([i for i in inventory if i.status == 'available' and float(i.quantity or 0) > 0])
    inventory_value = sum(float(i.quantity or 0) * float(i.cost_per_kg or 0) for i in inventory)

    # Get consumer orders (sales)
    consumer_orders = ConsumerOrder.query.filter_by(distributor_id=distributor_id).all()
    
    # Orders with completed statuses count as sales
    completed_statuses = ['accepted', 'confirmed', 'completed', 'delivered', 'paid']
    completed_consumer_orders = [o for o in consumer_orders if o.status in completed_statuses]
    pending_consumer_orders = [o for o in consumer_orders if o.status == 'pending']

    # Calculate total sales (quantity * price_per_kg)
    total_sales = sum(float(o.quantity or 0) * float(o.price_per_kg or 0) for o in completed_consumer_orders)

    # Get farmer orders (purchases) - from marketplace_orders if distributor bought from farmers
    from sqlalchemy import text
    farmer_orders = []
    try:
        result = db.session.execute(text(
            "SELECT * FROM distributor_orders WHERE distributor_id = :did"
        ), {'did': distributor_id})
        farmer_orders = result.fetchall()
    except Exception:
        pass

    completed_farmer_orders = [o for o in farmer_orders if o.status in completed_statuses] if farmer_orders else []
    pending_farmer_orders = [o for o in farmer_orders if o.status == 'pending'] if farmer_orders else []
    total_purchases = sum(float(o.total_price or 0) for o in completed_farmer_orders)

    # Calculate profit
    total_profit = total_sales - total_purchases
    profit_margin = (total_profit / total_sales * 100) if total_sales > 0 else 0

    # Top products by revenue
    product_sales = {}
    for order in completed_consumer_orders:
        inv_item = order.inventory_item
        if inv_item:
            name = inv_item.product_name
            if name not in product_sales:
                product_sales[name] = {'product_name': name, 'total_sold': 0, 'revenue': 0}
            product_sales[name]['total_sold'] += float(order.quantity or 0)
            product_sales[name]['revenue'] += float(order.quantity or 0) * float(order.price_per_kg or 0)
    
    top_products = sorted(product_sales.values(), key=lambda x: x['revenue'], reverse=True)[:5]

    # Recent sales
    recent_sales = []
    recent_completed = sorted(completed_consumer_orders, key=lambda o: o.created_at or '', reverse=True)[:5]
    for order in recent_completed:
        inv_item = order.inventory_item
        recent_sales.append({
            'product_name': inv_item.product_name if inv_item else 'Unknown',
            'quantity': float(order.quantity or 0),
            'total_price': float(order.quantity or 0) * float(order.price_per_kg or 0),
            'created_at': order.created_at.isoformat() if order.created_at else None
        })

    return jsonify({
        'totalSales': round(total_sales, 2),
        'totalPurchases': round(total_purchases, 2),
        'totalProfit': round(total_profit, 2),
        'profitMargin': round(profit_margin, 1),
        'activeProducts': active_products,
        'pendingConsumerOrders': len(pending_consumer_orders),
        'acceptedConsumerOrders': len(completed_consumer_orders),
        'pendingFarmerOrders': len(pending_farmer_orders),
        'acceptedFarmerOrders': len(completed_farmer_orders),
        'inventoryValue': round(inventory_value, 2),
        'topProducts': top_products,
        'recentSales': recent_sales
    })

@app.route('/api/consumer/stats', methods=['GET'])
@login_required
@role_required('consumer')
def get_consumer_stats():
    """Get real consumer stats from consumer_orders table"""
    # Use ConsumerOrder (real data) instead of old Order table
    orders = ConsumerOrder.query.filter_by(consumer_id=current_user.id).all()
    
    # Calculate stats
    total_orders = len(orders)
    pending_orders = len([o for o in orders if o.status in ['pending', 'accepted', 'confirmed']])
    delivered_orders = len([o for o in orders if o.status == 'completed'])
    
    # Calculate total spent (quantity * price_per_kg)
    total_spent = sum(float(o.quantity or 0) * float(o.price_per_kg or 0) for o in orders)
    
    # Get user preferences
    user_folder = get_user_folder(current_user.id)
    consumer_data_file = os.path.join(user_folder, 'profile', 'consumer_data.json')
    
    consumer_data = {}
    if os.path.exists(consumer_data_file):
        with open(consumer_data_file, 'r') as f:
            consumer_data = json.load(f)
    
    return jsonify({
        'totalOrders': total_orders,
        'pendingOrders': pending_orders,
        'deliveredOrders': delivered_orders,
        'totalSpent': round(total_spent, 2),
        'savedAddresses': consumer_data.get('savedAddresses', []),
        'favoriteProducts': consumer_data.get('wishlist', []),
        'orders': [{
            'id': o.id,
            'productId': o.inventory_id,
            'product': o.inventory_item.product_name if o.inventory_item else 'Unknown',
            'quantity': float(o.quantity),
            'totalPrice': round(float(o.quantity or 0) * float(o.price_per_kg or 0), 2),
            'status': o.status,
            'createdAt': o.created_at.isoformat() if o.created_at else None
        } for o in orders[-10:]]  # Last 10 orders
    })

@app.route('/api/consumer/distributor-products', methods=['GET'])
@login_required
@role_required('consumer')
def get_distributor_products_for_consumer():
    """Get all available products from distributors AND farmers for consumers to purchase"""
    try:
        # Get all available products from distributor inventory (includes both farmer and distributor sellers)
        products = DistributorInventory.query.filter_by(status='available').all()
        
        # Get seller names and determine seller type
        result = []
        for product in products:
            seller = User.query.get(product.distributor_id)
            seller_type = seller.role if seller else 'distributor'
            seller_label = 'Farmer' if seller_type == 'farmer' else 'Distributor'
            result.append({
                'id': product.id,
                'productName': product.product_name,
                'category': product.category,
                'quantity': float(product.quantity),
                'unit': product.unit,
                'sellingPricePerKg': float(product.selling_price_per_kg),
                'status': product.status,
                'distributorId': product.distributor_id,
                'distributorName': seller.name if seller else 'Unknown Seller',
                'sellerType': seller_type,
                'sellerLabel': seller_label,
            })
        
        return jsonify(result)
    except Exception as e:
        return jsonify({'message': f'Failed to fetch products: {str(e)}'}), 500

# Test endpoint without auth for debugging
@app.route('/api/test/distributor-products', methods=['GET'])
def test_get_distributor_products():
    """Test endpoint to verify products are accessible"""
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
                'status': product.status,
                'distributorId': product.distributor_id,
                'distributorName': distributor.name if distributor else 'Unknown Distributor'
            })
        return jsonify({'count': len(result), 'products': result})
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/consumer/order/<int:order_id>/estimate-delivery-fee', methods=['POST'])
@login_required
@role_required('consumer')
def estimate_delivery_fee(order_id):
    """Calculate delivery fee based on consumer's delivery coords and distributor's pickup coords.
    ₹20 base (up to 3 km) + ₹7 per extra km.
    Also stores the calculated fee on the order for later use in payment.
    """
    try:
        data = request.get_json() or {}
        delivery_lat = data.get('deliveryLat')
        delivery_lng = data.get('deliveryLng')

        order = ConsumerOrder.query.get(order_id)
        if not order:
            return jsonify({'message': 'Order not found'}), 404
        if order.consumer_id != current_user.id:
            return jsonify({'message': 'Unauthorized'}), 403

        # Get distributor GPS (prefer location_lat from profile map)
        distributor = User.query.get(order.distributor_id)
        pickup_lat, pickup_lng = get_seller_pickup_coords(distributor)

        # Consumer GPS: prefer provided, fallback to profile
        consumer = User.query.get(order.consumer_id)
        if delivery_lat is None or delivery_lng is None:
            if consumer:
                delivery_lat = float(consumer.delivery_lat) if consumer.delivery_lat else (float(consumer.location_lat) if consumer.location_lat else None)
                delivery_lng = float(consumer.delivery_lng) if consumer.delivery_lng else (float(consumer.location_lng) if consumer.location_lng else None)

        dist = None
        if pickup_lat and pickup_lng and delivery_lat and delivery_lng:
            dist = round(haversine_distance(pickup_lat, pickup_lng, float(delivery_lat), float(delivery_lng)), 2)

        fee = calculate_delivery_fee(dist)

        # Store on the order so payment endpoints can use it
        order.delivery_fee = fee
        db.session.commit()

        product_total = float(order.quantity * order.price_per_kg)

        app.logger.info(f"[DELIVERY FEE] Order #{order_id}: distance={dist} km, fee=₹{fee}, product=₹{product_total}")

        return jsonify({
            'deliveryFee': fee,
            'distanceKm': dist,
            'productTotal': product_total,
            'grandTotal': product_total + fee,
        }), 200

    except Exception as e:
        db.session.rollback()
        app.logger.error(f"[DELIVERY FEE] Error: {str(e)}")
        return jsonify({'message': f'Failed to estimate delivery fee: {str(e)}'}), 500


@app.route('/api/consumer/place-order', methods=['POST'])
@login_required
@role_required('consumer')
def place_consumer_order():
    """Consumer places an order for a product from distributor inventory"""
    try:
        data = request.get_json()
        inventory_id = data.get('inventoryId')
        quantity = data.get('quantity')
        message = data.get('message', '')
        
        if not inventory_id or not quantity:
            return jsonify({'message': 'Inventory ID and quantity are required'}), 400
        
        quantity = Decimal(str(quantity))
        if quantity <= 0:
            return jsonify({'message': 'Quantity must be greater than 0'}), 400
        
        # Consumer can order a maximum of 5 kg
        if quantity > 5:
            return jsonify({'message': 'Consumers can order a maximum of 5 kg per order'}), 400
        
        # Get the inventory item
        inventory_item = DistributorInventory.query.get(inventory_id)
        if not inventory_item:
            return jsonify({'message': 'Product not found'}), 404
        
        if inventory_item.status != 'available':
            return jsonify({'message': 'Product is not available'}), 400
        
        if inventory_item.quantity < quantity:
            return jsonify({'message': f'Only {inventory_item.quantity} {inventory_item.unit} available'}), 400
        
        # Determine seller type from the inventory owner's role
        seller = User.query.get(inventory_item.distributor_id)
        seller_type = seller.role if seller else 'distributor'
        
        # Create the consumer order
        order = ConsumerOrder(
            inventory_id=inventory_id,
            consumer_id=current_user.id,
            distributor_id=inventory_item.distributor_id,
            seller_type=seller_type,
            quantity=quantity,
            price_per_kg=inventory_item.selling_price_per_kg,
            status='pending',
            message=message
        )
        
        db.session.add(order)
        db.session.commit()
        
        total_price = float(quantity * inventory_item.selling_price_per_kg)
        
        return jsonify({
            'message': 'Order placed successfully',
            'orderId': order.id,
            'totalPrice': total_price,
            'status': 'pending'
        }), 201
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'message': f'Failed to place order: {str(e)}'}), 500

@app.route('/api/consumer/my-orders', methods=['GET'])
@login_required
@role_required('consumer')
def get_consumer_my_orders():
    """Get orders placed by the current consumer.
    Includes both ConsumerOrders (accepted/confirmed/completed) and
    pending MarketplaceOrders (waiting for farmer acceptance) so the
    consumer can track the full lifecycle of every order they placed.
    """
    try:
        orders = ConsumerOrder.query.filter_by(consumer_id=current_user.id).order_by(ConsumerOrder.created_at.desc()).all()
        
        orders_list = []
        for order in orders:
            order_dict = order.to_dict()
            # Add inventory and distributor details
            inventory_item = order.inventory_item
            order_dict['productName'] = inventory_item.product_name
            order_dict['category'] = inventory_item.category
            order_dict['unit'] = inventory_item.unit
            order_dict['totalPrice'] = float(order.quantity * order.price_per_kg)

            # Calculate delivery fee from profiles if not yet set
            current_fee = float(order.delivery_fee) if order.delivery_fee is not None else 0
            if current_fee == 0:
                distributor = order.distributor
                consumer = order.consumer
                pickup_lat, pickup_lng = get_seller_pickup_coords(distributor)
                drop_lat, drop_lng = get_buyer_delivery_coords(consumer)
                dist = None
                if pickup_lat and pickup_lng and drop_lat and drop_lng:
                    dist = round(haversine_distance(pickup_lat, pickup_lng, drop_lat, drop_lng), 2)
                current_fee = float(calculate_delivery_fee(dist))
                # Save it to the order so it persists for payment
                order.delivery_fee = current_fee
                db.session.commit()

            order_dict['deliveryFee'] = current_fee
            order_dict['grandTotal'] = order_dict['totalPrice'] + current_fee
            
            # Add seller details (can be distributor or farmer)
            seller = order.distributor
            seller_type = order.seller_type or (seller.role if seller else 'distributor')
            order_dict['distributorName'] = seller.name
            order_dict['distributorPhone'] = seller.phone
            order_dict['distributorLocation'] = seller.location
            order_dict['distributorUpiId'] = seller.upi_id or None
            order_dict['sellerType'] = seller_type
            order_dict['sellerLabel'] = 'Farmer' if seller_type == 'farmer' else 'Distributor'
            
            orders_list.append(order_dict)

        # ---- Also include MarketplaceOrders placed by this consumer ----
        # These are orders placed through the Farmer Marketplace that have
        # not yet been accepted (pending) or were rejected.  Once accepted
        # by the farmer, a ConsumerOrder is created (handled above).
        # We include them so the consumer can see their order status from
        # the moment they place it, not only after the farmer accepts.
        marketplace_orders = MarketplaceOrder.query.filter_by(
            buyer_id=current_user.id,
            buyer_role='consumer'
        ).filter(
            MarketplaceOrder.status.in_(['pending', 'rejected'])
        ).order_by(MarketplaceOrder.created_at.desc()).all()

        for mo in marketplace_orders:
            listing = mo.listing
            farmer = User.query.get(listing.farmer_id) if listing else None
            total_price = float(mo.quantity * mo.price_per_kg)
            orders_list.append({
                'id': f'mp_{mo.id}',           # prefix to distinguish from ConsumerOrder ids
                'marketplaceOrderId': mo.id,    # real marketplace order id
                'isMarketplaceOrder': True,     # flag for frontend
                'inventoryId': None,
                'consumerId': mo.buyer_id,
                'distributorId': listing.farmer_id if listing else None,
                'quantity': float(mo.quantity),
                'pricePerKg': float(mo.price_per_kg),
                'status': mo.status,            # 'pending' or 'rejected'
                'message': mo.message,
                'createdAt': mo.created_at.isoformat() if mo.created_at else None,
                'paymentStatus': 'awaiting_acceptance' if mo.status == 'pending' else 'cancelled',
                'paymentId': None,
                'paymentMethod': None,
                'paymentTimestamp': None,
                'deliveryAddress': None,
                'pickupAddress': None,
                'deliveryFee': 0,
                'sellerType': 'farmer',
                'productName': listing.product_name if listing else 'Product',
                'category': listing.category if listing else '',
                'unit': listing.unit if listing else 'kg',
                'totalPrice': total_price,
                'grandTotal': total_price,
                'distributorName': farmer.name if farmer else 'Farmer',
                'distributorPhone': farmer.phone if farmer else None,
                'distributorLocation': farmer.location if farmer else None,
                'distributorUpiId': farmer.upi_id if farmer else None,
                'sellerLabel': 'Farmer',
            })

        # Sort all orders by createdAt descending
        orders_list.sort(key=lambda o: o.get('createdAt') or '', reverse=True)
        
        return jsonify({'orders': orders_list}), 200
        
    except Exception as e:
        app.logger.error(f"[MY-ORDERS] Error: {str(e)}")
        return jsonify({'message': f'Failed to fetch orders: {str(e)}'}), 500


@app.route('/api/consumer/payment/upi-pay', methods=['POST'])
@login_required
@role_required('consumer')
def upi_direct_pay():
    """Generate UPI payment link for direct payment to seller's UPI ID.
    Returns a UPI deep link that opens the user's UPI app (GPay, PhonePe, Paytm, etc.)
    with the seller's UPI ID and amount pre-filled.
    """
    try:
        data = request.get_json()
        order_id = data.get('orderId')

        if not order_id:
            return jsonify({'message': 'Order ID is required'}), 400

        order = ConsumerOrder.query.get(order_id)
        if not order:
            return jsonify({'message': 'Order not found'}), 404

        if order.consumer_id != current_user.id:
            return jsonify({'message': 'You can only pay for your own orders'}), 403

        if order.status != 'accepted':
            return jsonify({'message': 'Order must be accepted before payment'}), 400

        if order.payment_status == 'paid':
            return jsonify({'message': 'Order is already paid'}), 400

        # Get distributor's UPI ID
        distributor = User.query.get(order.distributor_id)
        if not distributor or not distributor.upi_id:
            return jsonify({'message': 'Seller has not set up their UPI ID yet. Please contact them.'}), 400

        # Refresh order to ensure we read the latest delivery_fee from DB
        db.session.refresh(order)

        total_price = float(order.quantity * order.price_per_kg)
        delivery_fee = float(order.delivery_fee) if order.delivery_fee is not None and float(order.delivery_fee) > 0 else 0

        # If delivery fee is still 0, calculate it now
        if delivery_fee == 0:
            consumer = User.query.get(order.consumer_id)
            pickup_lat, pickup_lng = get_seller_pickup_coords(distributor)
            drop_lat, drop_lng = get_buyer_delivery_coords(consumer)
            dist = None
            if pickup_lat and pickup_lng and drop_lat and drop_lng:
                dist = round(haversine_distance(pickup_lat, pickup_lng, drop_lat, drop_lng), 2)
            delivery_fee = float(calculate_delivery_fee(dist))
            order.delivery_fee = delivery_fee
            db.session.commit()
            app.logger.info(f"[UPI Direct] Calculated delivery fee on-the-fly for order #{order.id}: dist={dist}, fee=₹{delivery_fee}")

        grand_total = total_price + delivery_fee
        product_name = order.inventory_item.product_name if order.inventory_item else 'Product'
        transaction_note = f'FarmPulse Order #{order.id} - {product_name}'

        # Build UPI deep link (works with all UPI apps)
        import urllib.parse
        upi_params = urllib.parse.urlencode({
            'pa': distributor.upi_id,          # Payee UPI address
            'pn': distributor.name,             # Payee name
            'am': f'{grand_total:.2f}',         # Amount (product + delivery)
            'cu': 'INR',                        # Currency
            'tn': transaction_note,             # Transaction note
            'tr': f'FP{order.id}',              # Transaction reference
        })
        upi_link = f'upi://pay?{upi_params}'

        app.logger.info(f"[UPI Direct] Generated payment link for order #{order.id}: {distributor.upi_id}, Product=Rs.{total_price}, Delivery=Rs.{delivery_fee}, Total=Rs.{grand_total}")

        return jsonify({
            'upiLink': upi_link,
            'upiId': distributor.upi_id,
            'sellerName': distributor.name,
            'amount': grand_total,
            'productTotal': total_price,
            'deliveryFee': delivery_fee,
            'orderId': order.id,
            'productName': product_name,
            'transactionRef': f'FP{order.id}',
        }), 200

    except Exception as e:
        app.logger.error(f"[UPI Direct] Error: {str(e)}")
        return jsonify({'message': f'Failed to generate UPI link: {str(e)}'}), 500


@app.route('/api/consumer/payment/upi-confirm', methods=['POST'])
@login_required
@role_required('consumer')
def upi_confirm_payment():
    """Consumer confirms they have completed UPI payment.
    In a direct UPI flow, we trust the consumer's confirmation but
    the seller can verify from their UPI app/bank statement.
    The transaction reference FP{order_id} helps both parties match payments.
    """
    try:
        data = request.get_json()
        order_id = data.get('orderId')
        upi_transaction_id = data.get('upiTransactionId', '')  # Optional: UTR/transaction ID from UPI app

        if not order_id:
            return jsonify({'message': 'Order ID is required'}), 400

        order = ConsumerOrder.query.get(order_id)
        if not order:
            return jsonify({'message': 'Order not found'}), 404

        if order.consumer_id != current_user.id:
            return jsonify({'message': 'You can only confirm your own orders'}), 403

        if order.payment_status == 'paid':
            return jsonify({'message': 'Order is already marked as paid'}), 400

        # Mark as paid and auto-confirm using profile locations
        order.payment_status = 'paid'
        order.payment_id = upi_transaction_id or f'UPI_DIRECT_{order.id}_{int(datetime.now().timestamp())}'
        order.payment_method = 'upi_direct'
        order.payment_timestamp = datetime.now(timezone.utc)

        # Use delivery address from request if provided, otherwise fall back to profile
        req_delivery_address = data.get('deliveryAddress', '').strip()
        req_delivery_lat = data.get('deliveryLat')
        req_delivery_lng = data.get('deliveryLng')

        consumer = User.query.get(order.consumer_id)
        distributor = User.query.get(order.distributor_id)
        order.delivery_address = req_delivery_address or consumer.delivery_address or consumer.location or 'Not set'
        order.pickup_address = distributor.pickup_address or distributor.location or 'Not set'

        # Ensure delivery fee is set on the order (may have been estimated earlier)
        if not order.delivery_fee or float(order.delivery_fee) == 0:
            pickup_lat_val, pickup_lng_val = get_seller_pickup_coords(distributor)
            drop_lat_val = float(req_delivery_lat) if req_delivery_lat else get_buyer_delivery_coords(consumer)[0]
            drop_lng_val = float(req_delivery_lng) if req_delivery_lng else get_buyer_delivery_coords(consumer)[1]
            dist = None
            if pickup_lat_val and pickup_lng_val and drop_lat_val and drop_lng_val:
                dist = round(haversine_distance(pickup_lat_val, pickup_lng_val, drop_lat_val, drop_lng_val), 2)
            order.delivery_fee = calculate_delivery_fee(dist)

        # Auto-confirm the order
        order.status = 'confirmed'
        db.session.commit()

        # Auto-create delivery task with GPS coordinates from profiles
        task_info = None
        try:
            task = create_delivery_task_for_order(order)
            # Set GPS coordinates: prefer request values, then profile
            task.dropoff_lat = float(req_delivery_lat) if req_delivery_lat else get_buyer_delivery_coords(consumer)[0]
            task.dropoff_lng = float(req_delivery_lng) if req_delivery_lng else get_buyer_delivery_coords(consumer)[1]
            p_lat, p_lng = get_seller_pickup_coords(distributor)
            task.pickup_lat = p_lat
            task.pickup_lng = p_lng
            db.session.commit()
            task_info = {'taskId': task.id}
            app.logger.info(f"[UPI Direct] Delivery task #{task.id} created for order #{order_id}")
        except Exception as task_err:
            app.logger.warning(f"[UPI Direct] Failed to create delivery task for order #{order_id}: {task_err}")

        app.logger.info(f"[UPI Direct] Order #{order_id} paid & confirmed. UTR: {order.payment_id}")

        return jsonify({
            'message': 'Payment confirmed! Your order is confirmed and a delivery partner will be assigned soon.',
            'order': order.to_dict(),
            'deliveryTask': task_info
        }), 200

    except Exception as e:
        db.session.rollback()
        app.logger.error(f"[UPI Direct] Confirm error: {str(e)}")
        return jsonify({'message': f'Failed to confirm payment: {str(e)}'}), 500


@app.route('/api/consumer/order/<int:order_id>/set-locations', methods=['POST'])
@login_required
@role_required('consumer')
def set_order_locations(order_id):
    """Consumer sets delivery address (and optionally pickup address) to confirm the order.
    Once both delivery and pickup addresses are set, the order becomes 'confirmed'
    and a delivery task is auto-created for delivery partners.
    """
    try:
        data = request.get_json()
        delivery_address = (data.get('deliveryAddress') or '').strip()
        pickup_address = (data.get('pickupAddress') or '').strip()
        delivery_lat = data.get('deliveryLat')
        delivery_lng = data.get('deliveryLng')
        pickup_lat = data.get('pickupLat')
        pickup_lng = data.get('pickupLng')

        if not delivery_address:
            return jsonify({'message': 'Delivery address is required'}), 400

        order = ConsumerOrder.query.get(order_id)
        if not order:
            return jsonify({'message': 'Order not found'}), 404

        if order.consumer_id != current_user.id:
            return jsonify({'message': 'You can only update your own orders'}), 403

        if order.status == 'confirmed':
            return jsonify({'message': 'Order is already confirmed'}), 400

        if order.payment_status != 'paid':
            return jsonify({'message': 'Please complete payment first'}), 400

        # Set the addresses
        order.delivery_address = delivery_address

        # Use provided pickup address, or fall back to distributor's pickup_address, then location
        distributor = User.query.get(order.distributor_id)
        if pickup_address:
            order.pickup_address = pickup_address
        elif not order.pickup_address:
            if distributor:
                order.pickup_address = distributor.pickup_address or distributor.location or 'Contact seller for pickup address'
            else:
                order.pickup_address = 'Contact seller for pickup address'

        # Now confirm the order
        # Ensure delivery fee is calculated before confirming
        if not order.delivery_fee or float(order.delivery_fee) == 0:
            consumer_user = User.query.get(order.consumer_id)
            drop_lat_val = float(delivery_lat) if delivery_lat else get_buyer_delivery_coords(consumer_user)[0]
            drop_lng_val = float(delivery_lng) if delivery_lng else get_buyer_delivery_coords(consumer_user)[1]
            pickup_lat_val = float(pickup_lat) if pickup_lat else get_seller_pickup_coords(distributor)[0]
            pickup_lng_val = float(pickup_lng) if pickup_lng else get_seller_pickup_coords(distributor)[1]
            dist = None
            if pickup_lat_val and pickup_lng_val and drop_lat_val and drop_lng_val:
                dist = round(haversine_distance(pickup_lat_val, pickup_lng_val, drop_lat_val, drop_lng_val), 2)
            order.delivery_fee = calculate_delivery_fee(dist)

        order.status = 'confirmed'
        db.session.commit()

        # Auto-create delivery task for this confirmed + paid order
        task_info = None
        try:
            task = create_delivery_task_for_order(order)
            # Update task with the actual addresses set by consumer
            task.dropoff_address = order.delivery_address
            task.pickup_address = order.pickup_address
            # Store GPS coordinates on the delivery task — prefer request values, fall back to profile
            if delivery_lat is not None and delivery_lng is not None:
                task.dropoff_lat = delivery_lat
                task.dropoff_lng = delivery_lng
            if pickup_lat is not None and pickup_lng is not None:
                task.pickup_lat = pickup_lat
                task.pickup_lng = pickup_lng
            elif distributor:
                # Fall back to distributor's profile coords
                p_lat, p_lng = get_seller_pickup_coords(distributor)
                task.pickup_lat = p_lat
                task.pickup_lng = p_lng
            db.session.commit()
            task_info = {'taskId': task.id}
            app.logger.info(f"[LOCATION] Delivery task #{task.id} created for order #{order_id}")
        except Exception as task_err:
            app.logger.warning(f"[LOCATION] Failed to create delivery task for order #{order_id}: {task_err}")

        app.logger.info(f"[LOCATION] Order #{order_id} confirmed with delivery: {delivery_address}")

        return jsonify({
            'message': 'Delivery location set! Your order is now confirmed and a delivery partner will be assigned.',
            'order': order.to_dict(),
            'deliveryTask': task_info
        }), 200

    except Exception as e:
        db.session.rollback()
        app.logger.error(f"[LOCATION] Error setting locations for order #{order_id}: {str(e)}")
        return jsonify({'message': f'Failed to set locations: {str(e)}'}), 500


@app.route('/api/consumer/payment/qr-code', methods=['POST'])
@login_required
@role_required('consumer')
def generate_upi_qr_code():
    """Generate a UPI QR code for an order payment.
    The QR encodes the standard upi:// deep link that all UPI apps can scan.
    Returns a base64-encoded PNG image.
    """
    try:
        data = request.get_json()
        order_id = data.get('orderId')

        if not order_id:
            return jsonify({'message': 'Order ID is required'}), 400

        order = ConsumerOrder.query.get(order_id)
        if not order:
            return jsonify({'message': 'Order not found'}), 404

        if order.consumer_id != current_user.id:
            return jsonify({'message': 'Unauthorized'}), 403

        if order.payment_status == 'paid':
            return jsonify({'message': 'Order is already paid'}), 400

        distributor = User.query.get(order.distributor_id)
        if not distributor or not distributor.upi_id:
            return jsonify({'message': 'Seller has not set up their UPI ID yet'}), 400

        # Refresh order to ensure we read the latest delivery_fee from DB
        db.session.refresh(order)

        total_price = float(order.quantity * order.price_per_kg)
        delivery_fee = float(order.delivery_fee) if order.delivery_fee is not None and float(order.delivery_fee) > 0 else 0

        # If delivery fee is still 0, calculate it now
        if delivery_fee == 0:
            consumer = User.query.get(order.consumer_id)
            pickup_lat, pickup_lng = get_seller_pickup_coords(distributor)
            drop_lat, drop_lng = get_buyer_delivery_coords(consumer)
            dist = None
            if pickup_lat and pickup_lng and drop_lat and drop_lng:
                dist = round(haversine_distance(pickup_lat, pickup_lng, drop_lat, drop_lng), 2)
            delivery_fee = float(calculate_delivery_fee(dist))
            order.delivery_fee = delivery_fee
            db.session.commit()
            app.logger.info(f"[QR] Calculated delivery fee on-the-fly for order #{order.id}: dist={dist}, fee=₹{delivery_fee}")

        grand_total = total_price + delivery_fee
        product_name = order.inventory_item.product_name if order.inventory_item else 'Product'
        transaction_note = f'FarmPulse Order #{order.id} - {product_name}'

        import urllib.parse
        upi_params = urllib.parse.urlencode({
            'pa': distributor.upi_id,
            'pn': distributor.name,
            'am': f'{grand_total:.2f}',
            'cu': 'INR',
            'tn': transaction_note,
            'tr': f'FP{order.id}',
        })
        upi_link = f'upi://pay?{upi_params}'

        # Generate QR code image
        qr = qrcode.QRCode(
            version=1,
            error_correction=qrcode.constants.ERROR_CORRECT_H,
            box_size=10,
            border=4,
        )
        qr.add_data(upi_link)
        qr.make(fit=True)

        img = qr.make_image(fill_color='black', back_color='white')
        buffer = io.BytesIO()
        img.save(buffer, format='PNG')
        buffer.seek(0)
        qr_base64 = base64.b64encode(buffer.getvalue()).decode('utf-8')

        app.logger.info(f"[QR] Generated UPI QR for order #{order_id}: {distributor.upi_id}, Total=Rs.{grand_total} (Product=Rs.{total_price} + Delivery=Rs.{delivery_fee})")

        return jsonify({
            'qrCode': f'data:image/png;base64,{qr_base64}',
            'upiLink': upi_link,
            'upiId': distributor.upi_id,
            'sellerName': distributor.name,
            'amount': grand_total,
            'productTotal': total_price,
            'deliveryFee': delivery_fee,
            'orderId': order.id,
        }), 200

    except Exception as e:
        app.logger.error(f"[QR] Error generating QR: {str(e)}")
        return jsonify({'message': f'Failed to generate QR code: {str(e)}'}), 500


@app.route('/api/distributor/upi-id', methods=['GET'])
@login_required
@role_required('distributor', 'farmer')
def get_distributor_upi_id():
    """Get distributor's UPI ID"""
    return jsonify({
        'upiId': current_user.upi_id or '',
        'name': current_user.name,
    }), 200


@app.route('/api/distributor/upi-qr', methods=['GET'])
@login_required
@role_required('distributor', 'farmer')
def get_distributor_upi_qr():
    """Generate a generic UPI QR code for the distributor (without a fixed amount).
    This lets the distributor preview what their QR looks like."""
    try:
        if not current_user.upi_id:
            return jsonify({'message': 'Set your UPI ID first'}), 400

        import urllib.parse
        upi_params = urllib.parse.urlencode({
            'pa': current_user.upi_id,
            'pn': current_user.name,
            'cu': 'INR',
            'tn': f'Payment to {current_user.name} via FarmPulse',
        })
        upi_link = f'upi://pay?{upi_params}'

        qr = qrcode.QRCode(
            version=1,
            error_correction=qrcode.constants.ERROR_CORRECT_H,
            box_size=10,
            border=4,
        )
        qr.add_data(upi_link)
        qr.make(fit=True)

        img = qr.make_image(fill_color='black', back_color='white')
        buffer = io.BytesIO()
        img.save(buffer, format='PNG')
        buffer.seek(0)
        qr_base64 = base64.b64encode(buffer.getvalue()).decode('utf-8')

        return jsonify({
            'qrCode': f'data:image/png;base64,{qr_base64}',
            'upiId': current_user.upi_id,
        }), 200

    except Exception as e:
        return jsonify({'message': f'Failed to generate QR: {str(e)}'}), 500


@app.route('/api/distributor/upi-id', methods=['POST'])
@login_required
@role_required('distributor', 'farmer')
def set_distributor_upi_id():
    """Set or update distributor's UPI ID for receiving payments"""
    try:
        data = request.get_json()
        upi_id = data.get('upiId', '').strip()

        if not upi_id:
            return jsonify({'message': 'UPI ID is required'}), 400

        # Basic UPI ID validation (should contain @)
        if '@' not in upi_id:
            return jsonify({'message': 'Invalid UPI ID format. It should be like yourname@upi or number@ybl'}), 400

        user = User.query.get(current_user.id)
        user.upi_id = upi_id
        db.session.commit()

        app.logger.info(f"[UPI] Distributor {user.email} set UPI ID: {upi_id}")

        return jsonify({
            'message': f'UPI ID set to {upi_id}. Consumers can now pay you directly!',
            'upiId': upi_id,
        }), 200

    except Exception as e:
        db.session.rollback()
        return jsonify({'message': f'Failed to set UPI ID: {str(e)}'}), 500

@app.route('/api/consumer/payment/create-order', methods=['POST'])
@login_required
@role_required('consumer')
def create_payment_order():
    """Create a real Razorpay order for payment"""
    try:
        if not razorpay_client:
            return jsonify({'message': 'Payment gateway not configured. Contact admin.'}), 503

        data = request.get_json()
        order_id = data.get('orderId')

        if not order_id:
            return jsonify({'message': 'Order ID is required'}), 400

        order = ConsumerOrder.query.get(order_id)
        if not order:
            return jsonify({'message': 'Order not found'}), 404

        if order.consumer_id != current_user.id:
            return jsonify({'message': 'You can only pay for your own orders'}), 403

        if order.status != 'accepted':
            return jsonify({'message': 'Order must be accepted before payment'}), 400

        if order.payment_status == 'paid':
            return jsonify({'message': 'Order is already paid'}), 400

        total_price = float(order.quantity * order.price_per_kg)
        delivery_fee = float(order.delivery_fee) if order.delivery_fee is not None and float(order.delivery_fee) > 0 else 0

        # If delivery fee is still 0, calculate it now
        if delivery_fee == 0:
            distributor_user = User.query.get(order.distributor_id)
            consumer_user = User.query.get(order.consumer_id)
            if distributor_user and consumer_user:
                pickup_lat, pickup_lng = get_seller_pickup_coords(distributor_user)
                drop_lat, drop_lng = get_buyer_delivery_coords(consumer_user)
                drop_lat, drop_lng = get_buyer_delivery_coords(consumer_user)
                dist = None
                if pickup_lat and pickup_lng and drop_lat and drop_lng:
                    dist = round(haversine_distance(pickup_lat, pickup_lng, drop_lat, drop_lng), 2)
                delivery_fee = float(calculate_delivery_fee(dist))
                order.delivery_fee = delivery_fee
                db.session.commit()
                app.logger.info(f"[Razorpay] Calculated delivery fee on-the-fly for order #{order.id}: fee=₹{delivery_fee}")

        grand_total = total_price + delivery_fee
        amount_in_paise = int(round(grand_total * 100))  # Razorpay expects amount in paise

        # Get distributor (seller) info for receipt
        distributor = User.query.get(order.distributor_id)
        seller_name = distributor.name if distributor else 'Seller'

        # Create a real Razorpay order
        razorpay_order = razorpay_client.order.create({
            'amount': amount_in_paise,
            'currency': 'INR',
            'receipt': f'fp_order_{order.id}',
            'payment_capture': 1,  # Auto-capture payment
            'notes': {
                'farm_pulse_order_id': str(order.id),
                'consumer_id': order.consumer_id,
                'distributor_id': order.distributor_id,
                'product': order.inventory_item.product_name if order.inventory_item else 'Product',
            }
        })

        app.logger.info(f"[Razorpay] Created order {razorpay_order['id']} for FP order #{order.id}, amount={amount_in_paise} paise")

        return jsonify({
            'razorpayOrderId': razorpay_order['id'],
            'amount': amount_in_paise,
            'currency': 'INR',
            'orderId': order.id,
            'razorpayKeyId': RAZORPAY_KEY_ID,
            'sellerName': seller_name,
            'customerName': current_user.name,
            'customerEmail': current_user.email,
            'customerPhone': current_user.phone or '',
            'description': f'Payment for Order #{order.id} - {order.inventory_item.product_name if order.inventory_item else "Product"}',
        }), 200

    except Exception as e:
        app.logger.error(f"[Razorpay] Failed to create order: {str(e)}")
        return jsonify({'message': f'Failed to create payment order: {str(e)}'}), 500


@app.route('/api/consumer/payment/verify', methods=['POST'])
@login_required
@role_required('consumer')
def verify_payment():
    """Verify Razorpay payment signature and update order — money is captured by Razorpay"""
    try:
        if not razorpay_client:
            return jsonify({'message': 'Payment gateway not configured'}), 503

        data = request.get_json()
        order_id = data.get('orderId')
        razorpay_payment_id = data.get('razorpayPaymentId')
        razorpay_order_id = data.get('razorpayOrderId')
        razorpay_signature = data.get('razorpaySignature')

        if not all([order_id, razorpay_payment_id, razorpay_order_id, razorpay_signature]):
            return jsonify({'message': 'Missing payment verification parameters'}), 400

        order = ConsumerOrder.query.get(order_id)
        if not order:
            return jsonify({'message': 'Order not found'}), 404

        if order.consumer_id != current_user.id:
            return jsonify({'message': 'You can only pay for your own orders'}), 403

        # ---- Verify the Razorpay signature (cryptographic proof the payment is genuine) ----
        try:
            razorpay_client.utility.verify_payment_signature({
                'razorpay_order_id': razorpay_order_id,
                'razorpay_payment_id': razorpay_payment_id,
                'razorpay_signature': razorpay_signature
            })
        except razorpay.errors.SignatureVerificationError:
            app.logger.warning(f"[Razorpay] Signature verification FAILED for order #{order_id}")
            order.payment_status = 'failed'
            db.session.commit()
            return jsonify({'message': 'Payment signature verification failed. Money has NOT been deducted.'}), 400

        # ---- Fetch payment details from Razorpay to get actual method used ----
        try:
            payment_details = razorpay_client.payment.fetch(razorpay_payment_id)
            payment_method = payment_details.get('method', 'unknown')  # upi, card, netbanking, wallet, etc.
            app.logger.info(f"[Razorpay] Payment {razorpay_payment_id} verified. Method: {payment_method}, Amount: {payment_details.get('amount')} paise")
        except Exception as e:
            app.logger.warning(f"[Razorpay] Could not fetch payment details: {e}")
            payment_method = 'razorpay'

        # ---- Update order with real payment details ----
        order.payment_status = 'paid'
        order.payment_id = razorpay_payment_id
        order.payment_method = payment_method
        order.payment_timestamp = datetime.now(timezone.utc)

        # Auto-set delivery/pickup addresses from user profiles
        consumer = User.query.get(order.consumer_id)
        distributor = User.query.get(order.distributor_id)
        order.delivery_address = consumer.delivery_address or consumer.location or 'Not set'
        order.pickup_address = distributor.pickup_address or distributor.location or 'Not set'

        # Ensure delivery fee is set on the order
        if not order.delivery_fee or float(order.delivery_fee) == 0:
            pickup_lat_val, pickup_lng_val = get_seller_pickup_coords(distributor)
            drop_lat_val, drop_lng_val = get_buyer_delivery_coords(consumer)
            dist = None
            if pickup_lat_val and pickup_lng_val and drop_lat_val and drop_lng_val:
                dist = round(haversine_distance(pickup_lat_val, pickup_lng_val, drop_lat_val, drop_lng_val), 2)
            order.delivery_fee = calculate_delivery_fee(dist)

        order.status = 'confirmed'

        db.session.commit()

        # Auto-create delivery task with GPS coordinates from profiles
        try:
            task = create_delivery_task_for_order(order)
            d_lat, d_lng = get_buyer_delivery_coords(consumer)
            task.dropoff_lat = d_lat
            task.dropoff_lng = d_lng
            p_lat, p_lng = get_seller_pickup_coords(distributor)
            task.pickup_lat = p_lat
            task.pickup_lng = p_lng
            db.session.commit()
            app.logger.info(f"[Razorpay] Delivery task created for order #{order.id}")
        except Exception as task_err:
            app.logger.warning(f"[Razorpay] Failed to create delivery task for order #{order.id}: {task_err}")

        # ---- Transfer money to seller (distributor) via Razorpay Route if configured ----
        # This requires Route to be enabled on your Razorpay account and the
        # distributor to have a linked account (fund_account_id stored in DB).
        # For standard (non-Route) accounts, Razorpay deposits the full amount into
        # YOUR settlement account, and you manually pay the seller.
        # Uncomment below when you have Razorpay Route enabled:
        # try:
        #     distributor = User.query.get(order.distributor_id)
        #     if distributor and hasattr(distributor, 'razorpay_account_id') and distributor.razorpay_account_id:
        #         transfer = razorpay_client.payment.transfer(razorpay_payment_id, {
        #             'transfers': [{
        #                 'account': distributor.razorpay_account_id,
        #                 'amount': int(round(float(order.quantity * order.price_per_kg) * 100)),
        #                 'currency': 'INR',
        #                 'notes': {
        #                     'order_id': str(order.id),
        #                     'purpose': 'seller_payout'
        #                 }
        #             }]
        #         })
        #         app.logger.info(f"[Razorpay Route] Transfer to {distributor.razorpay_account_id}: {transfer}")
        # except Exception as transfer_err:
        #     app.logger.error(f"[Razorpay Route] Transfer failed: {transfer_err}")

        return jsonify({
            'message': 'Payment verified and confirmed successfully!',
            'order': order.to_dict()
        }), 200

    except Exception as e:
        db.session.rollback()
        app.logger.error(f"[Razorpay] Verify failed: {str(e)}")
        return jsonify({'message': f'Failed to verify payment: {str(e)}'}), 500


@app.route('/api/consumer/payment/failed', methods=['POST'])
@login_required
@role_required('consumer')
def payment_failed():
    """Mark payment as failed (called when user cancels or Razorpay reports failure)"""
    try:
        data = request.get_json()
        order_id = data.get('orderId')
        reason = data.get('reason', 'User cancelled or payment failed')

        if not order_id:
            return jsonify({'message': 'Order ID is required'}), 400

        order = ConsumerOrder.query.get(order_id)
        if not order:
            return jsonify({'message': 'Order not found'}), 404

        if order.consumer_id != current_user.id:
            return jsonify({'message': 'Unauthorized'}), 403

        # Only mark as failed if not already paid
        if order.payment_status != 'paid':
            order.payment_status = 'failed'
            db.session.commit()
            app.logger.info(f"[Payment] Order #{order_id} marked as failed. Reason: {reason}")

        return jsonify({
            'message': 'Payment status updated',
            'order': order.to_dict()
        }), 200

    except Exception as e:
        db.session.rollback()
        return jsonify({'message': f'Failed to update payment status: {str(e)}'}), 500


@app.route('/api/payment/config', methods=['GET'])
@login_required
def get_payment_config():
    """Return Razorpay public key and user's bank account linkage status"""
    user = current_user
    return jsonify({
        'razorpayKeyId': RAZORPAY_KEY_ID,
        'hasBankAccount': bool(user.razorpay_account_id),
        'bankAccountName': user.bank_account_name,
        'bankIfsc': user.bank_ifsc,
        'bankAccountLast4': user.bank_account_number[-4:] if user.bank_account_number else None,
    }), 200


@app.route('/api/distributor/bank-account', methods=['POST'])
@login_required
@role_required('distributor', 'farmer')
def link_distributor_bank_account():
    """Link distributor's bank account for receiving payments via Razorpay Route.
    
    When Razorpay Route is enabled on your account, this creates a linked account
    so payments can be automatically split to the seller.
    Without Route, the bank details are stored for manual/NEFT payout reference.
    """
    try:
        data = request.get_json()
        account_name = data.get('accountName', '').strip()
        account_number = data.get('accountNumber', '').strip()
        ifsc_code = data.get('ifscCode', '').strip()
        
        if not all([account_name, account_number, ifsc_code]):
            return jsonify({'message': 'Account name, account number, and IFSC code are required'}), 400

        user = User.query.get(current_user.id)
        user.bank_account_name = account_name
        user.bank_account_number = account_number
        user.bank_ifsc = ifsc_code

        # If Razorpay Route is available, create a linked account
        if razorpay_client:
            try:
                linked_account = razorpay_client.post('/accounts', {
                    'email': user.email,
                    'phone': user.phone or '9999999999',
                    'type': 'route',
                    'legal_business_name': account_name,
                    'business_type': 'individual',
                    'legal_info': {
                        'pan': 'XXXXX0000X',  # Placeholder — in real use, collect PAN
                    },
                    'bank_account': {
                        'beneficiary_name': account_name,
                        'account_number': account_number,
                        'account_type': 'current',
                        'ifsc_code': ifsc_code,
                    },
                    'notes': {
                        'farm_pulse_user_id': user.id,
                        'role': user.role,
                    }
                })
                user.razorpay_account_id = linked_account.get('id')
                app.logger.info(f"[Razorpay Route] Linked account created for {user.email}: {user.razorpay_account_id}")
            except Exception as route_err:
                # Route might not be enabled — store bank details anyway for manual payout
                app.logger.warning(f"[Razorpay Route] Could not create linked account (Route may not be enabled): {route_err}")
                # Still save bank details for reference
        
        db.session.commit()
        
        return jsonify({
            'message': 'Bank account linked successfully! You will receive payments for orders.',
            'hasBankAccount': True,
            'bankAccountName': account_name,
            'bankIfsc': ifsc_code,
            'bankAccountLast4': account_number[-4:] if account_number else None,
            'razorpayLinked': bool(user.razorpay_account_id),
        }), 200
        
    except Exception as e:
        db.session.rollback()
        app.logger.error(f"[Bank Account] Error: {str(e)}")
        return jsonify({'message': f'Failed to link bank account: {str(e)}'}), 500


@app.route('/api/distributor/bank-account', methods=['GET'])
@login_required
@role_required('distributor', 'farmer')
def get_distributor_bank_account():
    """Get distributor's linked bank account info"""
    user = current_user
    return jsonify({
        'hasBankAccount': bool(user.bank_account_number),
        'bankAccountName': user.bank_account_name,
        'bankIfsc': user.bank_ifsc,
        'bankAccountLast4': user.bank_account_number[-4:] if user.bank_account_number else None,
        'razorpayLinked': bool(user.razorpay_account_id),
    }), 200


@app.route('/api/distributor/payment-history', methods=['GET'])
@login_required
@role_required('distributor', 'farmer')
def distributor_payment_history():
    """Get payment history for orders where this distributor is the seller"""
    try:
        orders = ConsumerOrder.query.filter_by(
            distributor_id=current_user.id,
            payment_status='paid'
        ).order_by(ConsumerOrder.payment_timestamp.desc()).all()
        
        total_received = sum(float(o.quantity * o.price_per_kg) for o in orders)
        
        payments = []
        for o in orders:
            consumer = User.query.get(o.consumer_id)
            inv = o.inventory_item
            payments.append({
                'orderId': o.id,
                'productName': inv.product_name if inv else 'Product',
                'quantity': float(o.quantity),
                'amount': float(o.quantity * o.price_per_kg),
                'paymentMethod': o.payment_method,
                'paymentId': o.payment_id,
                'consumerName': consumer.name if consumer else 'Customer',
                'paidAt': o.payment_timestamp.isoformat() if o.payment_timestamp else None,
            })
        
        return jsonify({
            'payments': payments,
            'totalReceived': total_received,
            'count': len(payments),
        }), 200
    except Exception as e:
        return jsonify({'message': f'Failed to fetch payment history: {str(e)}'}), 500


@app.route('/api/farmer/tasks', methods=['GET'])
@dual_auth_required
@role_required('farmer')
@cache_private_response(max_age_seconds=180)  # Cache for 3 minutes
def get_farmer_tasks():
    """Get farmer tasks from user data"""
    limit = request.args.get('limit', type=int, default=100)  # Limit results
    
    user = getattr(request, 'current_user', None) or current_user
    user_folder = get_user_folder(user.id)
    tasks_file = os.path.join(user_folder, 'profile', 'tasks.json')
    
    if os.path.exists(tasks_file):
        with open(tasks_file, 'r') as f:
            tasks = json.load(f)
    else:
        tasks = []
    
    # Limit results if requested
    if limit and limit > 0:
        tasks = tasks[:limit]
    
    return jsonify(tasks)

@app.route('/api/farmer/tasks', methods=['POST'])
@login_required
@role_required('farmer')
def add_farmer_task():
    """Add a new task"""
    data = request.get_json()
    user_folder = get_user_folder(current_user.id)
    tasks_file = os.path.join(user_folder, 'profile', 'tasks.json')
    
    # Load existing tasks
    if os.path.exists(tasks_file):
        with open(tasks_file, 'r') as f:
            tasks = json.load(f)
    else:
        tasks = []
    
    # Add new task
    new_task = {
        'id': len(tasks) + 1,
        'task': data.get('task'),
        'date': data.get('date'),
        'status': data.get('status', 'Pending'),
        'createdAt': datetime.now().isoformat()
    }
    tasks.append(new_task)
    
    # Save
    with open(tasks_file, 'w') as f:
        json.dump(tasks, f, indent=2)
    
    return jsonify(new_task), 201

@app.route('/api/farmer/tasks/<int:task_id>', methods=['PATCH'])
@login_required
@role_required('farmer')
def update_farmer_task(task_id):
    """Update a task status"""
    data = request.get_json()
    user_folder = get_user_folder(current_user.id)
    tasks_file = os.path.join(user_folder, 'profile', 'tasks.json')
    
    if os.path.exists(tasks_file):
        with open(tasks_file, 'r') as f:
            tasks = json.load(f)
        
        for task in tasks:
            if task['id'] == task_id:
                task['status'] = data.get('status', task['status'])
                task['updatedAt'] = datetime.now().isoformat()
                break
        
        with open(tasks_file, 'w') as f:
            json.dump(tasks, f, indent=2)
    
    return jsonify({'message': 'Task updated'})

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

def should_redirect_to_frontend(path: str) -> bool:
    # Disabled - we serve built production files from dist/public, not Vite dev server
    return False


def get_frontend_path(path: str) -> str:
    candidate = path or 'index.html'
    return os.path.join(app.static_folder, candidate)


def redirect_to_frontend(path: str):
    trimmed_base = FRONTEND_DEV_URL.rstrip('/') + '/'
    target = urljoin(trimmed_base, path or '')
    return redirect(target, code=307)


@app.route('/', defaults={'path': ''})
@app.route('/<path:path>')
def serve_react(path):
    # Block API routes - they should be handled by specific @app.route('/api/...')
    if path.startswith('api/'):
        return jsonify({'message': 'Not Found'}), 404

    # Check if we're in development mode
    is_dev_mode = os.environ.get('FLASK_DEBUG', '1').lower() in ('1', 'true', 'yes')

    # In development, redirect to Vite dev server
    if is_dev_mode:
        # Redirect all non-API requests to Vite dev server
        if path:
            target = urljoin(FRONTEND_DEV_URL, path)
        else:
            target = FRONTEND_DEV_URL
        return redirect(target, code=307)
    
    # In production, serve from dist/public
    static_folder = os.path.join(BASE_DIR, 'dist', 'public')
    
    # Check if requesting a specific asset (file exists in dist/public)
    if path:
        file_path = os.path.join(static_folder, path)
        if os.path.isfile(file_path):
            response = flask.send_from_directory(static_folder, path)
            # Add cache headers for assets (they have hash in filename)
            if path.startswith('assets/'):
                response.cache_control.max_age = 31536000  # 1 year
            return response
    
    # Default: serve index.html from dist/public with no-cache
    index_path = os.path.join(static_folder, 'index.html')
    if os.path.isfile(index_path):
        response = flask.send_from_directory(static_folder, 'index.html')
        # CRITICAL: Don't cache index.html so updates are always fetched
        response.cache_control.no_cache = True
        response.cache_control.no_store = True
        response.cache_control.must_revalidate = True
        response.headers['Pragma'] = 'no-cache'
        response.headers['Expires'] = '0'
        return response

    return jsonify({'message': 'Not Found'}), 404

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

def choose_port(preferred_port: int, host: str) -> int:
    # Try preferred port, but on Windows we need to handle port reuse more carefully
    import time
    candidate = preferred_port
    max_attempts = 10
    attempts = 0
    
    while attempts < max_attempts:
        with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as sock:
            sock.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
            # On Windows, also try SO_EXCLUSIVEADDRUSE if available
            if hasattr(socket, 'SO_EXCLUSIVEADDRUSE'):
                try:
                    sock.setsockopt(socket.SOL_SOCKET, socket.SO_EXCLUSIVEADDRUSE, 0)
                except (OSError, AttributeError):
                    pass
            
            sock.settimeout(1)
            try:
                sock.bind((host, candidate))
                sock.close()
                # Give the OS a moment to fully release the socket
                time.sleep(0.1)
                return candidate
            except OSError as exc:
                # Port is in use, try the next one
                if exc.errno in (errno.EADDRINUSE, errno.EACCES, 10013, 10048):
                    candidate += 1
                    attempts += 1
                    time.sleep(0.2)  # Wait before retrying
                    continue
                raise
    
    # If we couldn't find a port, raise an error with details
    raise RuntimeError(f"Could not find available port starting from {preferred_port} after {max_attempts} attempts")


# ==================== DELIVERY PARTNER APIs ====================

@app.route('/api/delivery/tasks', methods=['GET'])
@login_required
@role_required('delivery_partner')
def get_delivery_tasks():
    """Get all available tasks + this partner's accepted tasks."""
    try:
        partner_id = current_user.id
        status_filter = request.args.get('status', '')

        if status_filter:
            tasks = DeliveryTask.query.filter_by(status=status_filter).all()
        else:
            # Show: available tasks + tasks assigned to this partner
            available = DeliveryTask.query.filter_by(status='available').all()
            my_tasks = DeliveryTask.query.filter(
                DeliveryTask.delivery_partner_id == partner_id,
                DeliveryTask.status.in_(['accepted', 'picked_up', 'in_transit'])
            ).all()
            completed = DeliveryTask.query.filter(
                DeliveryTask.delivery_partner_id == partner_id,
                DeliveryTask.status == 'delivered'
            ).order_by(DeliveryTask.delivered_at.desc()).limit(20).all()
            tasks = available + my_tasks + completed

        # Remove duplicates by id, preserving order
        seen = set()
        unique = []
        for t in tasks:
            if t.id not in seen:
                seen.add(t.id)
                unique.append(t)

        return jsonify({
            'tasks': [t.to_dict() for t in unique],
            'counts': {
                'available': DeliveryTask.query.filter_by(status='available').count(),
                'myActive': DeliveryTask.query.filter(
                    DeliveryTask.delivery_partner_id == partner_id,
                    DeliveryTask.status.in_(['accepted', 'picked_up', 'in_transit'])
                ).count(),
                'delivered': DeliveryTask.query.filter(
                    DeliveryTask.delivery_partner_id == partner_id,
                    DeliveryTask.status == 'delivered'
                ).count(),
            }
        }), 200
    except Exception as e:
        app.logger.error(f"[DELIVERY] Error fetching tasks: {e}")
        return jsonify({'message': str(e)}), 500


@app.route('/api/delivery/tasks/<int:task_id>', methods=['GET'])
@login_required
@role_required('delivery_partner')
def get_delivery_task_detail(task_id):
    """Get a single delivery task detail."""
    task = DeliveryTask.query.get(task_id)
    if not task:
        return jsonify({'message': 'Task not found'}), 404
    return jsonify({'task': task.to_dict()}), 200


@app.route('/api/delivery/tasks/<int:task_id>/accept', methods=['POST'])
@login_required
@role_required('delivery_partner')
def accept_delivery_task(task_id):
    """Delivery partner accepts an available task."""
    try:
        task = DeliveryTask.query.get(task_id)
        if not task:
            return jsonify({'message': 'Task not found'}), 404

        if task.status != 'available':
            return jsonify({'message': f'Task is already {task.status}. Cannot accept.'}), 400

        task.delivery_partner_id = current_user.id
        task.status = 'accepted'
        task.accepted_at = utcnow()

        db.session.commit()
        app.logger.info(f"[DELIVERY] Partner {current_user.email} accepted task #{task_id}")

        return jsonify({'message': 'Task accepted!', 'task': task.to_dict()}), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({'message': str(e)}), 500


@app.route('/api/delivery/tasks/<int:task_id>/status', methods=['POST'])
@login_required
@role_required('delivery_partner')
def update_delivery_task_status(task_id):
    """Update delivery status: picked_up -> in_transit -> delivered."""
    try:
        task = DeliveryTask.query.get(task_id)
        if not task:
            return jsonify({'message': 'Task not found'}), 404

        if task.delivery_partner_id != current_user.id:
            return jsonify({'message': 'This task is not assigned to you'}), 403

        data = request.get_json()
        new_status = data.get('status', '')

        valid_transitions = {
            'accepted': ['picked_up'],
            'picked_up': ['in_transit'],
            'in_transit': ['delivered'],
        }

        allowed = valid_transitions.get(task.status, [])
        if new_status not in allowed:
            return jsonify({
                'message': f'Cannot change from "{task.status}" to "{new_status}". Allowed: {allowed}'
            }), 400

        task.status = new_status
        task.updated_at = utcnow()

        if new_status == 'picked_up':
            task.picked_up_at = utcnow()
        elif new_status == 'delivered':
            task.delivered_at = utcnow()
            # Also mark the consumer order as completed
            order = ConsumerOrder.query.get(task.order_id)
            if order:
                order.status = 'completed'
                db.session.add(order)
                app.logger.info(f"[DELIVERY] Order #{order.id} marked COMPLETED via delivery")

        db.session.commit()
        app.logger.info(f"[DELIVERY] Task #{task_id} -> {new_status}")

        return jsonify({'message': f'Status updated to {new_status}', 'task': task.to_dict()}), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({'message': str(e)}), 500


@app.route('/api/delivery/stats', methods=['GET'])
@login_required
@role_required('delivery_partner')
def delivery_partner_stats():
    """Dashboard stats for a delivery partner."""
    partner_id = current_user.id
    total_delivered = DeliveryTask.query.filter_by(delivery_partner_id=partner_id, status='delivered').count()
    active = DeliveryTask.query.filter(
        DeliveryTask.delivery_partner_id == partner_id,
        DeliveryTask.status.in_(['accepted', 'picked_up', 'in_transit'])
    ).count()
    available = DeliveryTask.query.filter_by(status='available').count()

    # Earnings — sum of delivery fees for completed tasks
    from sqlalchemy import func
    earnings_result = db.session.query(func.sum(DeliveryTask.delivery_fee)).filter(
        DeliveryTask.delivery_partner_id == partner_id,
        DeliveryTask.status == 'delivered'
    ).scalar()
    total_earnings = float(earnings_result) if earnings_result else 0

    return jsonify({
        'totalDelivered': total_delivered,
        'activeDeliveries': active,
        'availableTasks': available,
        'totalEarnings': total_earnings,
    }), 200


def run_flask():
    import signal
    import sys
    
    # Register signal handlers for graceful shutdown
    def signal_handler(sig, frame):
        print("\n[SHUTDOWN] Received shutdown signal. Closing cleanly...")
        # Cleanup database connections safely within app context
        with app.app_context():
            try:
                db.session.close()
                print("[SHUTDOWN] Database connections closed")
            except Exception as e:
                print(f"[SHUTDOWN] Error closing database: {e}")
        sys.exit(0)
    
    # Register handlers for SIGTERM and SIGINT
    signal.signal(signal.SIGTERM, signal_handler)
    signal.signal(signal.SIGINT, signal_handler)
    
    init_db()
    debug_mode = os.environ.get('FLASK_DEBUG', '1').lower() in ('1', 'true', 'yes')
    host = os.environ.get('HOST', '127.0.0.1')
    preferred_port = int(os.environ.get('PORT', '5000'))
    
    try:
        port = choose_port(preferred_port, host)
        if port != preferred_port:
            print(f"[PORT] Port {preferred_port} unavailable, running Flask on {host}:{port} instead.")
        else:
            print(f"[PORT] Flask running on {host}:{port}")
        
        # Run the Flask app
        app.run(
            host=host, 
            port=port, 
            debug=debug_mode, 
            use_reloader=False,
            threaded=True  # Enable threading for better concurrency
        )
    except KeyboardInterrupt:
        print("\n[SHUTDOWN] Interrupted by user")
        sys.exit(0)
    except Exception as e:
        print(f"[ERROR] Failed to start Flask: {e}")
        import traceback
        traceback.print_exc()
        sys.exit(1)


if __name__ == '__main__':
    run_flask()
