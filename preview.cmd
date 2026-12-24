@echo off
setlocal
pushd "%~dp0" || exit /b 1
if not exist "node_modules\jszip" (
  call npm ci
  if errorlevel 1 goto failed
)
call npm run demo
if errorlevel 1 goto failed
node scripts\preview.mjs
popd
exit /b 0
:failed
echo Preview failed. Check Node.js 24 and npm.
pause
popd
exit /b 1
