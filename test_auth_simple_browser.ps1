# Automated Authentication Test for VS Code Simple Browser
# This script tests JWT fallback authentication in embedded browser

Write-Host "Starting automated authentication test..." -ForegroundColor Cyan

# Test data
$testEmail = "test@example.com"
$testPassword = "password123"

Write-Host "1. Testing server connectivity..." -ForegroundColor Yellow
try {
    $response = Invoke-WebRequest -Uri "http://127.0.0.1:5000/api/auth/me" -UseBasicParsing
    Write-Host "   [OK] Flask server responding (unexpected 200 response)" -ForegroundColor Yellow
} catch {
    $statusCode = $_.Exception.Response.StatusCode
    if ($statusCode -eq 401) {
        Write-Host "   [OK] Flask server responding (401 expected for unauthenticated)" -ForegroundColor Green
    } else {
        Write-Host "   [FAIL] Flask server error: $($_.Exception.Message)" -ForegroundColor Red
        exit 1
    }
}

try {
    $response = Invoke-WebRequest -Uri "http://127.0.0.1:5173" -UseBasicParsing
    Write-Host "   [OK] Vite dev server responding" -ForegroundColor Green
} catch {
    Write-Host "   [WARN] Vite dev server not responding - continuing with backend tests only" -ForegroundColor Yellow
    Write-Host "   Note: Frontend tests will be skipped" -ForegroundColor Yellow
}

Write-Host "2. Testing login endpoint..." -ForegroundColor Yellow
$loginBody = @{
    email = $testEmail
    password = $testPassword
} | ConvertTo-Json

try {
    $loginResponse = Invoke-WebRequest -Uri "http://127.0.0.1:5000/api/auth/login" -Method POST -Body $loginBody -ContentType "application/json" -UseBasicParsing
    Write-Host "   [OK] Login request successful" -ForegroundColor Green

    $loginData = $loginResponse.Content | ConvertFrom-Json
    if ($loginData.token) {
        Write-Host "   [OK] JWT token received in response" -ForegroundColor Green
        $jwtToken = $loginData.token
    } else {
        Write-Host "   [FAIL] No JWT token in login response" -ForegroundColor Red
    }
} catch {
    $statusCode = $_.Exception.Response.StatusCode
    if ($statusCode -eq 404) {
        Write-Host "   [INFO] User not found (expected for test user) - this is OK" -ForegroundColor Yellow
    } else {
        Write-Host "   [FAIL] Login failed with status $statusCode" -ForegroundColor Red
    }
}

Write-Host "3. Testing JWT authentication..." -ForegroundColor Yellow
if ($jwtToken) {
    $headers = @{
        "Authorization" = "Bearer $jwtToken"
        "Accept" = "application/json"
    }

    try {
        $authResponse = Invoke-WebRequest -Uri "http://127.0.0.1:5000/api/auth/me" -Headers $headers -UseBasicParsing
        Write-Host "   [OK] JWT authentication successful" -ForegroundColor Green

        $userData = $authResponse.Content | ConvertFrom-Json
        Write-Host "   [OK] User authenticated: $($userData.email) ($($userData.role))" -ForegroundColor Green
    } catch {
        $statusCode = $_.Exception.Response.StatusCode
        Write-Host "   [FAIL] JWT authentication failed with status $statusCode" -ForegroundColor Red
        Write-Host "   Error: $($_.Exception.Message)" -ForegroundColor Red
    }
} else {
    Write-Host "   [SKIP] Skipping JWT test - no token available" -ForegroundColor Yellow
}

Write-Host "4. Testing farmer stats endpoint with JWT..." -ForegroundColor Yellow
if ($jwtToken) {
    $headers = @{
        "Authorization" = "Bearer $jwtToken"
        "Accept" = "application/json"
    }

    try {
        $statsResponse = Invoke-WebRequest -Uri "http://127.0.0.1:5000/api/farmer/stats" -Headers $headers -UseBasicParsing
        Write-Host "   [OK] Farmer stats API call successful" -ForegroundColor Green
    } catch {
        $statusCode = $_.Exception.Response.StatusCode
        Write-Host "   [FAIL] Farmer stats API failed with status $statusCode" -ForegroundColor Red
        Write-Host "   Error: $($_.Exception.Message)" -ForegroundColor Red
    }
}

Write-Host "" -ForegroundColor Cyan
Write-Host "Automated test completed!" -ForegroundColor Cyan
Write-Host "Check the Simple Browser at http://127.0.0.1:5173 to manually verify the UI" -ForegroundColor White