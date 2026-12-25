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
  echo No lite wasm32 build yet - building ...
  node scripts\build-lite.js
  if errorlevel 1 (
    echo Lite build failed.
    pause
    exit /b 1
  )
)
npx.cmd --yes wrangler@latest whoami >nul 2>&1
if errorlevel 1 (
  echo Logging in to Cloudflare - your browser will open, click Allow ...
  npx.cmd --yes wrangler@latest login
)
node scripts\cloudflare.js all --lite %*
if errorlevel 1 (
  echo.
  echo Lite deploy failed. See the error above.
  pause
  exit /b 1
)
echo.
echo Done! Open the workers.dev link above to play the lite (wasm32) build.
pause
