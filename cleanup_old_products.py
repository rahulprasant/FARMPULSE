"""
Clean up old farmer_products table data
"""
from app import app, db
from sqlalchemy import text

def cleanup_old_farmer_products():
    print("\n" + "="*80)
    print("CLEANING UP OLD FARMER PRODUCTS TABLE")
    print("="*80 + "\n")
    
    with app.app_context():
        try:
            # Check if table exists and has data
            result = db.session.execute(text("SELECT COUNT(*) FROM farmer_products")).fetchone()
            count = result[0] if result else 0
            
            print(f"Current farmer_products count: {count}")
            
            if count == 0:
                print("\n✅ No data to clean up")
                return True
            
            # Ask for confirmation
            print(f"\n⚠️  WARNING: This will delete all {count} products from farmer_products table")
            response = input("Continue? (yes/no): ").strip().lower()
            
            if response != 'yes':
                print("❌ Cleanup cancelled")
                return False
            
            print("\nDeleting old farmer products...")
            db.session.execute(text("DELETE FROM farmer_products"))
            db.session.commit()
            
            # Verify
            result = db.session.execute(text("SELECT COUNT(*) FROM farmer_products")).fetchone()
            remaining = result[0] if result else 0
            
            print(f"✅ Deleted {count} products")
            print(f"Remaining: {remaining}")
            
            if remaining == 0:
                print("\n✅ Cleanup successful!")
                return True
            else:
                print("\n⚠️  Warning: Some data still remains")
                return False
                
        except Exception as e:
            db.session.rollback()
            print(f"\n❌ Cleanup failed: {e}")
            import traceback
            traceback.print_exc()
            return False

if __name__ == "__main__":
    success = cleanup_old_farmer_products()
    if not success:
        exit(1)
