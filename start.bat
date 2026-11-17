REM start.bat
@echo off
cd /d "%~dp0"
if not exist node_modules call npm install
node scripts\needs-build.mjs && call npm run build
set OPEN_BROWSER=1
call npm start
pause
