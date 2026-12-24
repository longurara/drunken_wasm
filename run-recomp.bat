@echo off
cd /d D:\02_Projects\drunken-web\UEWASM
rustlift\target\release\uewasm-cli.exe recomp "D:\02_Projects\drunken-web\game-patched\PUKEY_GODDESS_SHOT_TRICK" -o "D:\02_Projects\drunken-web\builds\PUKEY_GODDESS_SHOT_TRICK" -y --mem64 --mem-mb 4096 --mem-limit-gb 6 --progress > D:\02_Projects\drunken-web\recomp3.log 2>&1
echo EXITCODE=%ERRORLEVEL% >> D:\02_Projects\drunken-web\recomp3.log
