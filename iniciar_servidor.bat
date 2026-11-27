@echo off
title La Preferida - Servidor Local
echo ========================================================
echo   Iniciando La Preferida (Panaderia y Reposteria)
echo ========================================================
echo.
cd /d "%~dp0backend"
npm start
pause
