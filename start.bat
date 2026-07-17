@echo off
:: Guardian Dev Environment Startup Script
:: This script checks pre-requisites, installs dependencies, runs seed if database is missing, and launches both backend and frontend.

setlocal enabledelayedexpansion

cls
echo =======================================================================
echo          GUARDIAN: CAMPUS LOST ^& FOUND SaaS PORTAL LAUNCHER
echo =======================================================================
echo.

:: 1. Check Python
echo [1/5] Checking Python installation...
where python >nul 2>nul
if %errorlevel% neq 0 (
    echo [ERROR] Python is not installed or not in your PATH.
    echo Please install Python 3.10+ and check "Add python.exe to PATH" during installation.
    pause
    exit /b 1
)
python --version
echo.

:: 2. Check Node.js
echo [2/5] Checking Node.js installation...
where npm >nul 2>nul
if %errorlevel% neq 0 (
    echo [ERROR] Node.js/npm is not installed or not in your PATH.
    echo Please install Node.js - LTS version recommended - and try again.
    pause
    exit /b 1
)
call npm --version
echo.

:: 3. Setup Backend Virtual Environment
echo [3/5] Setting up Backend virtual environment...
cd backend

:: Check if .venv folder exists
if not exist .venv (
    echo [.venv not found. Creating a new virtual environment...]
    python -m venv .venv
    if !errorlevel! neq 0 (
        echo [ERROR] Failed to create Python virtual environment.
        cd ..
        pause
        exit /b 1
    )
)

:: Activate virtual environment
echo [INFO] Activating virtual environment...
call .venv\Scripts\activate
if !errorlevel! neq 0 (
    echo [ERROR] Failed to activate virtual environment.
    cd ..
    pause
    exit /b 1
)

:: Install requirements
echo [INFO] Verifying backend dependencies...
python -m pip install -r requirements.txt
if !errorlevel! neq 0 (
    echo [ERROR] Failed to install backend dependencies.
    cd ..
    pause
    exit /b 1
)

:: Check if database needs seeding
if not exist data\lostfound.db (
    echo [INFO] Database file 'data/lostfound.db' not found. Seeding database...
    python -m app.seed
    if !errorlevel! neq 0 (
        echo [WARNING] Failed to seed database. The app may start with an empty or missing database.
    )
) else (
    echo [INFO] Existing database found. Skipping seeding.
)

cd ..
echo.

:: 4. Setup Frontend Dependencies
echo [4/5] Setting up Frontend dependencies...
cd frontend

:: Check if node_modules folder exists
if not exist node_modules (
    echo [node_modules not found. Installing Node.js packages...]
    call npm install
    if !errorlevel! neq 0 (
        echo [ERROR] Failed to install frontend dependencies.
        cd ..
        pause
        exit /b 1
    )
) else (
    echo [INFO] Frontend packages already installed.
)

cd ..
echo.

:: 5. Start servers
echo [5/5] Launching Guardian servers...

:: Launch backend in a separate terminal window
start "Guardian Backend (FastAPI)" cmd /k "cd backend && call .venv\Scripts\activate && uvicorn app.main:app --reload --port 8000"

:: Launch frontend in a separate terminal window
start "Guardian Frontend (React/Vite)" cmd /k "cd frontend && call npm run dev"

echo.
echo =======================================================================
echo               SERVICES ARE NOW STARTING IN SEPARATE WINDOWS!
echo =======================================================================
echo.
echo - Backend URL:  http://localhost:8000
echo - Swagger Docs: http://localhost:8000/docs
echo - Frontend URL: http://localhost:5173
echo.
echo Press any key to open the application in your default browser...
pause >nul

:: Open browser
start http://localhost:5173

echo.
echo Launch process complete. Enjoy developing Guardian!
timeout /t 5 >nul
