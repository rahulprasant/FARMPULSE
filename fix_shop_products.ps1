Write-Host "================================================================================" -ForegroundColor Cyan
Write-Host "FIXING SHOP PRODUCTS - Automated Server Restart" -ForegroundColor Cyan
Write-Host "================================================================================" -ForegroundColor Cyan

Write-Host "`n[STEP 1] Stopping running development servers..." -ForegroundColor Yellow
$nodeProcesses = Get-Process -Name "node" -ErrorAction SilentlyContinue
if ($nodeProcesses) {
    Write-Host "Found $($nodeProcesses.Count) node processes. Stopping..." -ForegroundColor Yellow
    Stop-Process -Name "node" -Force -ErrorAction SilentlyContinue
    Start-Sleep -Seconds 2
    Write-Host "✓ Processes stopped" -ForegroundColor Green
} else {
    Write-Host "No node processes found" -ForegroundColor Gray
}

Write-Host "`n[STEP 2] Clearing Python cache..." -ForegroundColor Yellow
if (Test-Path "__pycache__") {
    Remove-Item -Recurse -Force "__pycache__"
    Write-Host "✓ Cache cleared" -ForegroundColor Green
} else {
    Write-Host "No cache to clear" -ForegroundColor Gray
}

Write-Host "`n[STEP 3] Verifying route exists in app.py..." -ForegroundColor Yellow
$routeExists = Select-String -Path "app.py" -Pattern "/api/consumer/distributor-products"
if ($routeExists) {
    Write-Host "✓ Route found in app.py" -ForegroundColor Green
} else {
    Write-Host "✗ Route NOT found in app.py!" -ForegroundColor Red
    exit 1
}

Write-Host "`n[STEP 4] Verifying database has products..." -ForegroundColor Yellow
& 'C:/Users/RAHUL PRASANT S/AppData/Local/Programs/Python/Python313/python.exe' -c @"
from app import app, DistributorInventory
with app.app_context():
    count = DistributorInventory.query.filter_by(status='available').count()
    print(f'✓ Found {count} available products')
    if count == 0:
        print('⚠️  Warning: No products in database!')
        exit(1)
"@

Write-Host "`n[STEP 5] Starting development server..." -ForegroundColor Yellow
Write-Host "Running: npm run dev" -ForegroundColor Cyan
Write-Host "`nServer will start in a new process. Wait 10 seconds for startup..." -ForegroundColor Yellow
Write-Host "`nAfter startup, the shop products should work!" -ForegroundColor Green
Write-Host "`nTo test manually:" -ForegroundColor Cyan
Write-Host "  1. Login as consumer" -ForegroundColor White
Write-Host "  2. Click 'Shop Products' in sidebar" -ForegroundColor White
Write-Host "  3. Should see 2 tomato products" -ForegroundColor White
Write-Host "`n================================================================================" -ForegroundColor Cyan

# Start the server
npm run dev
