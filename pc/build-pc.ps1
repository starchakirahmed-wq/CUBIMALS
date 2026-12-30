# Rebuilds the CUBIMALS Windows PC build and copies it to the Desktop.
# Usage: powershell -NoProfile -ExecutionPolicy Bypass -File build-pc.ps1
$ErrorActionPreference = "Stop"

$pc = $PSScriptRoot
$proj = Split-Path -Parent $pc

# 1. Sync the web game files from ../www into pc/www
if (Test-Path -LiteralPath "$pc\www") { Remove-Item -LiteralPath "$pc\www" -Recurse -Force }
Copy-Item -LiteralPath "$proj\www" -Destination "$pc\www" -Recurse -Force

# 2. Rebuild icons
& powershell -NoProfile -ExecutionPolicy Bypass -File "$pc\make-icon.ps1"

# 3. Package the Electron app
Push-Location $pc
try {
    & npm run package
    if ($LASTEXITCODE -ne 0) { throw "electron-packager failed" }
} finally {
    Pop-Location
}

# 4. Copy the portable build to the Desktop
$built = Join-Path $pc "dist\CUBIMALS-win32-x64"
$dest = Join-Path ([Environment]::GetFolderPath("Desktop")) "CUBIMALS-PC"
if (Test-Path -LiteralPath $dest) { Remove-Item -LiteralPath $dest -Recurse -Force }
Copy-Item -LiteralPath $built -Destination $dest -Recurse -Force
Copy-Item -LiteralPath "$pc\README-AR.txt" -Destination (Join-Path $dest "README-AR.txt") -Force

Write-Output "Done: $dest\CUBIMALS.exe"
