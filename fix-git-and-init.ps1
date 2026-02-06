# Remove broken .git (file or folder) and re-initialize repository
# Run from: C:\Users\tim95\OneDrive\桌面\Life KPI

$gitPath = Join-Path $PSScriptRoot ".git"
if (Test-Path $gitPath) {
    Remove-Item -Recurse -Force $gitPath
    Write-Host "Removed broken .git"
}
git init
Write-Host "Git repo initialized. Next run: git add . then git commit -m `"Initial commit`""
