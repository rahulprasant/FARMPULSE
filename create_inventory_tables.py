from app import app, db

with app.app_context():
    print("Creating distributor_inventory and consumer_orders tables...")
    
    # Create all tables defined in models
    db.create_all()
    
    print("✅ Tables created successfully!")
    
    # Verify tables were created
    from sqlalchemy import inspect
    inspector = inspect(db.engine)
    tables = inspector.get_table_names()
    
    print("\nTables in database:")
    for table in sorted(tables):
        print(f"  - {table}")
    
    if 'distributor_inventory' in tables:
        print("\n✅ distributor_inventory table created!")
    if 'consumer_orders' in tables:
        print("✅ consumer_orders table created!")
