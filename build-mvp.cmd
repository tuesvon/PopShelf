@echo off
setlocal EnableExtensions DisableDelayedExpansion
pushd "%~dp0" || exit /b 1
echo Popshelf 0.9.7 - D - 893 icons
if not exist "android\keystore.properties" goto missing
if not exist "start-android.cmd" goto missing
call "%~dp0start-android.cmd"
if errorlevel 1 goto failed
if not exist ".local\builds\Popshelf.apk" goto failed
echo PASS - signed and verified - Popshelf 0.9.7
"%SystemRoot%\explorer.exe" /select,"%~dp0.local\builds\Popshelf.apk"
popd
pause
exit /b 0
:missing
echo Extract all files into your existing PopShelf folder with android\keystore.properties.
:failed
echo Build failed. Keep the original app installed. Do not clear storage.
popd
pause
exit /b 1
