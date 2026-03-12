@echo off
REM Start all required services for the Document Storage System
REM This batch file starts:
REM   1. Backend Node Service on port 4000
REM   2. Frontend React Service on port 3000

echo.
echo ========================================
echo  Document Storage System
echo  Service Startup Script
echo ========================================
echo.

REM Check if Node.js is installed

REM Check if Node.js is installed
where node >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo ERROR: Node.js is not installed or not in PATH
    echo Please install Node.js from https://nodejs.org/
    pause
    exit /b 1
)

REM Start Backend
echo.
echo [1/2] Starting Backend Node Service on port 4000...
start "Backend Service" cmd /k "cd backend-node && npm start"
timeout /t 2 /nobreak

REM Start Frontend
echo.
echo [2/2] Starting Frontend React Service on port 3000...
start "Frontend Service" cmd /k "cd frontend && npm start"

echo.
echo ========================================
echo  Services Starting...
echo ========================================
echo.
echo Backend API:     http://localhost:4000
echo Frontend UI:     http://localhost:3000
echo.
echo Press any key in any service window to stop it.
echo ========================================
echo.
pause
