@echo off
setlocal
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js not found in PATH.
  pause
  exit /b 1
)
if not exist builds\PUKEY_GODDESS_SHOT_TRICK\web32\index.html (
  echo Chua co ban lite wasm32 - dang build ...
  node scripts\build-lite.js
  if errorlevel 1 (
    echo Build lite that bai.
    pause
    exit /b 1
  )
)
npx.cmd --yes wrangler@latest whoami >nul 2>&1
if errorlevel 1 (
  echo Dang nhap Cloudflare - trinh duyet se mo, bam Allow ...
  npx.cmd --yes wrangler@latest login
)
node scripts\cloudflare.js all --lite %*
if errorlevel 1 (
  echo.
  echo Deploy lite that bai. Xem loi o tren.
  pause
  exit /b 1
)
echo.
echo Xong! Mo link workers.dev o tren de choi ban nhe (wasm32).
pause
