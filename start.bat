@echo off
title Smart Study Buddy - Launcher

echo ============================================
echo   Smart Study Buddy - Starting Application
echo ============================================
echo.

REM --- Resolve project root (folder this .bat lives in) ---
set ROOT=%~dp0
set BACKEND=%ROOT%backend
set FRONTEND=%ROOT%frontend

REM --- Check .env exists ---
if not exist "%BACKEND%\.env" (
    echo [WARN] backend\.env not found. Copying from .env.example ...
    copy "%BACKEND%\.env.example" "%BACKEND%\.env" >nul
    echo [WARN] Open backend\.env and set your GOOGLE_API_KEY before using AI features.
    echo.
)

REM --- Launch Backend in a new CMD window ---
echo [1/2] Starting FastAPI backend on http://localhost:8000 ...
start "Smart Study Buddy - Backend" cmd /k "cd /d "%BACKEND%" && uvicorn main:app --reload --port 8000"

REM --- Small pause so backend window opens first ---
timeout /t 2 /nobreak >nul

REM --- Launch Frontend in a new CMD window ---
echo [2/2] Starting React frontend on http://localhost:5173 ...
start "Smart Study Buddy - Frontend" cmd /k "cd /d "%FRONTEND%" && npm run dev"

echo.
echo Both servers are starting in separate windows.
echo  - Backend API:  http://localhost:8000/api/docs
echo  - Frontend App: http://localhost:5173
echo.
echo Close those windows (or press Ctrl+C inside them) to stop the servers.
pause
