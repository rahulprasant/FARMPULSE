@echo off
echo Stopping any running Python processes...
taskkill /F /IM python.exe 2>nul
timeout /t 2 /nobreak >nul

echo Clearing Python cache...
if exist __pycache__ rmdir /s /q __pycache__
if exist server\__pycache__ rmdir /s /q server\__pycache__

echo Starting Flask server directly...
python app.py
