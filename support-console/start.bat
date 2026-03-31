@REM Start Support Console Frontend
@REM This starts the React app on port 5179

@echo off
echo.
echo ===============================================
echo   FARM PULSE - Support Console
echo ===============================================
echo.
echo [INFO] Starting Support Console on http://localhost:5179
echo [INFO] Backend must be running on http://localhost:5000
echo [INFO] Press Ctrl+C to stop
echo.

cd /d "%~dp0support-console"

if not exist "node_modules" (
    echo [INFO] Installing dependencies...
    call npm install
)

call npm run dev
pause
