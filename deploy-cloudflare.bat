@echo off
setlocal
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js not found in PATH.
  pause
  exit /b 1
)
rem one-time Cloudflare login (opens the browser)
npx.cmd --yes wrangler@latest whoami >nul 2>&1
if errorlevel 1 (
  echo Logging in to Cloudflare - your browser will open, click Allow ...
  npx.cmd --yes wrangler@latest login
)
node scripts\cloudflare.js all %*
if errorlevel 1 (
  echo.
  echo Deploy failed. See the error above.
  pause
  exit /b 1
)
echo.
echo Done! Open the workers.dev link above to play.
pause
