@echo off
REM Web-Canvas Development Server Starter (Windows Command Prompt)
REM This script runs both the Flask API server and Vite dev server
REM It requires npm and python to be installed and in PATH

setlocal enabledelayedexpansion
cd /d "%~dp0"

echo.
echo ============================================================
echo   Web-Canvas Development Environment
echo ============================================================
echo.
echo This script will start both:
echo   1. Vite Dev Server (Port 5173) - Frontend with hot reload
echo   2. Flask API Server (Port 5000) - Backend API
echo.
echo Important:
echo   - Access the app at: http://127.0.0.1:5173
echo   - DO NOT access port 5000 directly in development mode
echo   - Vite will proxy API requests to Flask automatically
echo.

REM Check Python
where python >nul 2>nul
if %errorlevel% neq 0 (
    echo ERROR: Python is not installed or not in PATH
    echo Install Python from https://www.python.org/downloads/
    pause
    exit /b 1
)

REM Check Node/npm
where npm >nul 2>nul
if %errorlevel% neq 0 (
    echo ERROR: npm is not installed or not in PATH
    echo Install Node.js from https://nodejs.org/
    pause
    exit /b 1
)

echo Checking setup...
python verify_setup.py
if %errorlevel% neq 0 (
    echo.
    echo Setup verification failed. Please fix the issues above.
    pause
    exit /b 1
)

echo.
echo Press any key to start the servers...
pause

REM Kill any existing processes on ports 5000 and 5173
echo.
echo Cleaning up old processes...
for /f "tokens=5" %%a in ('netstat -ano ^| findstr :5000') do (
    taskkill /PID %%a /F 2>nul
)
for /f "tokens=5" %%a in ('netstat -ano ^| findstr :5173') do (
    taskkill /PID %%a /F 2>nul
)

REM Start Vite dev server in a new window
echo.
echo Starting Vite Dev Server (Port 5173)...
start "Vite Dev Server" cmd /k "npm run dev"
timeout /t 3 /nobreak

REM Start Flask API server
echo Starting Flask API Server (Port 5000)...
python app.py

REM Keep window open
pause
