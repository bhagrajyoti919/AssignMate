@echo off
echo Starting HandWriteAI...
echo.

REM Check if Python is installed
python --version >nul 2>&1
if %errorlevel% neq 0 (
    echo Error: Python is not installed or not in PATH.
    echo Please install Python 3.8+ and try again.
    pause
    exit /b 1
)

REM Check if virtual environment exists
if not exist "handwrite_ai_env" (
    echo Creating virtual environment...
    python -m venv handwrite_ai_env
    if %errorlevel% neq 0 (
        echo Error: Failed to create virtual environment.
        pause
        exit /b 1
    )
)

REM Activate virtual environment
echo Activating virtual environment...
call handwrite_ai_env\Scripts\activate.bat

REM Check if requirements are installed
echo Checking dependencies...
pip show flask >nul 2>&1
if %errorlevel% neq 0 (
    echo Installing dependencies...
    pip install -r requirements.txt
    if %errorlevel% neq 0 (
        echo Error: Failed to install dependencies.
        pause
        exit /b 1
    )
)

REM Create necessary directories
if not exist "uploads" mkdir uploads
if not exist "outputs" mkdir outputs

REM Start the Flask application
echo.
echo Starting Flask server...
echo Frontend will be available at: http://localhost:5000
echo Backend API will be available at: http://localhost:5000/api
echo.
echo Press Ctrl+C to stop the server
echo.

start "" "index.html"
python app.py

pause
