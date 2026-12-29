@echo off
setlocal
title Unix32 - Development Server
cd /d "%~dp0"

where npm.cmd >nul 2>&1
if not errorlevel 1 goto run
if exist "%ProgramFiles%\nodejs\npm.cmd" (
    set "PATH=%ProgramFiles%\nodejs;%PATH%"
    goto run
)

echo Node.js / npm was not found. Install Node.js 22 or 24, then try again.
pause
exit /b 1

:run
if not exist "node_modules\vite\bin\vite.js" (
    echo Dependencies are missing. Run npm.cmd ci in this folder first.
    pause
    exit /b 1
)

echo Starting Unix32. Keep this window open while using the website.
echo Press Ctrl+C to stop the server.
call npm.cmd run dev -- --open
if errorlevel 1 (
    echo.
    echo The server failed to start. See the error above.
    pause
    exit /b 1
)
endlocal
