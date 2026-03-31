# FarmPulse Server Startup Script
# Safely starts the Flask development server with proper cleanup

param(
    [int]$Port = 5000,
    [string]$Host = "127.0.0.1"
)

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "FarmPulse Server Startup" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# Clean up any orphaned processes before starting
function Cleanup-OldProcesses {
    Write-Host "Checking for orphaned Python processes..." -ForegroundColor Yellow
    
    $pythonProcs = Get-Process python -ErrorAction SilentlyContinue
    if ($pythonProcs) {
        Write-Host "Found $($pythonProcs.Count) Python process(es)" -ForegroundColor Yellow
        
        # Kill gracefully with timeout
        foreach ($proc in $pythonProcs) {
            Write-Host "  Terminating PID $($proc.Id)..." -ForegroundColor Gray
            try {
                $proc | Stop-Process -Force -ErrorAction SilentlyContinue
            } catch {
                Write-Host "    Warning: Could not terminate PID $($proc.Id)" -ForegroundColor Yellow
            }
        }
        
        Start-Sleep -Seconds 2
        Write-Host "Cleanup complete" -ForegroundColor Green
    } else {
        Write-Host "No orphaned processes found" -ForegroundColor Green
    }
    Write-Host ""
}

# Set environment variables
function Setup-Environment {
    Write-Host "Setting up environment..." -ForegroundColor Yellow
    
    $env:FLASK_DEBUG = "1"
    $env:FLASK_ENV = "development"
    $env:HOST = $Host
    $env:PORT = $Port
    
    Write-Host "  FLASK_DEBUG: $env:FLASK_DEBUG" -ForegroundColor Gray
    Write-Host "  FLASK_ENV: $env:FLASK_ENV" -ForegroundColor Gray
    Write-Host "  HOST: $env:HOST" -ForegroundColor Gray
    Write-Host "  PORT: $env:PORT" -ForegroundColor Gray
    Write-Host "Environment setup complete" -ForegroundColor Green
    Write-Host ""
}

# Verify dependencies
function Check-Dependencies {
    Write-Host "Checking dependencies..." -ForegroundColor Yellow
    
    $pythonExists = $false
    $pipExists = $false
    
    try {
        $pythonVersion = python --version 2>&1
        $pythonExists = $?
        Write-Host "  Python: $pythonVersion" -ForegroundColor Green
    } catch {
        Write-Host "  Python: NOT FOUND" -ForegroundColor Red
        return $false
    }
    
    try {
        $pipVersion = pip --version 2>&1
        $pipExists = $?
        Write-Host "  Pip: $pipVersion" -ForegroundColor Green
    } catch {
        Write-Host "  Pip: NOT FOUND" -ForegroundColor Red
        return $false
    }
    
    Write-Host "Dependencies check complete" -ForegroundColor Green
    Write-Host ""
    
    return $pythonExists -and $pipExists
}

# Main startup flow
function Start-Server {
    Write-Host "Starting Flask server..." -ForegroundColor Yellow
    Write-Host "Server will run on: http://$Host`:$Port" -ForegroundColor Cyan
    Write-Host ""
    Write-Host "Press CTRL+C to stop the server cleanly" -ForegroundColor Yellow
    Write-Host "========================================" -ForegroundColor Cyan
    Write-Host ""
    
    try {
        # Start the Flask server
        & python app.py
    } catch {
        Write-Host "ERROR: Failed to start server" -ForegroundColor Red
        Write-Host $_.Exception.Message
        exit 1
    }
}

# Handle graceful shutdown
$global:ShutdownRequested = $false

Register-EngineEvent -SourceIdentifier PowerShell.Exiting -Action {
    if (-not $global:ShutdownRequested) {
        $global:ShutdownRequested = $true
        Write-Host ""
        Write-Host "========================================" -ForegroundColor Yellow
        Write-Host "Shutting down server gracefully..." -ForegroundColor Yellow
        Write-Host "========================================" -ForegroundColor Yellow
    }
}

# Execute startup sequence
try {
    # Change to project directory
    $projectRoot = Split-Path -Parent $MyInvocation.MyCommand.Path
    Set-Location $projectRoot
    
    # Run cleanup and setup
    Cleanup-OldProcesses
    Setup-Environment
    Check-Dependencies | Out-Null
    
    # Start the server
    Start-Server
}
catch {
    Write-Host ""
    Write-Host "ERROR: $($_.Exception.Message)" -ForegroundColor Red
    exit 1
}
finally {
    Write-Host ""
    Write-Host "========================================" -ForegroundColor Green
    Write-Host "Server stopped" -ForegroundColor Green
    Write-Host "========================================" -ForegroundColor Green
}
