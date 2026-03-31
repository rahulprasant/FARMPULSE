"""
Drop and recreate distributor inventory tables
"""
from app import app, db
from sqlalchemy import text

def reset_tables():
    print("Resetting tables...")
    
    with app.app_context():
        try:
            # Drop tables
            print("Dropping old tables...")
            db.session.execute(text("DROP TABLE IF EXISTS consumer_orders"))
            db.session.execute(text("DROP TABLE IF EXISTS distributor_inventory"))
            db.session.commit()
            print("✅ Old tables dropped")
            
            # Create new tables
            print("Creating new tables...")
            db.create_all()
            print("✅ New tables created")
            
            # Verify
            from sqlalchemy import inspect
            inspector = inspect(db.engine)
            
            # Check distributor_inventory columns
            columns = inspector.get_columns('distributor_inventory')
            print("\nDistributor Inventory columns:")
            for col in columns:
                print(f"  - {col['name']}: {col['type']}")
            
            return True
                
        except Exception as e:
            print(f"❌ Reset failed: {e}")
            import traceback
            traceback.print_exc()
            return False

if __name__ == "__main__":
    success = reset_tables()
    if success:
        print("\n✅ Tables reset successfully")
    else:
        print("\n❌ Reset failed")
        exit(1)
