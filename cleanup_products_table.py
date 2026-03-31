"""
Clean up products table
"""
from app import app, db
from sqlalchemy import text

def cleanup_products():
    print("\n" + "="*80)
    print("CLEANING UP PRODUCTS TABLE")
    print("="*80 + "\n")
    
    with app.app_context():
        try:
            # Check current count
            result = db.session.execute(text("SELECT COUNT(*) FROM products")).fetchone()
            count = result[0] if result else 0
            
            print(f"Current products count: {count}")
            
            if count == 0:
                print("\n✅ No data to clean up")
                return True
            
            # Show what will be deleted
            print("\nProducts to be deleted:")
            products = db.session.execute(text("SELECT id, name FROM products")).fetchall()
            for product in products:
                print(f"  - ID {product[0]}: {product[1]}")
            
            # Ask for confirmation
            print(f"\n⚠️  WARNING: This will delete all {count} products")
            response = input("Continue? (yes/no): ").strip().lower()
            
            if response != 'yes':
                print("❌ Cleanup cancelled")
                return False
            
            print("\nDeleting products...")
            db.session.execute(text("DELETE FROM products"))
            db.session.commit()
            
            # Verify
            result = db.session.execute(text("SELECT COUNT(*) FROM products")).fetchone()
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
    success = cleanup_products()
    if not success:
        exit(1)
