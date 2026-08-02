@echo off
REM ============================================================
REM  TruthLens - Frontend Setup (installs npm dependencies)
REM  Handles PATH and OneDrive file-lock issues automatically
REM ============================================================
cd /d "%~dp0frontend"

REM Make sure Node.js is on PATH
set PATH=C:\Program Files\nodejs;%PATH%
node --version
if errorlevel 1 (
    echo.
    echo ERROR: Node.js was not found. Install it from https://nodejs.org and try again.
    pause
    exit /b 1
)

REM Remove any partial node_modules that may have failed before
if exist node_modules (
    echo Cleaning up previous node_modules...
    rmdir /s /q node_modules
)

echo Installing npm dependencies (this may take a few minutes)...
call npm install --no-audit --no-fund

if errorlevel 1 (
    echo.
    echo npm install failed. Try running this script again.
    pause
    exit /b 1
)

echo.
echo ============================================
echo  Frontend dependencies installed successfully!
echo  Run run_frontend.bat to start the app.
echo ============================================
pause

