# Get-CodebaseContext.ps1
# Run this from your project root (e.g., C:\Users\Dev\canonone-apps)

$OutputPath = "codebase_context.md"
# Directories to ignore
$ExcludeDirs = @("node_modules", ".git", "bin", "obj", "dist", "build", ".next", "vendor", ".vscode", "coverage")
# Extensions to include
$IncludeExtensions = @(".ts", ".tsx", ".js", ".jsx", ".py", ".cs", ".html", ".css", ".json", ".sql", ".md", ".ps1")

# Use a safe backtick character variable to avoid syntax errors
$BT = [char]96
$TripleTick = "$BT$BT$BT"

$sb = New-Object System.Text.StringBuilder
[void]$sb.AppendLine("# Full Codebase Context")
[void]$sb.AppendLine("Generated on: $(Get-Date)")

# --- 1. Directory Tree ---
Write-Host "--- Generating Directory Tree ---" -ForegroundColor Yellow
[void]$sb.AppendLine("`n## Directory Structure")
[void]$sb.AppendLine("${TripleTick}text")

# Get current path for relative naming
$root = Get-Location
Get-ChildItem -Recurse -Directory | ForEach-Object {
    $relPath = $_.FullName.Replace($root.Path, ".")
    # Check exclusion list
    $skip = $false
    foreach ($badDir in $ExcludeDirs) {
        if ($relPath -like "*\$badDir\*") { $skip = $true; break }
    }
    if (-not $skip) {
        [void]$sb.AppendLine($relPath)
    }
}
[void]$sb.AppendLine($TripleTick)

# --- 2. File Contents ---
Write-Host "--- Processing Files ---" -ForegroundColor Yellow

# Get all files, filter by extension, exclude bad dirs
Get-ChildItem -Recurse -File | ForEach-Object {
    $ext = $_.Extension.ToLower()
    $relPath = $_.FullName.Replace($root.Path, ".")
    
    # 1. Check Exclusion
    $skip = $false
    foreach ($badDir in $ExcludeDirs) {
        if ($relPath -like "*\$badDir\*") { $skip = $true; break }
    }
    
    # 2. Check Extension & Skip Output File
    if ((-not $skip) -and ($IncludeExtensions -contains $ext) -and ($_.Name -ne $OutputPath)) {
        
        Write-Host "Adding: $relPath" -ForegroundColor Cyan
        
        # Header
        [void]$sb.AppendLine("`n---")
        [void]$sb.AppendLine("### File: $relPath")
        
        # Code Block Start
        $lang = $ext.TrimStart('.')
        [void]$sb.AppendLine("${TripleTick}$lang")
        
        # Content (Try/Catch prevents crashing on locked files)
        try {
            $content = Get-Content $_.FullName -Raw -ErrorAction Stop
            [void]$sb.AppendLine($content)
        }
        catch {
            [void]$sb.AppendLine("// [Error reading file: Locked or inaccessible]")
        }
        
        # Code Block End
        [void]$sb.AppendLine($TripleTick)
    }
}

# --- 3. Save ---
$sb.ToString() | Out-File -FilePath $OutputPath -Encoding utf8
Write-Host "`nDONE! Saved to: $OutputPath" -ForegroundColor Green