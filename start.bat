@echo off
rem Front to Back launcher: starts the local server and opens the app.
rem Close the minimized "node" window to stop it.
cd /d "%~dp0site"
start "Front to Back server" /min node server.js
timeout /t 1 /nobreak >nul
start "" chrome "http://127.0.0.1:8765/"
if errorlevel 1 start "" "http://127.0.0.1:8765/"
