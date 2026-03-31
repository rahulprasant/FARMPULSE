"""
Create an admin user for the FarmPulse admin panel.
Usage: python create_admin_user.py [email] [password] [name]
"""
import sys
import os

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from app import app, db, User
from werkzeug.security import generate_password_hash
from sqlalchemy import text, inspect


def migrate_columns():
    """Add missing columns to existing tables (safe for SQLite)."""
    with db.engine.connect() as conn:
        inspector = inspect(db.engine)
        # Users table: add is_suspended and payout_verified if missing
        user_cols = [c['name'] for c in inspector.get_columns('users')]
        if 'is_suspended' not in user_cols:
            conn.execute(text('ALTER TABLE users ADD COLUMN is_suspended BOOLEAN DEFAULT 0'))
            print('  Added users.is_suspended column')
        if 'payout_verified' not in user_cols:
            conn.execute(text('ALTER TABLE users ADD COLUMN payout_verified BOOLEAN DEFAULT 0'))
            print('  Added users.payout_verified column')
        conn.commit()


def create_admin(email='admin@farmpulse.com', password='admin123', name='Admin'):
    with app.app_context():
        # Create all new tables (support_tickets, ticket_replies, admin_action_logs, system_error_logs)
        db.create_all()
        # Migrate any missing columns on existing tables
        migrate_columns()

        existing = User.query.filter_by(email=email.lower()).first()
        if existing:
            if existing.role == 'admin':
                print(f'Admin user already exists: {email}')
            else:
                existing.role = 'admin'
                db.session.commit()
                print(f'Updated existing user {email} role to admin')
            return

        user = User(
            email=email.lower().strip(),
            password=generate_password_hash(password),
            name=name,
            role='admin',
            is_verified=True,
        )
        db.session.add(user)
        db.session.commit()
        print(f'Admin user created: {email} / {password}')


if __name__ == '__main__':
    email = sys.argv[1] if len(sys.argv) > 1 else 'admin@farmpulse.com'
    password = sys.argv[2] if len(sys.argv) > 2 else 'admin123'
    name = sys.argv[3] if len(sys.argv) > 3 else 'Admin'
    create_admin(email, password, name)
