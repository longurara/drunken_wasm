@echo off
setlocal
set "ROOT=%~dp0"
set "CLI=%ROOT%UEWASM\rustlift\target\release\uewasm-cli.exe"
set "BUILD=%ROOT%builds\PUKEY_GODDESS_SHOT_TRICK\web"
set "PORT=8080"
set "URL=http://localhost:%PORT%/"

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

echo Dang khoi dong server tai %URL% ...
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
