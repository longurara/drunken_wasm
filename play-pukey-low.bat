@echo off
setlocal
set "ROOT=%~dp0"
set "CLI=%ROOT%UEWASM\rustlift\target\release\uewasm-cli.exe"
set "BUILD=%ROOT%builds\PUKEY_GODDESS_SHOT_TRICK\web"
set "PORT=8080"
rem 960x540 render (scaled to the window) + low texture budget + 256 MB file cache: for weak integrated GPUs / Chromebooks
set "URL=http://localhost:%PORT%/?res=960x540&gpumb=256&lowq=1&cachemb=256"

if not exist "%CLI%" (
  echo [ERROR] uewasm-cli.exe not found: "%CLI%"
  pause
  exit /b 1
)
if not exist "%BUILD%\index.html" (
  echo [ERROR] web build not found: "%BUILD%"
  pause
  exit /b 1
)

echo Starting server at http://localhost:%PORT%/ ...
if /I not "%~1"=="nobrowser" (
  start "" /min cmd /c "timeout /t 2 /nobreak >nul & start %URL%"
)

"%CLI%" serve "%BUILD%" --port %PORT%
if errorlevel 1 (
  echo.
  echo Server stopped with an error. If port %PORT% is in use, close the old server window.
  pause
)
endlocal
