@echo off
chcp 65001 >nul
set PYTHONIOENCODING=utf-8
cd /d "%~dp0"
echo ==== EARTHBALL: EP49 жана EP50 RTX'те тартуу ====
powercfg -setactive 8c5e7fda-e8bf-4a96-9a85-a6e23a8c635c 2>nul
set "PATH=%LOCALAPPDATA%\Microsoft\WinGet\Links;%ProgramFiles%\nodejs;%PATH%"
if not exist .venv\Scripts\python.exe ( echo Адегенде SETUP_RTX_3D.bat басыңыз. & pause & exit /b 1 )
echo --- 1-кадам: 3 секунддук тест (2-5 мүнөт) ---
set LR_TEST=1
.venv\Scripts\python tools\laptop_render.py ep49_lost_treasure || ( echo. & echo ТЕСТ ӨТКӨН ЖОК: бул терезенин скриншотун жибериңиз. & pause & exit /b 1 )
set LR_TEST=
echo --- 2-кадам: EP49 жана EP50 ---
.venv\Scripts\python tools\laptop_render.py ep49_lost_treasure ep50_usa_24h_vacation
echo.
echo ==== БҮТТҮ. Видеолор: output\phone\ (1080p жана 720p). Мукабалар жана YOUTUBE.txt: episodes\^<видео^>\publish\ ====
explorer output\phone
pause
