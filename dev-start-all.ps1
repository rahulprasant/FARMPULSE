# FARM PULSE - Start All Development Servers
# Runs all 4 Vite dev servers and displays all URLs

Write-Host "===============================================" -ForegroundColor Green
Write-Host "FARM PULSE - Development Environment Startup" -ForegroundColor Green
Write-Host "===============================================" -ForegroundColor Green
Write-Host ""

# Activate Python virtual environment
Write-Host "[1/6] Activating Python environment..." -ForegroundColor Cyan
& ".\.venv-1\Scripts\Activate.ps1"
Write-Host "✓ Python environment activated" -ForegroundColor Green
Write-Host ""

# Start Flask backend
Write-Host "[2/6] Starting Flask backend (port 5000)..." -ForegroundColor Cyan
Start-Job -ScriptBlock { 
    Set-Location "C:\Project Rahul\FARM PULSE MAIN\FARM PULSE"
    & ".\.venv-1\Scripts\Activate.ps1"
    python app.py 
} -Name "flask-backend" | Out-Null
Write-Host "✓ Flask starting on port 5000..." -ForegroundColor Green
Write-Host ""

# Wait a moment for Flask to start
Start-Sleep -Seconds 3

# Start main app (port 5173)
Write-Host "[3/6] Starting Main App (port 5173)..." -ForegroundColor Cyan
Start-Job -ScriptBlock { 
    Set-Location "C:\Project Rahul\FARM PULSE MAIN\FARM PULSE"
    npm run dev:frontend
} -Name "app-5173" | Out-Null
Write-Host "✓ Main App starting on port 5173..." -ForegroundColor Green
Write-Host ""

# Start Delivery App (port 5174)
Write-Host "[4/6] Starting Delivery App (port 5174)..." -ForegroundColor Cyan
Start-Job -ScriptBlock { 
    Set-Location "C:\Project Rahul\FARM PULSE MAIN\FARM PULSE"
    npm run dev:delivery
} -Name "app-5174" | Out-Null
Write-Host "✓ Delivery App starting on port 5174..." -ForegroundColor Green
Write-Host ""

# Start Admin Panel (port 5178)
Write-Host "[5/6] Starting Admin Panel (port 5178)..." -ForegroundColor Cyan
Start-Job -ScriptBlock { 
    Set-Location "C:\Project Rahul\FARM PULSE MAIN\FARM PULSE"
    npm run dev:admin
} -Name "app-5178" | Out-Null
Write-Host "✓ Admin Panel starting on port 5178..." -ForegroundColor Green
Write-Host ""

# Start Support Console (port 5179)
Write-Host "[6/6] Starting Support Console (port 5179)..." -ForegroundColor Cyan
Start-Job -ScriptBlock { 
    Set-Location "C:\Project Rahul\FARM PULSE MAIN\FARM PULSE\support-console"
    npm run dev
} -Name "app-5179" | Out-Null
Write-Host "✓ Support Console starting on port 5179..." -ForegroundColor Green
Write-Host ""

# Wait for servers to be ready
Write-Host "Waiting for servers to initialize..." -ForegroundColor Yellow
Start-Sleep -Seconds 5

Write-Host ""
Write-Host "===============================================" -ForegroundColor Green
Write-Host "✓ ALL DEVELOPMENT SERVERS STARTED" -ForegroundColor Green
Write-Host "===============================================" -ForegroundColor Green
Write-Host ""

Write-Host "📱 APPLICATION URLS:" -ForegroundColor Cyan
Write-Host "  • Main App (5173):        http://localhost:5173/" -ForegroundColor White
Write-Host "  • Delivery App (5174):    http://localhost:5174/" -ForegroundColor White
Write-Host "  • Admin Panel (5178):     http://localhost:5178/" -ForegroundColor White
Write-Host "  • Support Console (5179): http://localhost:5179/" -ForegroundColor White
Write-Host ""

Write-Host "🖥️  BACKEND:" -ForegroundColor Cyan
Write-Host "  • Flask API (5000):       http://localhost:5000/" -ForegroundColor White
Write-Host ""

Write-Host "📊 RUNNING PROCESSES:" -ForegroundColor Cyan
Get-Job | Format-Table -Property Name, State, StartTime -AutoSize
Write-Host ""

Write-Host "ℹ️  Tips:" -ForegroundColor Yellow
Write-Host "  • All servers are running in background jobs" -ForegroundColor Gray
Write-Host "  • Use 'Get-Job' to view all running servers" -ForegroundColor Gray
Write-Host "  • Use 'Stop-Job -Name <name>' to stop a specific server" -ForegroundColor Gray
Write-Host "  • Use 'Stop-Job -Name flask-backend' to stop Flask" -ForegroundColor Gray
Write-Host "  • Close this PowerShell window to stop all servers" -ForegroundColor Gray
Write-Host ""

# Keep the main thread running
while ($true) {
    Start-Sleep -Seconds 10
    # Optional: You could add health checks here
}
