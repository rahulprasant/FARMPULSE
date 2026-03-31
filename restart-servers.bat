@echo off
echo ================================================================================
echo FARM PULSE - CLEAN RESTART
echo ================================================================================
echo.
echo [STEP 1] Stopping all node and python processes...
taskkill /F /IM node.exe >nul 2>&1
taskkill /F /IM python.exe >nul 2>&1
timeout /t 2 /nobreak >nul

echo [STEP 2] Clearing Python cache...
if exist __pycache__ rmdir /S /Q __pycache__ >nul 2>&1

echo [STEP 3] Starting development servers...
echo.
echo Starting npm run dev...
echo Wait for "Flask running on 127.0.0.1:5000" message
echo.
npm run dev
