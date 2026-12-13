@echo off
title Uzay Komutani: Yildiz Tilkisi - PC Multiplayer Sunucu
cd /d "%~dp0"
echo Sunucu baslatiliyor... Tarayici otomatik acilacak.
start "" "http://localhost:3077"
node server.js
pause
