@echo off
REM FARM PULSE - Automated Server & Support Console Test (Batch Version)
REM Tests all 4 dev servers and support system

setlocal enabledelayedexpansion
color 0A
cls

echo.
echo ===============================================
echo    FARM PULSE - Server Health Check
echo ===============================================
echo.

set "upCount=0"
set "downServers="

REM Define servers to test
set "servers[0]=http://127.0.0.1:5000/ | Flask Backend (5000)"
set "servers[1]=http://127.0.0.1:5173/ | Main App (5173)"
set "servers[2]=http://127.0.0.1:5174/ | Delivery App (5174)"
set "servers[3]=http://127.0.0.1:5178/ | Admin Panel (5178)"
set "servers[4]=http://127.0.0.1:5179/ | Support Console (5179)"

for /l %%i in (0,1,4) do (
    for /f "tokens=1,2 delims=|" %%a in ("!servers[%%i]!") do (
        echo Checking %%b...
        powershell -NoProfile -Command "try { $resp = Invoke-WebRequest -Uri '%%a' -TimeoutSec 3 -UseBasicParsing; exit 0 } catch { exit 1 }" >nul 2>&1
        if !errorlevel! equ 0 (
            echo   [OK] %%b is UP
            set /a upCount+=1
        ) else (
            echo   [FAIL] %%b is DOWN
            set "downServers=!downServers! %%b"
        )
    )
)

echo.
echo ===============================================
echo.
echo Server Status: %upCount%/5 running
echo.

if %upCount% equ 5 (
    echo ===============================================
    echo   PERFECT! ALL SERVERS RUNNING
    echo ===============================================
    echo.
    echo.
    echo  WEB APPLICATIONS:
    echo  ================
    echo.
    echo  Main App:        http://localhost:5173/
    echo  Delivery App:    http://localhost:5174/
    echo  Admin Panel:     http://localhost:5178/
    echo  Support Console: http://localhost:5179/  ^<--  NEW!
    echo.
    echo  API Backend:     http://localhost:5000/
    echo.
    echo ===============================================
    echo   SUPPORT CONSOLE READY
    echo ===============================================
    echo.
    echo Features:
    echo  - Admin login page with role verification
    echo  - View all support tickets from customers
    echo  - Filter tickets by status
    echo  - View ticket details and conversation history
    echo  - Reply to customer tickets
    echo  - Update ticket status
    echo.
    echo To Use:
    echo  1. Go to http://localhost:5179
    echo  2. Login with admin credentials
    echo  3. Manage customer support tickets
    echo.
    pause
) else (
    echo ===============================================
    echo   ERROR: Some servers are not running
    echo ===============================================
    echo.
    echo Failed servers:%downServers%
    echo.
    echo Please run: dev-start-all.bat
    echo.
    pause
)
