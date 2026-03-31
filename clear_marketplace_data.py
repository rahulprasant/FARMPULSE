"""
Clear all marketplace sample/test data
"""
import sqlite3
import os

DB_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'instance', 'agriconnect.db')

def clear_marketplace_data():
    """Clear all marketplace data (orders, inventory, products)"""
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()
    
    try:
        # Clear in order of dependencies
        tables = [
            'consumer_orders',
            'distributor_inventory', 
            'distributor_orders',
            'farmer_products'
        ]
        
        print("Clearing marketplace data...")
        for table in tables:
            cursor.execute(f'DELETE FROM {table}')
            count = cursor.rowcount
            print(f"  ✓ Cleared {count} records from {table}")
        
        conn.commit()
        print("\n✅ All marketplace data cleared successfully!")
        print("\nThe marketplace is now empty and ready for real farmer products.")
        print("\nFarmers can now:")
        print("  1. Login to their account")
        print("  2. Go to 'Sell Products' to list items")
        print("  3. Products will appear in distributor's 'Buy from Farmers' page")
        
    except Exception as e:
        conn.rollback()
        print(f"\n❌ Error clearing data: {e}")
    finally:
        conn.close()

if __name__ == '__main__':
    print("="*60)
    print("CLEAR MARKETPLACE DATA")
    print("="*60)
    print()
    
    response = input("This will delete all marketplace data. Continue? (yes/no): ")
    if response.lower() == 'yes':
        clear_marketplace_data()
    else:
        print("Operation cancelled.")
