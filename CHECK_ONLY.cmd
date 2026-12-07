@echo off
setlocal
set "PROJECT=D:\Projects\Command Center\command-center"
py "%~dp0install.py" "%PROJECT%" --check
echo.
echo CHECK ONLY - no files modified.
pause
