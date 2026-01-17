@echo off
setlocal enabledelayedexpansion

echo ========================================
echo Unica NFC Initializer - Build Script
echo ========================================
echo.

:: Check for Python
where python >nul 2>nul
if %ERRORLEVEL% neq 0 (
    echo [ERROR] Python not found. Please install Python from python.org
    echo Make sure to check "Add Python to PATH" during installation.
    pause
    exit /b 1
)

echo [1/3] Installing dependencies...
python -m pip install --upgrade pip
python -m pip install -r requirements.txt
python -m pip install pyinstaller

echo.
echo [2/3] Building UnicaNFC.exe...
python -m PyInstaller --noconfirm --onefile --windowed --name "UnicaNFC" --clean main.py

if %ERRORLEVEL% neq 0 (
    echo.
    echo [ERROR] Build failed.
    pause
    exit /b 1
)

echo.
echo [3/3] Done! The executable is in 'dist' folder.
pause
