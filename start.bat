@echo off
setlocal EnableExtensions
cd /d "%~dp0"

echo.
echo  AutoPulse AI - local start
echo  ==========================
echo.

where python >nul 2>&1
if errorlevel 1 (
  echo Python was not found. Install Python, then run this file again.
  pause
  exit /b 1
)

where npm >nul 2>&1
if errorlevel 1 (
  echo Node.js / npm was not found. Install Node.js, then run this file again.
  pause
  exit /b 1
)

echo Checking MongoDB...
set "MONGO_UP="
netstat -ano | findstr ":27017" | findstr "LISTENING" >nul 2>&1
if not errorlevel 1 set "MONGO_UP=1"

if not defined MONGO_UP (
  net start MongoDB >nul 2>&1
  timeout /t 2 /nobreak >nul
  netstat -ano | findstr ":27017" | findstr "LISTENING" >nul 2>&1
  if not errorlevel 1 set "MONGO_UP=1"
)

if not defined MONGO_UP (
  set "MONGOD_EXE="
  if exist "C:\Program Files\MongoDB\Server\9.0\bin\mongod.exe" set "MONGOD_EXE=C:\Program Files\MongoDB\Server\9.0\bin\mongod.exe"
  if not defined MONGOD_EXE if exist "C:\Program Files\MongoDB\Server\8.0\bin\mongod.exe" set "MONGOD_EXE=C:\Program Files\MongoDB\Server\8.0\bin\mongod.exe"
  if not defined MONGOD_EXE if exist "C:\Program Files\MongoDB\Server\7.0\bin\mongod.exe" set "MONGOD_EXE=C:\Program Files\MongoDB\Server\7.0\bin\mongod.exe"
  if not defined MONGOD_EXE if exist "%LOCALAPPDATA%\MongoDB\mongodb-win32-x86_64-windows-9.0.9\bin\mongod.exe" set "MONGOD_EXE=%LOCALAPPDATA%\MongoDB\mongodb-win32-x86_64-windows-9.0.9\bin\mongod.exe"
  if not defined MONGOD_EXE if exist "%LOCALAPPDATA%\MongoDB\mongodb-windows-x86_64-9.0.9\bin\mongod.exe" set "MONGOD_EXE=%LOCALAPPDATA%\MongoDB\mongodb-windows-x86_64-9.0.9\bin\mongod.exe"
  if not defined MONGOD_EXE if exist "%LOCALAPPDATA%\MongoDB\bin\mongod.exe" set "MONGOD_EXE=%LOCALAPPDATA%\MongoDB\bin\mongod.exe"
  if defined MONGOD_EXE (
    if not exist "%~dp0backend\mongo-data\" mkdir "%~dp0backend\mongo-data"
    echo Starting local MongoDB...
    start "AutoPulse MongoDB" cmd /k ""%MONGOD_EXE%" --dbpath "%~dp0backend\mongo-data" --bind_ip 127.0.0.1 --port 27017"
    timeout /t 4 /nobreak >nul
    netstat -ano | findstr ":27017" | findstr "LISTENING" >nul 2>&1
    if not errorlevel 1 set "MONGO_UP=1"
  )
)

if not defined MONGO_UP (
  echo MongoDB is not running on port 27017.
  echo Install MongoDB Community Server, start it, then run this file again.
  pause
  exit /b 1
)

echo MongoDB is running on port 27017.

echo Checking backend packages...
python -c "import fastapi, uvicorn, pymongo, sklearn" >nul 2>&1
if errorlevel 1 (
  echo Installing backend packages...
  python -m pip install -r "%~dp0backend\requirements.txt"
  if errorlevel 1 (
    echo Backend package install failed.
    pause
    exit /b 1
  )
)

if not exist "%~dp0frontend\node_modules\" (
  echo Installing frontend packages...
  pushd "%~dp0frontend"
  call npm install
  if errorlevel 1 (
    echo Frontend package install failed.
    popd
    pause
    exit /b 1
  )
  popd
)

set "BACKEND_UP="
set "FRONTEND_UP="
netstat -ano | findstr ":8000" | findstr "LISTENING" >nul 2>&1
if not errorlevel 1 set "BACKEND_UP=1"
netstat -ano | findstr ":5173" | findstr "LISTENING" >nul 2>&1
if not errorlevel 1 set "FRONTEND_UP=1"

if defined BACKEND_UP (
  echo Backend is already running on port 8000.
) else (
  echo Starting backend on http://127.0.0.1:8000 ...
  start "AutoPulse Backend" cmd /k "cd /d ""%~dp0backend"" && python -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000"
)

if defined FRONTEND_UP (
  echo Frontend is already running on port 5173.
) else (
  echo Starting frontend on http://127.0.0.1:5173 ...
  start "AutoPulse Frontend" cmd /k "cd /d ""%~dp0frontend"" && npm run dev -- --host 127.0.0.1 --port 5173"
)

echo Waiting for the servers to come up...
timeout /t 5 /nobreak >nul

echo Opening http://localhost:5173
start "" "http://localhost:5173"

echo.
echo Keep the Backend and Frontend windows open while you use the app.
echo Close those windows to stop the servers.
echo.
pause
