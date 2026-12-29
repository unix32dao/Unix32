@echo off
chcp 65001 >nul
setlocal EnableExtensions
title Unix32 上传 GitHub
cd /d C:\Unix32

echo ============================================================
echo   Unix32 上传到 GitHub：https://github.com/unix32dao/Unix32
echo ============================================================
echo.

echo [1/5] 配置 Git 凭据管理器（登录一次后自动记住，下次不再要求授权）...
git config --global credential.helper manager
git config --global credential.credentialStore wincredman
git config --global credential.https://github.com.provider github
echo       credential.helper = 
git config --global --get credential.helper

echo.
echo [2/5] 检查本地提交...
git log -n 3 --oneline
git status --short

echo.
echo [3/5] 检查是否已保存 GitHub 登录...
set "SAVED="
for /f "delims=" %%A in ('cmdkey /list ^| findstr /i "git:https://github.com"') do set "SAVED=1"
if defined SAVED (
  echo       已找到保存的 GitHub 登录，将直接推送。
) else (
  echo       尚未保存 GitHub 登录。接下来会弹出浏览器登录窗口，
  echo       请用 unix32dao 账号登录并点 Authorize；成功后会写入 Windows 凭据管理器。
)

echo.
echo [4/5] 推送 main 分支...
git push -u origin main
set "RC=%ERRORLEVEL%"

echo.
echo [5/5] 核对 GitHub 上的 main...
git fetch origin main >nul 2>&1
for /f %%H in ('git rev-parse --short HEAD') do set "LOCAL=%%H"
for /f %%H in ('git rev-parse --short origin/main') do set "REMOTE=%%H"
echo       本地 HEAD   : %LOCAL%
echo       GitHub main : %REMOTE%

if not "%RC%"=="0" goto failed
if not "%LOCAL%"=="%REMOTE%" goto failed

echo.
echo   推送成功。GitHub 上已是最新提交 %LOCAL%。
echo   如果 unix32.com 由 Cloudflare 连接此仓库自动部署，稍等片刻刷新即可看到完整网站。
echo.
pause
exit /b 0

:failed
echo.
echo   推送没有成功（错误码 %RC%）。
echo   常见原因：
echo     - 浏览器授权没有完成，或登录的不是 unix32dao 账号
echo     - 该账号没有 unix32dao/Unix32 的写入权限
echo     - 网络无法连接 github.com
echo   请把上面的英文错误信息截图发给 Sai。
echo.
pause
exit /b 1
