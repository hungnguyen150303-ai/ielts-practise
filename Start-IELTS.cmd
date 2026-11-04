@echo off
setlocal
cd /d "%~dp0"
where npm >nul 2>nul
if not errorlevel 1 goto launch
if exist "%TEMP%\ielts-sites-npm\npm.cmd" set "PATH=%TEMP%\ielts-sites-npm;%PATH%"
where npm >nul 2>nul
if not errorlevel 1 goto launch
echo Please install Node.js 22.13 or newer, then reopen this launcher.
pause
exit /b 1
:launch
echo IELTS Studio: http://127.0.0.1:5173
echo Keep this window open while practising and grading.
call npm run dev
pause
