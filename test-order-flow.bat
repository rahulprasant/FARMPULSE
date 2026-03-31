@echo off
echo ================================================================================
echo CONSUMER ORDER FLOW - QUICK TEST
echo ================================================================================
echo.

echo [1/3] Checking components...
python -c "from app import app; routes = [r.rule for r in app.url_map.iter_rules() if 'place-order' in r.rule or 'consumer-orders' in r.rule]; print(f'API Endpoints: {len(routes)} found'); [print(f'  - {r}') for r in routes]"

echo.
echo [2/3] Checking database...
python -c "from app import app, DistributorInventory, User; [print(f'Products: {DistributorInventory.query.filter_by(status=\"available\").count()}'), print(f'Consumers: {User.query.filter_by(role=\"consumer\").count()}'), print(f'Distributors: {User.query.filter_by(role=\"distributor\").count()}')]"

echo.
echo [3/3] Ready to test!
echo.
echo ================================================================================
echo MANUAL TEST STEPS:
echo ================================================================================
echo.
echo 1. START: Run ".\restart-servers.bat" or "npm run dev"
echo.
echo 2. CONSUMER TEST:
echo    - Open http://localhost:5173
echo    - Login as consumer
echo    - Click "Shop Products"
echo    - Click "Order Now" on any product
echo    - Enter quantity and click "Place Order"
echo.
echo 3. DISTRIBUTOR TEST:
echo    - Logout and login as distributor
echo    - Click "Orders" in sidebar
echo    - See the new order in Pending tab
echo    - Click "Accept Order"
echo    - Verify inventory reduced in "My Inventory"
echo.
echo ================================================================================
echo All components ready! Start servers and test.
echo ================================================================================
pause
