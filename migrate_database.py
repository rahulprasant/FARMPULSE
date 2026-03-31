"""
Database migration script to add new tables:
- distributor_inventory
- consumer_orders
"""
from app import app, db, DistributorInventory, ConsumerOrder

def migrate_database():
    print("Starting database migration...")
    
    with app.app_context():
        try:
            # Create new tables
            print("Creating new tables...")
            db.create_all()
            print("✅ Tables created successfully")
            
            # Verify tables exist
            from sqlalchemy import inspect
            inspector = inspect(db.engine)
            tables = inspector.get_table_names()
            
            print("\nExisting tables:")
            for table in sorted(tables):
                print(f"  - {table}")
            
            required_tables = ['distributor_inventory', 'consumer_orders']
            missing = [t for t in required_tables if t not in tables]
            
            if missing:
                print(f"\n❌ Missing tables: {missing}")
                return False
            else:
                print(f"\n✅ All required tables exist")
                return True
                
        except Exception as e:
            print(f"❌ Migration failed: {e}")
            import traceback
            traceback.print_exc()
            return False

if __name__ == "__main__":
    success = migrate_database()
    if success:
        print("\n✅ Migration completed successfully")
    else:
        print("\n❌ Migration failed")
        exit(1)
