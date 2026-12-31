@echo off
setlocal
cd /d "%~dp0"
if not exist "engine\.venv\Scripts\python.exe" goto missing
if not exist "frontend\node_modules\vite\bin\vite.js" goto missing
echo Building the Crashmosis site...
pushd frontend
node node_modules\vite\bin\vite.js build --config vite.lab.config.mjs --outDir dist/local-lab
if errorlevel 1 goto failed
popd
echo Keep this window open during the lab. Press Ctrl+C to stop.
"engine\.venv\Scripts\python.exe" engine\launch_gemini.py
if errorlevel 1 goto failed
exit /b 0
:missing
echo Check that this file is beside engine and frontend and both have their dependencies installed.
:failed
echo Could not launch. Check the message above and make sure Docker Desktop is running.
pause
exit /b 1
