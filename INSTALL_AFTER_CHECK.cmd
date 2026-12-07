@echo off
setlocal
set "PROJECT=D:\Projects\Command Center\command-center"
echo This modifies only Network Monitor and the local monitoring agent.
echo Make sure CHECK_ONLY.cmd reported CHECK OK first.
choice /C YN /M "Install Phase 7.3.1 now"
if errorlevel 2 exit /b 1
py "%~dp0install.py" "%PROJECT%"
echo.
pause
