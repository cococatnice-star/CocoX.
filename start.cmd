@echo off
title Coconut Water OS
cd /d "%~dp0"
if not exist node_modules (
  echo  Coconut Water OS is not installed yet. Running install.cmd first...
  call "%~dp0install.cmd"
  exit /b
)
echo.
echo  Starting Coconut Water OS. Keep this window open.
echo  Open the "Local" address shown below in your web browser.
echo.
call npm run dev -- --open
pause
