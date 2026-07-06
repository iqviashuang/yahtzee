# Sync root site files into docs/ for GitHub Pages
$root = $PSScriptRoot
Copy-Item "$root\index.html" "$root\docs\" -Force
Copy-Item "$root\css\app.css" "$root\docs\css\" -Force
Copy-Item "$root\js\*" "$root\docs\js\" -Force
Write-Host "Synced to docs/"
