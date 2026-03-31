@echo off
REM FARM PULSE - Start All Development Servers (Batch Version)
REM Run all 4 Vite dev servers and displays all URLs

color 0A
cls

echo.
echo ===============================================
echo FARM PULSE - Development Environment Startup
echo ===============================================
echo.

REM Check if support-console has node_modules
echo [SETUP] Checking support-console dependencies...
cd support-console
if not exist "node_modules" (
    echo Installing support-console dependencies...
    call npm install
    cd ..
) else (
    cd ..
    echo Support console dependencies already installed
)

echo.
echo [1/6] All servers will start in separate windows
echo.
pause

REM Start Flask backend in a new terminal
echo [2/6] Starting Flask backend (port 5000)...
start "Flask Backend" cmd /k "cd /d "%cd%" && .venv-1\Scripts\activate && python app.py"
timeout /t 2 /nobreak

REM Start main app in a new terminal
echo [3/6] Starting Main App (port 5173)...
start "Main App (5173)" cmd /k "cd /d "%cd%" && npm run dev:frontend"
timeout /t 1 /nobreak

REM Start delivery app in a new terminal
echo [4/6] Starting Delivery App (port 5174)...
start "Delivery App (5174)" cmd /k "cd /d "%cd%" && npm run dev:delivery"
timeout /t 1 /nobreak

REM Start admin panel in a new terminal
echo [5/6] Starting Admin Panel (port 5178)...
start "Admin Panel (5178)" cmd /k "cd /d "%cd%" && npm run dev:admin"
timeout /t 1 /nobreak

REM Start support console in a new terminal
echo [6/6] Starting Support Console (port 5179)...
start "Support Console (5179)" cmd /k "cd /d "%cd%" && npm run dev:support"
timeout /t 2 /nobreak

cls
color 0A
echo.
echo ===============================================
echo      ALL DEVELOPMENT SERVERS STARTED
echo ===============================================
echo.
echo.
echo  ^|^|  APPLICATION URLS:
echo  ^^
echo     Main App (5173):        http://localhost:5173/
echo     Delivery App (5174):    http://localhost:5174/
echo     Admin Panel (5178):     http://localhost:5178/
echo     Support Console (5179): http://localhost:5179/
echo.
echo  ^|^|  BACKEND:
echo  ^^
echo     Flask API (5000):       http://localhost:5000/
echo.
echo ===============================================
echo.
echo Each app is running in a separate terminal window.
echo Close any window to stop that specific server.
echo.

pause
