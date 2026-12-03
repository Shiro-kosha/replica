@echo off
setlocal EnableExtensions DisableDelayedExpansion
title Replica - Astro
pushd "%~dp0" || goto :failed

rem A downloaded ZIP can run without Git.
if /i "%~1"=="pages" goto :runtime
if not exist ".git" goto :runtime
where git.exe >nul 2>&1 || goto :runtime
git rev-parse --verify "@{upstream}" >nul 2>&1 || goto :runtime
echo Checking for repository updates...
git pull --ff-only
if errorlevel 1 echo Update unavailable. Starting the local copy.

:runtime
cd /d "astro-site" || goto :failed
call :check_node
if not errorlevel 1 goto :dependencies
echo Replica needs Node.js 22.14 or newer with npm.
where winget.exe >nul 2>&1 || goto :manual
choice /m "Install Node.js LTS with Windows Package Manager"
if errorlevel 2 goto :manual
winget install --id OpenJS.NodeJS.LTS --exact --source winget
set "PATH=%ProgramFiles%\nodejs;%LocalAppData%\Programs\nodejs;%PATH%"
call :check_node
if errorlevel 1 goto :manual

:dependencies
if not exist "node_modules\.bin\astro.cmd" goto :install
fc /b "package-lock.json" "node_modules\.replica-installed-lock" >nul 2>&1
if not errorlevel 1 goto :serve
:install
rem Windows cannot replace native modules while Astro has them loaded.
powershell -NoProfile -Command "$prefix=(Get-Location).Path+'\node_modules\'; foreach($p in Get-Process node -ErrorAction SilentlyContinue){foreach($m in $p.Modules){if($m.FileName.StartsWith($prefix,[StringComparison]::OrdinalIgnoreCase)){Write-Host ('Close the running Replica server (PID '+$p.Id+'), then run this launcher again.'); exit 1}}}"
if errorlevel 1 goto :failed
echo Installing project dependencies...
cmd /d /c npm.cmd ci
if not "%errorlevel%"=="0" goto :failed
if not exist "node_modules\.bin\astro.cmd" goto :failed
copy /y "package-lock.json" "node_modules\.replica-installed-lock" >nul || goto :failed

:serve
if /i "%~1"=="pages" goto :pages
echo Starting Replica. Keep this window open while using the site.
call npm.cmd run dev -- --open --host 127.0.0.1
if errorlevel 1 goto :failed
popd
exit /b 0

:pages
call npm.cmd run pages
if not "%errorlevel%"=="0" goto :failed
echo Pages build is ready in the repository root.
popd
exit /b 0

:check_node
where npm.cmd >nul 2>&1 || exit /b 1
node -e "const [major, minor] = process.versions.node.split('.').map(Number); process.exit(major > 22 || (major === 22 && minor >= 14) ? 0 : 1)" >nul 2>&1
exit /b %errorlevel%

:manual
echo Install Node.js LTS from https://nodejs.org/ and run this file again.
:failed
echo Replica could not start. See the message above.
pause
exit /b 1
