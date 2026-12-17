@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo ==== EARTHBALL: ушул бир файл баарын өзү жасайт ====
if not exist .venv-cb\Scripts\python.exe goto setup
if not exist remotion3d\node_modules goto setup
goto render
:setup
echo Биринчи жолу: орнотуу 15-40 мүнөт, интернет керек...
call SETUP_RTX_3D.bat
if errorlevel 1 exit /b 1
:render
call RENDER_EP49_EP50.bat
