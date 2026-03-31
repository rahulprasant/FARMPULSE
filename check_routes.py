from app import app

print("=" * 80)
print("FLASK ROUTES CHECK")
print("=" * 80)

# Get all registered routes
routes = []
for rule in app.url_map.iter_rules():
    routes.append({
        'endpoint': rule.endpoint,
        'methods': ','.join(sorted(rule.methods - {'HEAD', 'OPTIONS'})),
        'path': rule.rule
    })

# Sort by path
routes.sort(key=lambda x: x['path'])

# Filter for consumer and distributor routes
consumer_routes = [r for r in routes if '/consumer' in r['path']]
distributor_routes = [r for r in routes if '/distributor' in r['path']]

print("\nCONSUMER ROUTES:")
print("-" * 80)
for route in consumer_routes:
    print(f"{route['methods']:10} {route['path']}")

print("\nDISTRIBUTOR ROUTES:")
print("-" * 80)
for route in distributor_routes:
    print(f"{route['methods']:10} {route['path']}")

# Check specifically for our new route
our_route = '/api/consumer/distributor-products'
found = any(r['path'] == our_route for r in routes)
print("\n" + "=" * 80)
if found:
    print(f"✅ Route {our_route} IS REGISTERED")
else:
    print(f"❌ Route {our_route} NOT FOUND")
print("=" * 80)
