@echo off
setlocal EnableExtensions
cd /d "%~dp0"

echo ==========================================
echo Weight Control App - Windows Build
echo ==========================================

echo [1/3] Installing dependencies if needed...
if not exist "node_modules" (
    call npm install
    if errorlevel 1 exit /b %errorlevel%
)

echo [2/3] Building web assets...
call npm run build
if errorlevel 1 exit /b %errorlevel%

echo [3/3] Building desktop app (Tauri)...
call npm run tauri build
if errorlevel 1 exit /b %errorlevel%

echo Build completed.
echo Installer: src-tauri\target\release\bundle\msi
exit /b 0
