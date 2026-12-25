@echo off
setlocal
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js 18 or newer is required: https://nodejs.org/
  pause
  exit /b 1
)
set "UEW_GAME="
set "FLAGS="
if "%~1"=="" goto :ask
if "%~1"=="--help" goto :help
if "%~1"=="-h" goto :help
set "MAYBE=%~1"
if "%MAYBE:~0,2%"=="--" goto :flags_all
set "UEW_GAME=%~1"
set "FLAGS=%2 %3 %4 %5 %6 %7 %8 %9"
goto :asked
:flags_all
set "FLAGS=%*"
goto :ask
:help
node scripts\setup-from-game.js --help
goto :eof
:ask
if not defined UEW_GAME (
  set /p "UEW_GAME=Path to the downloaded PUKEY_GODDESS_SHOT_TRICK game folder: "
)
:asked
if not defined UEW_GAME (
  echo No game folder given.
  pause
  exit /b 1
)
node scripts\setup-from-game.js %FLAGS%
if errorlevel 1 (
  echo.
  echo Setup failed. See the error above.
  pause
  exit /b 1
)
echo.
echo All done.
pause
