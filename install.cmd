@echo off
title Coconut Water OS - Install
cd /d "%~dp0"
echo.
echo  === Coconut Water OS installer ===
echo.
where node >nul 2>nul
if errorlevel 1 (
  echo  Node.js is not installed. Opening the download page...
  echo  Install the LTS version, then run install.cmd again.
  start https://nodejs.org/en/download
  pause
  exit /b 1
)
echo  Installing Coconut Water OS. This can take a few minutes...
call npm install
if errorlevel 1 (
  echo.
  echo  The install failed. Read the lines above for the reason.
  pause
  exit /b 1
)
echo.
echo  Done. Starting Coconut Water OS...
call "%~dp0start.cmd"
