@echo off
title Coconut Water OS - Upload to GitHub
cd /d "%~dp0"
set REPO=https://github.com/cococatnice-star/CocoX..git
echo.
echo  This replaces everything in %REPO%
echo  with the files in this folder.
echo.
set /p OK= Type YES to continue: 
if /i not "%OK%"=="YES" exit /b
where git >nul 2>nul
if errorlevel 1 (
  echo  Git is not installed. Opening the download page...
  start https://git-scm.com/download/win
  pause
  exit /b 1
)
if exist .git\ ( rmdir /s /q .git ) else if exist .git ( del /f /q /a .git )
git init
git branch -M main
git remote add origin %REPO%
git add .
git commit -m "Coconut Water OS update"
git push -u origin main --force
echo.
pause
