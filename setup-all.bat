@echo off
REM FARM PULSE - Setup Dependencies for All Apps
REM Prepares the environment before running dev servers

color 0B
cls

echo.
echo ===============================================
echo   FARM PULSE - Setup &amp; Dependency Installation
echo ===============================================
echo.

REM Setup main app dependencies
echo [1/2] Installing main app dependencies (npm install)...
call npm install
if %ERRORLEVEL% NEQ 0 (
    echo Error installing main app dependencies
    pause
    exit /b 1
)
echo OK - main app ready
echo.

REM Setup support console dependencies
echo [2/2] Installing support console dependencies...
cd support-console
call npm install
if %ERRORLEVEL% NEQ 0 (
    echo Error installing support console dependencies
    pause
    exit /b 1
)
echo OK - support console ready
cd ..
echo.

REM Check Python environment
echo [3/2] Checking Python environment...
.venv-1\Scripts\python --version
if %ERRORLEVEL% NEQ 0 (
    echo Error: Python virtual environment not found
    pause
    exit /b 1
)
echo OK - Python ready
echo.

echo ===============================================
echo      ALL DEPENDENCIES INSTALLED SUCCESSFULLY
echo ===============================================
echo.
echo You can now run: dev-start-all.bat
echo.

pause
