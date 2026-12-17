@echo off
chcp 65001 >nul
set PYTHONIOENCODING=utf-8
setlocal EnableDelayedExpansion
cd /d "%~dp0"
echo ==== EARTHBALL: ноутбукка бир жолку орнотуу (15-40 мүнөт, интернет керек) ====
set "PATH=%LOCALAPPDATA%\Microsoft\WinGet\Links;%ProgramFiles%\nodejs;%PATH%"
call :findpy
if not defined PY (
  echo [1/6] Python 3.11 орнотулуп жатат...
  winget install -e --id Python.Python.3.11 --scope user --accept-source-agreements --accept-package-agreements
  call :findpy
)
if not defined PY ( echo ERROR: Python табылган жок. Компьютерди өчүрүп-күйгүзүп, бул файлды кайра басыңыз. & pause & exit /b 1 )
echo Python: !PY!
where ffmpeg >nul 2>nul || ( echo [2/6] FFmpeg... & winget install -e --id Gyan.FFmpeg --accept-source-agreements --accept-package-agreements )
where node >nul 2>nul || ( echo [3/6] Node.js... & winget install -e --id OpenJS.NodeJS.LTS --accept-source-agreements --accept-package-agreements )
set "PATH=%LOCALAPPDATA%\Microsoft\WinGet\Links;%ProgramFiles%\nodejs;%PATH%"
echo [4/6] Python пакеттери...
if not exist .venv\Scripts\python.exe !PY! -m venv .venv
.venv\Scripts\python -m pip install --upgrade pip
.venv\Scripts\pip install -r requirements.txt || ( echo ERROR pip & pause & exit /b 1 )
.venv\Scripts\python download_assets.py
echo [5/6] Үн модели (Chatterbox, RTX CUDA)...
if not exist .venv-cb\Scripts\python.exe !PY! -m venv .venv-cb
.venv-cb\Scripts\python -m pip install --upgrade pip "setuptools<81"
.venv-cb\Scripts\pip install torch==2.6.0 torchaudio==2.6.0 --index-url https://download.pytorch.org/whl/cu124 || ( echo ERROR torch & pause & exit /b 1 )
.venv-cb\Scripts\pip install chatterbox-tts || ( echo ERROR chatterbox & pause & exit /b 1 )
echo [6/6] Remotion (3D рендер)...
cd remotion3d
call npm install --no-audit --no-fund || ( echo ERROR npm & pause & exit /b 1 )
cd ..
echo [+] FluidSynth (orchestra music)...
powershell -NoProfile -ExecutionPolicy Bypass -File tools\get_fluidsynth.ps1
.venv-cb\Scripts\python -c "import torch;print('GPU:', torch.cuda.is_available(), torch.cuda.get_device_name(0) if torch.cuda.is_available() else 'NO GPU')"
echo.
echo ==== ОРНОТУУ БҮТТҮ. Компьютерди бир жолу өчүрүп-күйгүзүп, анан RENDER_EP49_EP50.bat басыңыз. ====
pause
exit /b 0
:findpy
set "PY="
for %%P in ("%LOCALAPPDATA%\Programs\Python\Python311\python.exe" "%ProgramFiles%\Python311\python.exe" "%LOCALAPPDATA%\Programs\Python\Python312\python.exe" "%ProgramFiles%\Python312\python.exe") do if not defined PY if exist %%P set "PY=%%~P"
if not defined PY ( py -3.11 -V >nul 2>nul && set "PY=py -3.11" )
exit /b 0
