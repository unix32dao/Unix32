@echo off
rem Start @unix32bot in background (no console). Single instance is enforced by the bot.
cd /d C:\Unix32\tg-bot
start "" "C:\Unix32\venv\Scripts\pythonw.exe" -X utf8 "C:\Unix32\tg-bot\u32_tg_bot.py"
