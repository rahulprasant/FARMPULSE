@echo off
REM FarmPulse Server Startup Script
REM Safely starts the Flask development server

setlocal enabledelayedexpansion

echo.
echo ========================================
echo FarmPulse Server Startup
echo ========================================
echo.

REM Kill any orphaned Python processes
echo Checking for orphaned processes...
taskkill /F /IM python.exe >nul 2>&1
if errorlevel 1 (
    echo No orphaned processes found
) else (
    echo Cleaning up orphaned Python processes...
    timeout /t 2 /nobreak >nul
)
echo.

REM Set environment variables
set FLASK_DEBUG=1
set FLASK_ENV=development
set HOST=127.0.0.1
set PORT=5000

echo Environment variables set:
echo   FLASK_DEBUG=%FLASK_DEBUG%
echo   FLASK_ENV=%FLASK_ENV%
echo   HOST=%HOST%
echo   PORT=%PORT%
echo.

REM Check Python installation
python --version >nul 2>&1
if errorlevel 1 (
    echo ERROR: Python is not installed or not in PATH
    pause
    exit /b 1
)

echo Starting Flask server...
echo Server will run on: http://%HOST%:%PORT%
echo.
echo Press CTRL+C to stop the server cleanly
echo ========================================
echo.

REM Start the Flask server
python app.py

REM Cleanup on exit
echo.
echo ========================================
echo Server stopped
echo ========================================
pause
