@echo off
title AssignMate Server Manager
color 0A
echo.
echo ================================================================
echo                    AssignMate Server Manager
echo ================================================================
echo.

REM Get the current directory
set SCRIPT_DIR=%~dp0

REM Start backend server in new window
echo Starting Backend Server (Flask)...
start "AssignMate Backend" cmd /k "cd /d "%SCRIPT_DIR%" && python start_backend_public.py"

REM Wait a moment for backend to start
timeout /t 3 /nobreak >nul

REM Start frontend server in new window
echo Starting Frontend Server (HTTP)...
start "AssignMate Frontend" cmd /k "cd /d "%SCRIPT_DIR%" && python start_frontend_public.py"

echo.
echo ================================================================
echo                        SERVERS STARTED
echo ================================================================
echo.
echo Backend (Flask):  Running on port 5000
echo Frontend (HTTP):  Running on port 8000
echo.
echo Your local network IP will be shown in each server window.
echo Share those URLs to allow others to access your app!
echo.
echo Backend API:      http://YOUR_IP:5000
echo Frontend App:     http://YOUR_IP:8000
echo.
echo Press any key to open the frontend in your browser...
pause >nul

REM Open the frontend in default browser
start http://localhost:8000

echo.
echo Both servers are running in separate windows.
echo Close those windows to stop the servers.
echo.
pause
