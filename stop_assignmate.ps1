# AssignMate Stop Script
$AssignMateDir = "C:\Users\swara\AssignMate"
$PidFile = "$AssignMateDir\assignmate.pid"

Write-Host "Stopping AssignMate Backend..." -ForegroundColor Yellow

if (Test-Path $PidFile) {
    $SavedPID = Get-Content $PidFile -ErrorAction SilentlyContinue
    
    if ($SavedPID) {
        try {
            $Process = Get-Process -Id $SavedPID -ErrorAction Stop
            Stop-Process -Id $SavedPID -Force
            Write-Host "AssignMate Backend (PID: $SavedPID) stopped successfully!" -ForegroundColor Green
            Remove-Item $PidFile -Force
        }
        catch {
            Write-Host "Process with PID $SavedPID not found or already stopped." -ForegroundColor Orange
            Remove-Item $PidFile -Force -ErrorAction SilentlyContinue
        }
    }
} else {
    Write-Host "No PID file found. Trying to stop all Python processes running AssignMate..." -ForegroundColor Orange
    
    # Try to find and stop python processes running app.py
    $PythonProcesses = Get-Process python -ErrorAction SilentlyContinue | Where-Object {
        $_.CommandLine -like "*app.py*" -or $_.ProcessName -eq "python"
    }
    
    if ($PythonProcesses) {
        foreach ($proc in $PythonProcesses) {
            try {
                Stop-Process -Id $proc.Id -Force
                Write-Host "Stopped Python process (PID: $($proc.Id))" -ForegroundColor Green
            }
            catch {
                Write-Host "Could not stop process PID: $($proc.Id)" -ForegroundColor Red
            }
        }
    } else {
        Write-Host "No Python processes found running AssignMate." -ForegroundColor Gray
    }
}

Write-Host "AssignMate Backend shutdown complete." -ForegroundColor Green
