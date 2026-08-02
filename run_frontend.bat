@echo off
REM ============================================================
REM  TruthLens - React Frontend (Vite dev server)
REM  Start the React dev server on http://127.0.0.1:5173
REM  Requires Node.js to be installed.
REM ============================================================
cd /d "%~dp0frontend"

REM Install dependencies (first time only)
if not exist node_modules (
    echo Installing npm dependencies...
    call npm install
)

REM Start the Vite dev server
echo Starting TruthLens React app on http://127.0.0.1:5173 ...
call npm run dev
pause

