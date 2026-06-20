@echo off
title Ertiqaa Academy - Backend
cd /d "%~dp0backend"
echo Installing backend packages...
call npm install
echo.
echo ====================================
echo  Backend: http://localhost:3002
echo ====================================
node server.js
pause
