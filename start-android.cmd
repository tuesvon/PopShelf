@echo off
setlocal
pushd "%~dp0" || exit /b 1
if exist "D:\NodeJS\npm.cmd" if exist "D:\NodeJS\node.exe" set "PATH=D:\NodeJS;%PATH%"
where.exe node.exe >nul 2>nul
if errorlevel 1 (
  echo Install Node.js LTS with npm, then open a new terminal.
  popd
  exit /b 1
)
node.exe windows.mjs %*
set "result=%ERRORLEVEL%"
popd
exit /b %result%
