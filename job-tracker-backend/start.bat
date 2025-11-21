@echo off
echo 🚀 Job Tracker Backend - Quick Start
echo ====================================
echo.

:: Check if Node.js is installed
where node >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo ❌ Node.js is not installed
    echo Please install Node.js from https://nodejs.org/
    pause
    exit /b 1
)

for /f "tokens=*" %%i in ('node -v') do set NODE_VERSION=%%i
echo ✅ Node.js version: %NODE_VERSION%
echo.

:: Check if .env file exists
if not exist .env (
    echo ⚠️  .env file not found
    echo Creating .env from template...
    copy .env.example .env
    echo.
    echo 📝 Please edit .env file and add your API keys:
    echo    - OPENAI_API_KEY
    echo    - NOTION_API_KEY
    echo    - NOTION_DATABASE_ID
    echo.
    echo After editing .env, run this script again.
    pause
    exit /b 1
)

:: Check if node_modules exists
if not exist node_modules (
    echo 📦 Installing dependencies...
    call npm install
    echo.
)

echo 🎯 Starting server...
echo.
call npm start
