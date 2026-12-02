@echo off
chcp 65001 >nul
cd /d "%~dp0"
powershell -ExecutionPolicy Bypass -File "%~dp0cortar-jugadas.ps1" -Archivo "%~1"
echo.
pause
