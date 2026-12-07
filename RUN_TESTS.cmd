@echo off
setlocal
cd /d "D:\Projects\Command Center\command-center"
node --test checks\phase7_3_1\cyberNetwork.spec.mjs
npm run build
npm run lint
echo.
pause
