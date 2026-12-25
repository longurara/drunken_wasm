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
  echo Dang nhap Cloudflare - trinh duyet se mo, bam Allow ...
  npx.cmd --yes wrangler@latest login
)
node scripts\cloudflare.js all %*
if errorlevel 1 (
  echo.
  echo Deploy that bai. Xem loi o tren.
  pause
  exit /b 1
)
echo.
echo Xong! Mo link workers.dev o tren de choi.
pause
