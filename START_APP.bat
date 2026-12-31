@echo off
title For Aki — New Year 2027 DSP Launcher
cd /d "%~dp0"

echo [AKI-NY2027] Starting local server on http://127.0.0.1:4174 ...
start "" /b node server.js
timeout /t 1 /nobreak >nul

set "URL=http://127.0.0.1:4174"

if exist "%ProgramFiles%\Google\Chrome\Application\chrome.exe" (
  start "" "%ProgramFiles%\Google\Chrome\Application\chrome.exe" --app=%URL% --start-fullscreen
  goto :done
)
if exist "%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe" (
  start "" "%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe" --app=%URL% --start-fullscreen
  goto :done
)
if exist "%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe" (
  start "" "%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe" --app=%URL% --start-fullscreen
  goto :done
)
if exist "%ProgramFiles%\Microsoft\Edge\Application\msedge.exe" (
  start "" "%ProgramFiles%\Microsoft\Edge\Application\msedge.exe" --app=%URL% --start-fullscreen
  goto :done
)

start "" %URL%

:done
echo [AKI-NY2027] App launched! Keep this console minimized while running.
pause >nul
