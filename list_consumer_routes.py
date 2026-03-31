"""List all Flask routes"""
from app import app

print("All Flask routes containing 'consumer':")
print("=" * 80)
for rule in app.url_map.iter_rules():
    if 'consumer' in rule.rule.lower():
        print(f"{rule.rule:60} {rule.methods}")
