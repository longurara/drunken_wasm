@echo off
D:\02_Projects\drunken-web\UEWASM\rustlift\target\release\uewbuild.exe compile D:\02_Projects\drunken-web\uewbuild-pukey.json > D:\02_Projects\drunken-web\uewbuild-pukey.log 2>&1
echo EXITCODE=%ERRORLEVEL% >> D:\02_Projects\drunken-web\uewbuild-pukey.log
