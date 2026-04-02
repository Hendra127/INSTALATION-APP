@echo off
echo ==========================================
echo    STARTING ONSITE FIELD SERVICE APP
echo ==========================================
echo [1/2] Checking dependencies...
if not exist "node_modules" (
    echo [ERROR] Dependencies NOT found. Running npm install...
    npm install
)
echo [2/2] Starting server at http://localhost:3000
start http://localhost:3000
npm start
pause
