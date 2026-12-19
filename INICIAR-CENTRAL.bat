@echo off
chcp 65001 >nul
cd /d "%~dp0"
title Central de Vendas
set "PY=.venv\Scripts\python.exe"
if not exist "%PY%" (
  py -3 -m venv .venv
  if errorlevel 1 (echo Nao foi possivel criar o ambiente Python.& pause & exit /b 1)
)
"%PY%" -c "import fastapi,uvicorn,httpx" 2>nul
if errorlevel 1 (
  echo Instalando dependencias, so na primeira vez...
  "%PY%" -m pip install -r requirements.txt
  if errorlevel 1 (echo Falha ao instalar dependencias.& pause & exit /b 1)
)
echo.
echo  No computador: http://localhost:5500
"%PY%" mostrar_endereco.py
echo  Deixe esta janela aberta enquanto usar. Para sair: Ctrl+C
echo  Se aparecer erro de porta em uso, feche a Central antiga e abra de novo.
echo.
start "" cmd /c "timeout /t 3 >nul & start http://localhost:5500"
"%PY%" -m uvicorn backend:app --host 0.0.0.0 --port 5500
pause
