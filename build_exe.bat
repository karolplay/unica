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

cd unica-nfc-initializer

echo [1/3] Cleaning and installing dependencies...
python -m pip uninstall -y PyQt6 PyQt6-Qt6 PyQt6-sip
python -m pip install --upgrade pip
python -m pip install PyQt6==6.6.1 PyQt6-Qt6==6.6.1
python -m pip install -r requirements.txt
python -m pip install pyinstaller

echo.
echo [2/3] Building UnicaNFC.exe...
:: Using --collect-all PyQt6 to ensure all DLLs are included
python -m PyInstaller --noconfirm --onefile --windowed --name "UnicaNFC" --clean --collect-all PyQt6 main.py

if %ERRORLEVEL% neq 0 (
    echo.
    echo [ERROR] Build failed. Please check the output above.
    pause
    exit /b 1
)

echo.
echo [3/3] Done! 
echo The executable has been created in:
echo   unica-nfc-initializer\dist\UnicaNFC.exe
echo.
pause
