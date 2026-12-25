@echo off
echo Starting PromptCraft...
echo.

echo Step 1: Installing dependencies...
echo Installing frontend dependencies...
cd frontend
call npm install
cd ..

echo Installing server dependencies...
cd server
call npm install
cd ..

echo.
echo Step 2: Starting services...
echo Starting backend server in new window...
start "PromptCraft Backend" cmd /k "cd server && npm run dev"

echo Waiting for backend to start...
timeout /t 3 /nobreak >nul

echo Starting frontend in new window...
start "PromptCraft Frontend" cmd /k "cd frontend && npm start"

echo.
echo PromptCraft is starting up!
echo - Backend: http://127.0.0.1:8787
echo - Frontend: http://localhost:3000
echo.
echo Press any key to close this window...
pause >nul
