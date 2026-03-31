#!/usr/bin/env pwsh
<#
.SYNOPSIS
    Web-Canvas Development Server Starter (Windows PowerShell)
    
.DESCRIPTION
    Starts both the Flask API server and Vite dev server for development.
    
.EXAMPLE
    .\dev-start.ps1
#>

Set-Location $PSScriptRoot

Write-Host ""
Write-Host "============================================================"
Write-Host "  Web-Canvas Development Environment" -ForegroundColor Cyan
Write-Host "============================================================"
Write-Host ""
Write-Host "This script will start both:"
Write-Host "  1. Vite Dev Server (Port 5173) - Frontend with hot reload"
Write-Host "  2. Flask API Server (Port 5000) - Backend API"
Write-Host ""
Write-Host "Important:" -ForegroundColor Yellow
Write-Host "  - Access the app at: http://127.0.0.1:5173"
Write-Host "  - DO NOT access port 5000 directly in development mode"
Write-Host "  - Vite will proxy API requests to Flask automatically"
Write-Host ""

# Check Python
$pythonAvailable = $null -ne (Get-Command python -ErrorAction SilentlyContinue)
if (-not $pythonAvailable) {
    Write-Host "ERROR: Python is not installed or not in PATH" -ForegroundColor Red
    Write-Host "Install Python from https://www.python.org/downloads/"
    Read-Host "Press Enter to exit"
    exit 1
}

# Check Node/npm
$npmAvailable = $null -ne (Get-Command npm -ErrorAction SilentlyContinue)
if (-not $npmAvailable) {
    Write-Host "ERROR: npm is not installed or not in PATH" -ForegroundColor Red
    Write-Host "Install Node.js from https://nodejs.org/"
    Read-Host "Press Enter to exit"
    exit 1
}

Write-Host "Checking setup..." -ForegroundColor Cyan
python verify_setup.py
if ($LASTEXITCODE -ne 0) {
    Write-Host ""
    Write-Host "Setup verification failed. Please fix the issues above." -ForegroundColor Red
    Read-Host "Press Enter to exit"
    exit 1
}

Write-Host ""
Write-Host "Press any key to start the servers..." -ForegroundColor Cyan
$null = $Host.UI.RawUI.ReadKey("NoEcho,IncludeKeyDown")

# Kill any existing processes on ports 5000 and 5173
Write-Host ""
Write-Host "Cleaning up old processes..." -ForegroundColor Cyan

# Kill port 5000
$proc5000 = Get-NetTCPConnection -LocalPort 5000 -ErrorAction SilentlyContinue | Get-Process -ErrorAction SilentlyContinue
if ($proc5000) {
    $proc5000 | Stop-Process -Force
    Write-Host "Stopped process on port 5000" -ForegroundColor Green
}

# Kill port 5173
$proc5173 = Get-NetTCPConnection -LocalPort 5173 -ErrorAction SilentlyContinue | Get-Process -ErrorAction SilentlyContinue
if ($proc5173) {
    $proc5173 | Stop-Process -Force
    Write-Host "Stopped process on port 5173" -ForegroundColor Green
}

# Start Vite dev server in a new window
Write-Host ""
Write-Host "Starting Vite Dev Server (Port 5173)..." -ForegroundColor Cyan
Start-Process -FilePath "powershell.exe" -ArgumentList "-NoExit -Command `"cd '$PSScriptRoot'; npm run dev`"" -WindowStyle Normal -PassThru | Out-Null

Start-Sleep -Seconds 3

# Start Flask API server in current window
Write-Host "Starting Flask API Server (Port 5000)..." -ForegroundColor Cyan
Write-Host ""
python app.py

# Keep window open
Read-Host "Press Enter to exit"
