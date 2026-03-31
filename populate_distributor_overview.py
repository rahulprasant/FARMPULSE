"""
Populate all data for the Distributor Overview page.
Fills: inventory, orders, and updates product prices to realistic values.
Uses the actual database: instance/agriconnect.db
"""

import sqlite3
import random
from datetime import datetime, timedelta

DB_PATH = 'instance/agriconnect.db'

# Main distributor user
DISTRIBUTOR_ID = 'ab9b7460-e35c-4e5a-910f-b77095884c8a'
# Consumer user
CONSUMER_ID = 'd325a07c-4619-436e-ba7f-d19adfbbe8b5'

def run():
    conn = sqlite3.connect(DB_PATH)
    c = conn.cursor()

    print("=" * 60)
    print("POPULATING DISTRIBUTOR OVERVIEW PAGE DATA")
    print("=" * 60)

    # ------------------------------------------------------------------
    # 1. Add `status` column to inventory table if missing
    # ------------------------------------------------------------------
    c.execute("PRAGMA table_info(inventory)")
    columns = [col[1] for col in c.fetchall()]
    if 'status' not in columns:
        c.execute("ALTER TABLE inventory ADD COLUMN status VARCHAR(50) DEFAULT 'in_stock'")
        print("[+] Added 'status' column to inventory table")
    else:
        print("[=] 'status' column already exists in inventory table")

    # ------------------------------------------------------------------
    # 2. Update product prices to realistic Indian market prices (per kg)
    # ------------------------------------------------------------------
    realistic_prices = {
        'Tomatoes': 40.00,
        'Potatoes': 25.00,
        'Apples': 150.00,
        'Wheat': 28.00,
        'Rice': 45.00,
        'Corn': 22.00,
        'Onions': 35.00,
        'Carrots': 50.00,
    }

    c.execute("SELECT id, name, current_price FROM products")
    products = c.fetchall()
    for pid, pname, pprice in products:
        new_price = realistic_prices.get(pname)
        if new_price and (pprice is None or float(pprice) < 10):
            c.execute("UPDATE products SET current_price = ? WHERE id = ?", (new_price, pid))
            print(f"  Updated {pname}: ₹{pprice} -> ₹{new_price}")

    conn.commit()

    # Reload products with updated prices
    c.execute("SELECT id, name, current_price, category FROM products")
    products = c.fetchall()  # (id, name, price, category)
    print(f"\n[=] {len(products)} products available")

    # ------------------------------------------------------------------
    # 3. Populate INVENTORY table for the distributor
    # ------------------------------------------------------------------
    # Clear existing inventory for this distributor to avoid duplicates
    c.execute("DELETE FROM inventory WHERE distributor_id = ?", (DISTRIBUTOR_ID,))

    inventory_data = []
    statuses_map = {
        'Tomatoes': (320, 'in_stock'),
        'Potatoes': (480, 'in_stock'),
        'Apples': (85, 'low_stock'),
        'Wheat': (1200, 'in_stock'),
        'Rice': (950, 'in_stock'),
        'Corn': (200, 'in_stock'),
        'Onions': (45, 'low_stock'),
        'Carrots': (0, 'out_of_stock'),
    }

    for pid, pname, pprice, pcat in products:
        qty, status = statuses_map.get(pname, (random.randint(50, 500), 'in_stock'))
        c.execute(
            "INSERT INTO inventory (distributor_id, product_id, quantity, status) VALUES (?, ?, ?, ?)",
            (DISTRIBUTOR_ID, pid, qty, status)
        )
        inventory_data.append((pid, pname, qty, status, pprice))

    conn.commit()
    print(f"\n[+] Created {len(inventory_data)} inventory items:")
    for pid, pname, qty, status, price in inventory_data:
        print(f"    {pname:12s} | Qty: {qty:5d} | Status: {status:12s} | Price: ₹{float(price):,.2f}/kg")

    # ------------------------------------------------------------------
    # 4. Populate ORDERS table for the distributor
    # ------------------------------------------------------------------
    # Clear existing orders for this distributor to avoid duplicates
    c.execute("DELETE FROM orders WHERE distributor_id = ?", (DISTRIBUTOR_ID,))

    now = datetime.utcnow()
    order_templates = [
        # (product_name, quantity, status, days_ago)
        ('Tomatoes', 25, 'pending', 0),
        ('Rice', 100, 'pending', 1),
        ('Potatoes', 50, 'pending', 1),
        ('Wheat', 200, 'processing', 2),
        ('Onions', 30, 'processing', 3),
        ('Apples', 15, 'processing', 3),
        ('Corn', 40, 'processing', 4),
        ('Rice', 150, 'delivered', 5),
        ('Tomatoes', 60, 'delivered', 7),
        ('Potatoes', 80, 'delivered', 8),
        ('Wheat', 300, 'delivered', 10),
        ('Apples', 20, 'delivered', 12),
        ('Onions', 55, 'delivered', 14),
        ('Carrots', 35, 'delivered', 15),
        ('Rice', 120, 'delivered', 18),
        ('Corn', 90, 'delivered', 20),
        ('Tomatoes', 45, 'delivered', 22),
        ('Potatoes', 100, 'delivered', 25),
    ]

    # build product name -> id+price map
    prod_map = {pname: (pid, float(pprice) if pprice else 0) for pid, pname, pprice, _ in products}

    orders_created = 0
    for pname, qty, status, days_ago in order_templates:
        if pname not in prod_map:
            continue
        pid, price = prod_map[pname]
        total = round(qty * price, 2)
        created = now - timedelta(days=days_ago, hours=random.randint(0, 12))
        c.execute(
            "INSERT INTO orders (customer_id, distributor_id, product_id, quantity, total_price, status, created_at) "
            "VALUES (?, ?, ?, ?, ?, ?, ?)",
            (CONSUMER_ID, DISTRIBUTOR_ID, pid, qty, total, status, created)
        )
        orders_created += 1

    conn.commit()
    print(f"\n[+] Created {orders_created} orders:")

    # Summary
    pending = sum(1 for _, _, s, _ in order_templates if s == 'pending')
    processing = sum(1 for _, _, s, _ in order_templates if s == 'processing')
    delivered = sum(1 for _, _, s, _ in order_templates if s == 'delivered')
    print(f"    Pending:    {pending}")
    print(f"    Processing: {processing}")
    print(f"    Delivered:  {delivered}")

    # ------------------------------------------------------------------
    # 5. Calculate and display expected overview stats
    # ------------------------------------------------------------------
    print("\n" + "=" * 60)
    print("EXPECTED DISTRIBUTOR OVERVIEW STATS")
    print("=" * 60)

    total_items = len(inventory_data)
    total_quantity = sum(qty for _, _, qty, _, _ in inventory_data)
    total_value = sum(qty * float(price) for _, _, qty, _, price in inventory_data)
    low_stock = sum(1 for _, _, _, s, _ in inventory_data if s == 'low_stock')
    out_of_stock = sum(1 for _, _, _, s, _ in inventory_data if s == 'out_of_stock')

    print(f"  Active Shipments (processing): {processing}")
    print(f"  Pending Orders:                {pending}")
    print(f"  Total Stock Value:             ₹{total_value:,.2f} (₹{total_value/100000:.1f}L)")
    print(f"  Low Stock Alerts:              {low_stock + out_of_stock} ({out_of_stock} out of stock)")
    print(f"  Total Orders:                  {orders_created}")
    print(f"  Total Items in Inventory:      {total_items}")
    print(f"  Total Quantity:                {total_quantity}")

    print("\n  Inventory Table Preview:")
    for pid, pname, qty, status, price in inventory_data:
        print(f"    #{str(pid).zfill(4)} {pname:12s} | {qty:5d} units | {status}")

    print("\n" + "=" * 60)
    print("ALL DATA POPULATED SUCCESSFULLY!")
    print("=" * 60)
    print("\nLogin as distributor (rahulprasant4@gmail.com) and")
    print("navigate to the Overview page to see the data.")

    conn.close()


if __name__ == '__main__':
    run()
