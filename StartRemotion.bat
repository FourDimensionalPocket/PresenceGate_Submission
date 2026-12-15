@echo off
setlocal
title Remotion Studio

pushd "%~dp0"
if errorlevel 1 (
    echo ERROR: Could not open the project folder.
    pause
    exit /b 1
)

where npm.cmd >nul 2>&1
if errorlevel 1 (
    echo ERROR: npm was not found. Install Node.js and try again.
    goto :failure
)

if not exist "node_modules\.bin\remotion.cmd" (
    echo ERROR: Dependencies are missing. Run npm.cmd ci in this folder first.
    goto :failure
)

echo Starting Remotion Studio...
echo Keep this window open while using Studio. Press Ctrl+C to stop.
call npm.cmd run dev
set "studio_exit=%errorlevel%"
if not "%studio_exit%"=="0" (
    echo ERROR: Remotion Studio exited with code %studio_exit%.
    pause
)
popd
exit /b %studio_exit%

:failure
popd
pause
exit /b 1
