"""Reset delivery partner password - run this if you forgot your delivery partner password."""
import sys
import os
sys.path.insert(0, os.path.dirname(__file__))

from app import app, db, User
from werkzeug.security import generate_password_hash

NEW_PASSWORD = "delivery123"

with app.app_context():
    partners = User.query.filter_by(role='delivery_partner').all()
    if not partners:
        print("No delivery partner accounts found.")
        print("Open the delivery app at http://localhost:5174 and create a new account.")
        sys.exit(0)
    
    print(f"Found {len(partners)} delivery partner account(s):")
    for p in partners:
        print(f"  - {p.email} ({p.name})")
    
    # Reset password for the first (primary) partner
    target = partners[0]
    target.password = generate_password_hash(NEW_PASSWORD)
    db.session.commit()
    
    print(f"\nPassword reset for: {target.email}")
    print(f"New password: {NEW_PASSWORD}")
    print(f"\nLogin at: http://localhost:5174")
