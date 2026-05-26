@echo off
title Iniciando Sistema de Kiosco UEES...
echo ==========================================
echo   Iniciando Kiosco y Koha (Auto-login)
echo ==========================================

:: Abrir el Kiosco principal
start http://localhost:5173/kiosk

:: Esperar 2 segundos
timeout /t 2 /nobreak > nul

:: Abrir Koha con inicio de sesión automático
start http://localhost:5173/koha-autologin.html

echo.
echo Proceso finalizado. Las pestañas se han abierto en su navegador.
pause
