@echo off
echo Starting WhatsApp Analytics Dashboard...
echo.

echo Installing dependencies...
call npm run install

echo.
echo Starting development servers...
echo Backend will run on: http://localhost:3001
echo Frontend will run on: http://localhost:3000
echo.

call npm run dev