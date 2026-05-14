# OCR Dependencies Setup Script
# This script downloads portable versions of Tesseract and Poppler
# and configures them for production deployment

Write-Host "=== OCR Dependencies Setup ===" -ForegroundColor Cyan
Write-Host "This will download and configure Tesseract and Poppler for portable deployment" -ForegroundColor Yellow

$BinDir = Join-Path $PSScriptRoot "bin"
$TesseractDir = Join-Path $BinDir "tesseract"
$PopplerDir = Join-Path $BinDir "poppler"

# Create bin directory
if (!(Test-Path $BinDir)) {
    Write-Host "`nCreating bin directory..." -ForegroundColor Green
    New-Item -ItemType Directory -Path $BinDir | Out-Null
}

# Download and extract Tesseract
Write-Host "`nDownloading Tesseract OCR..." -ForegroundColor Green
$TesseractUrl = "https://digi.bib.uni-mannheim.de/tesseract/tesseract-ocr-w64-setup-5.3.3.20231005.exe"
$TesseractInstaller = Join-Path $BinDir "tesseract-setup.exe"

try {
    Invoke-WebRequest -Uri $TesseractUrl -OutFile $TesseractInstaller -UseBasicParsing
    Write-Host "Tesseract downloaded successfully" -ForegroundColor Green
    
    # Extract using silent install to custom location
    Write-Host "Installing Tesseract to portable location..." -ForegroundColor Yellow
    Start-Process -FilePath $TesseractInstaller -ArgumentList "/S", "/D=$TesseractDir" -Wait
    Remove-Item $TesseractInstaller
    Write-Host "Tesseract installed to: $TesseractDir" -ForegroundColor Green
} catch {
    Write-Host "Error downloading/installing Tesseract: $_" -ForegroundColor Red
    Write-Host "You can manually download from: https://github.com/UB-Mannheim/tesseract/wiki" -ForegroundColor Yellow
}

# Download and extract Poppler
Write-Host "`nDownloading Poppler..." -ForegroundColor Green
$PopplerUrl = "https://github.com/oschwartz10612/poppler-windows/releases/download/v24.08.0-0/Release-24.08.0-0.zip"
$PopplerZip = Join-Path $BinDir "poppler.zip"

try {
    Invoke-WebRequest -Uri $PopplerUrl -OutFile $PopplerZip -UseBasicParsing
    Write-Host "Poppler downloaded successfully" -ForegroundColor Green
    
    Write-Host "Extracting Poppler..." -ForegroundColor Yellow
    Expand-Archive -Path $PopplerZip -DestinationPath $BinDir -Force
    
    # Rename extracted folder to simpler name
    $ExtractedFolder = Get-ChildItem -Path $BinDir -Filter "poppler*" -Directory | Select-Object -First 1
    if ($ExtractedFolder) {
        if (Test-Path $PopplerDir) { Remove-Item $PopplerDir -Recurse -Force }
        Move-Item -Path $ExtractedFolder.FullName -Destination $PopplerDir
    }
    
    Remove-Item $PopplerZip
    Write-Host "Poppler installed to: $PopplerDir" -ForegroundColor Green
} catch {
    Write-Host "Error downloading/extracting Poppler: $_" -ForegroundColor Red
    Write-Host "You can manually download from: https://github.com/oschwartz10612/poppler-windows/releases" -ForegroundColor Yellow
}

# Create or update .env file
Write-Host "`nConfiguring environment variables..." -ForegroundColor Green
$EnvFile = Join-Path $PSScriptRoot ".env"
$TesseractExe = Join-Path $TesseractDir "tesseract.exe"
$PopplerBin = Join-Path $PopplerDir "Library\bin"

$EnvContent = @"
# OCR Dependencies - Portable Installation
TESSERACT_PATH=$TesseractExe
POPPLER_PATH=$PopplerBin
"@

Set-Content -Path $EnvFile -Value $EnvContent
Write-Host ".env file created/updated at: $EnvFile" -ForegroundColor Green

# Install python-dotenv if not already installed
Write-Host "`nInstalling python-dotenv..." -ForegroundColor Green
& ".\venv\Scripts\pip.exe" install python-dotenv

Write-Host "`n=== Setup Complete! ===" -ForegroundColor Cyan
Write-Host "`nBinaries installed in: $BinDir" -ForegroundColor Yellow
Write-Host "Environment configured in: $EnvFile" -ForegroundColor Yellow
Write-Host "`nNOTE: The 'bin' directory is portable and can be deployed to production." -ForegroundColor Green
Write-Host "Make sure to include it when deploying your application." -ForegroundColor Green
Write-Host "`nRestart your backend server for changes to take effect." -ForegroundColor Yellow
