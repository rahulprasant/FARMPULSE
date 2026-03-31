"""
Check all tables for any remaining test data
"""
from app import app, db
from sqlalchemy import text, inspect

def check_all_tables():
    print("\n" + "="*80)
    print("DATABASE STATUS CHECK")
    print("="*80 + "\n")
    
    with app.app_context():
        try:
            inspector = inspect(db.engine)
            tables = inspector.get_table_names()
            
            # Tables that might contain test data
            data_tables = [
                'farmer_product_listings',
                'marketplace_orders',
                'distributor_inventory',
                'consumer_orders',
                'farmer_products',
                'distributor_orders',
                'orders',
                'inventory',
                'products'
            ]
            
            print("Data table counts:\n")
            for table in data_tables:
                if table in tables:
                    try:
                        result = db.session.execute(text(f"SELECT COUNT(*) FROM {table}")).fetchone()
                        count = result[0] if result else 0
                        status = "✅" if count == 0 else "⚠️ "
                        print(f"{status} {table}: {count} rows")
                    except Exception as e:
                        print(f"❌ {table}: Error - {e}")
                        
        except Exception as e:
            print(f"\n❌ Check failed: {e}")
            import traceback
            traceback.print_exc()

if __name__ == "__main__":
    check_all_tables()
