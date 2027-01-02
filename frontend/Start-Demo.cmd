@echo off
setlocal
cd /d "%~dp0"
where node >nul 2>&1 || (echo Install Node.js 22 or newer first. & pause & exit /b 1)
powershell.exe -NoProfile -Command "$k = Read-Host 'Gemini key for this session only - press Enter for offline mode' -AsSecureString; $env:GEMINI_API_KEY = [System.Net.NetworkCredential]::new('', $k).Password; node .\local.mjs"
pause
