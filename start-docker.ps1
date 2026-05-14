# ============================================
# Efficiency Apps - Docker Launcher
# ============================================
# Usage: Right-click → "Run with PowerShell" or run from terminal

Write-Host ""
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "  Efficiency Apps - Docker Launcher" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# Check if Docker is running
$dockerStatus = docker info 2>&1
if ($LASTEXITCODE -ne 0) {
    Write-Host "ERROR: Docker is not running. Please start Docker Desktop first." -ForegroundColor Red
    Read-Host "Press Enter to exit"
    exit 1
}

Write-Host "Docker is running. Starting services..." -ForegroundColor Green
Write-Host ""

# Build and start all services
docker compose --env-file .env.docker up --build

# If user presses Ctrl+C, clean up
Write-Host ""
Write-Host "Services stopped." -ForegroundColor Yellow
