@echo off
setlocal
for %%I in ("%~dp0..") do set "STUDIO_DIR=%%~fI"
set "STUDIO_URL=http://127.0.0.1:4173/index.html"

powershell -NoProfile -Command "try { Invoke-WebRequest -UseBasicParsing '%STUDIO_URL%' -TimeoutSec 1 | Out-Null; exit 0 } catch { exit 1 }"
if not errorlevel 1 goto open_studio

where node >nul 2>&1
if errorlevel 1 (
  echo Node.js was not found. Install Node.js 18 or newer, then run this file again.
  echo You can also use the published GitHub Pages address.
  pause
  exit /b 1
)

set "PORT=4173"
start "FPL Studio Server" /min node "%STUDIO_DIR%\scripts\fpl\dev-live-server.mjs"
timeout /t 2 /nobreak >nul

:open_studio
start "" "%STUDIO_URL%"
endlocal
