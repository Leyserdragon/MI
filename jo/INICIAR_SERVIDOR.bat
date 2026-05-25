@echo off
REM Script para iniciar el servidor AhorraMás Pro en Windows

echo.
echo ================================
echo AhorraMás Pro - Servidor
echo ================================
echo.

REM Verificar si Node.js está instalado
where node >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo [ERROR] Node.js no está instalado o no está en el PATH
    echo.
    echo Descarga Node.js desde: https://nodejs.org/
    echo.
    pause
    exit /b 1
)

echo [OK] Node.js detectado
node --version
echo.

REM Verificar si npm está instalado
where npm >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo [ERROR] npm no está instalado
    pause
    exit /b 1
)

echo [OK] npm detectado
npm --version
echo.

REM Instalar dependencias si no existen
if not exist "node_modules" (
    echo [INFO] Instalando dependencias...
    echo.
    call npm install
    echo.
)

REM Iniciar el servidor
echo [INFO] Iniciando servidor...
echo.
echo ================================
echo El servidor está corriendo en:
echo http://localhost:3000
echo ================================
echo.
echo Credenciales por defecto:
echo Usuario: Jonathan Castillo
echo Contraseña: AlfaDRagon3
echo.
echo Panel de admin: http://localhost:3000/admin
echo.
echo Presiona Ctrl+C para detener el servidor
echo.

npm start

REM Si el servidor se detiene, mostrar opción de cerrar o reiniciar
echo.
echo ================================
echo El servidor se ha detenido
echo ================================
pause
