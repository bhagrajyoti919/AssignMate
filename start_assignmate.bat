@echo off
cd /d "C:\Users\swara\AssignMate"
call assignmate_env\Scripts\activate.bat
echo Starting AssignMate Backend...
python app.py
pause
