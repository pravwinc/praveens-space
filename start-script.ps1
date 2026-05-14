# Get the root directory where the script is located
$root = $PSScriptRoot

# Start the Backend in a new window
Write-Host "Launching Backend..." -ForegroundColor Cyan
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$root/backend'; .\venv\Scripts\activate; uvicorn main:app --reload"

# Start the Frontend in a new window
Write-Host "Launching Frontend..." -ForegroundColor Magenta
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$root/frontend'; npm start"