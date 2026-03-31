@echo off
REM Start Flask Development Server for FARM PULSE
REM This will run the backend API on port 5000

echo.
echo ===============================================
echo   FARM PULSE - Flask Backend Server
echo ===============================================
echo.

cd /d "%~dp0"

REM Check if venv exists
if not exist ".venv-1" (
    echo [ERROR] Virtual environment not found!
    echo [INFO] Please run: python -m venv .venv-1
    echo [INFO] Then run: .\.venv-1\Scripts\activate
    pause
    exit /b 1
)

REM Activate venv
call .venv-1\Scripts\activate.bat

REM Start Flask
echo [INFO] Starting Flask server on http://localhost:5000
echo [INFO] Press Ctrl+C to stop
echo.

python app.py

pause
