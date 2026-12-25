@echo off
setlocal
set "ROOT=%~dp0"
set "CLI=%ROOT%UEWASM\rustlift\target\release\uewasm-cli.exe"
set "BUILD=%ROOT%builds\PUKEY_GODDESS_SHOT_TRICK\web"
set "PORT=8080"
rem 960x540 render (scaled to the window) + low texture budget + 256 MB file cache: for weak integrated GPUs / Chromebooks
set "URL=http://localhost:%PORT%/?res=960x540&gpumb=256&lowq=1&cachemb=256"

if not exist "%CLI%" (
  echo [ERROR] Khong tim thay uewasm-cli.exe: "%CLI%"
  pause
  exit /b 1
)
if not exist "%BUILD%\index.html" (
  echo [ERROR] Khong tim thay ban web: "%BUILD%"
  pause
  exit /b 1
)

echo Dang khoi dong server tai http://localhost:%PORT%/ ...
if /I not "%~1"=="nobrowser" (
  start "" /min cmd /c "timeout /t 2 /nobreak >nul & start %URL%"
)

"%CLI%" serve "%BUILD%" --port %PORT%
if errorlevel 1 (
  echo.
  echo Server dung voi loi. Neu cong %PORT% dang bi chiem, hay dong cua so server cu.
  pause
)
endlocal
