@echo off
setlocal
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Exam Arena requires Node.js 22 or later.
  echo Download it from https://nodejs.org/
  pause
  exit /b 1
)
node -e "if (+process.versions.node.split('.')[0] < 22) process.exit(1)"
if errorlevel 1 (
  echo Please install Node.js 22 or later from https://nodejs.org/
  pause
  exit /b 1
)
echo Open http://127.0.0.1:4173 in your browser. Keep this window open while studying.
node scripts\serve.mjs
if errorlevel 1 pause
