@echo off
echo Starting Essencia Local Servers...

:: Start the PHP backend
echo Launching PHP backend on http://127.0.0.1:8000...
start "Essencia PHP Backend" cmd /c "php -S 127.0.0.1:8000 -t php-backend"

:: Start the Vite React frontend
echo Launching Vite frontend...
start "Essencia React Frontend" cmd /c "cd frontend && npm run dev"

echo Done! Both servers are starting in separate windows.
pause
