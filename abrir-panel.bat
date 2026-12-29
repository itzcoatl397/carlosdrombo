@echo off
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Falta Node.js. Instala la version LTS desde https://nodejs.org y vuelve a abrir este archivo.
  pause
  exit /b 1
)
if not exist node_modules (
  echo Preparando por primera vez...
  call npm install --omit=dev
  if errorlevel 1 goto error
)
call npm run build
if errorlevel 1 goto error
start "" http://localhost:4173/panel/
node herramientas/local.mjs
pause
exit /b
:error
echo.
echo No se pudo abrir. Manda captura de esta ventana.
pause
