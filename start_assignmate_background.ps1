# AssignMate Background Startup Script
$AssignMateDir = "C:\Users\swara\AssignMate"
$VenvPath = "$AssignMateDir\assignmate_env\Scripts\Activate.ps1"
$LogFile = "$AssignMateDir\assignmate.log"

Write-Host "Starting AssignMate Backend in background..." -ForegroundColor Green

# Change to AssignMate directory
Set-Location $AssignMateDir

# Start the process in background
$ProcessArgs = @{
    FilePath = "powershell"
    ArgumentList = "-Command", "& '$VenvPath'; python app.py > '$LogFile' 2>&1"
    WindowStyle = "Hidden"
    PassThru = $true
}

$Process = Start-Process @ProcessArgs

Write-Host "AssignMate Backend started with PID: $($Process.Id)" -ForegroundColor Yellow
Write-Host "Backend is running at: http://127.0.0.1:5000" -ForegroundColor Cyan
Write-Host "Logs are being written to: $LogFile" -ForegroundColor Gray
Write-Host ""
Write-Host "To stop the backend, use: Stop-Process -Id $($Process.Id)" -ForegroundColor Red
Write-Host "Or check running processes with: Get-Process python" -ForegroundColor Gray

# Save PID for easy stopping later
$Process.Id | Out-File -FilePath "$AssignMateDir\assignmate.pid" -Encoding ASCII

Write-Host ""
Write-Host "AssignMate Backend is now running in the background!" -ForegroundColor Green
