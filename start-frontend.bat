@echo off
title Ertiqaa Academy - Frontend
cd /d "%~dp0frontend"
echo Installing frontend packages...
call npm install
echo.
echo ====================================
echo  Frontend: http://localhost:3000
echo ====================================
npm start
pause
