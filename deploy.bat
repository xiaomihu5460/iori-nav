@echo off
setlocal
chcp 65001 >nul
title MyNav - Cloudflare Pages 部署

echo.
echo ==========================================
echo          MyNav Cloudflare 部署工具
echo ==========================================
echo.

cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 (
  echo [错误] 未检测到 Node.js。请先安装 Node.js 22 或更新的 LTS 版本。
  echo 下载地址：https://nodejs.org/
  pause
  exit /b 1
)

if not exist "wrangler.toml" (
  echo [提示] 尚未找到 wrangler.toml，正在从模板复制...
  if not exist "wrangler.example.toml" (
    echo [错误] 找不到 wrangler.example.toml。
    pause
    exit /b 1
  )
  copy "wrangler.example.toml" "wrangler.toml" >nul
  echo.
  echo 已生成 wrangler.toml。现在将用记事本打开。
  echo 请把 D1 和 KV 的占位 ID 替换为 Cloudflare 控制台中的真实 ID，保存后重新运行本脚本。
  notepad "wrangler.toml"
  pause
  exit /b 0
)

findstr /C:"PASTE_YOUR_D1_DATABASE_ID_HERE" /C:"PASTE_YOUR_KV_NAMESPACE_ID_HERE" "wrangler.toml" >nul
if not errorlevel 1 (
  echo [错误] wrangler.toml 中仍有 D1 或 KV 占位 ID。
  echo 请先打开 wrangler.toml，填入 Cloudflare 资源的真实 ID。
  notepad "wrangler.toml"
  pause
  exit /b 1
)

echo [1/5] 安装项目依赖...
if not exist "node_modules" (
  call npm install
  if errorlevel 1 goto :failed
) else (
  echo 已检测到 node_modules，跳过安装。
)

echo.
echo [2/5] 更新静态资源版本...
call npm run version
if errorlevel 1 goto :failed

echo.
echo [3/5] 构建 CSS...
call npm run build:css
if errorlevel 1 goto :failed

echo.
echo [4/5] 运行语法与单元测试...
call npm run check
if errorlevel 1 goto :failed

echo.
echo [5/5] 检查 Cloudflare 登录状态...
call npx wrangler whoami
if errorlevel 1 (
  echo 需要先登录 Cloudflare，请在浏览器中完成授权...
  call npx wrangler login
  if errorlevel 1 goto :failed
)

echo.
set "PROJECT_NAME=mynav"
set /p PROJECT_NAME=请输入 Cloudflare Pages 项目名称（默认 mynav）：
if "%PROJECT_NAME%"=="" set "PROJECT_NAME=mynav"

echo.
echo 即将部署 public 目录到 Cloudflare Pages 项目：%PROJECT_NAME%
set /p CONFIRM=确认继续？(Y/N)：
if /I not "%CONFIRM%"=="Y" (
  echo 已取消部署。
  pause
  exit /b 0
)

call npx wrangler pages deploy public --project-name "%PROJECT_NAME%"
if errorlevel 1 goto :failed

echo.
echo [完成] Wrangler 已执行部署命令。请查看上方输出中的 pages.dev 地址。
echo 注意：Pages 项目仍需在 Cloudflare 控制台正确绑定 NAV_DB 和 NAV_AUTH。
pause
exit /b 0

:failed
echo.
echo [失败] 上一步执行失败。请记录上方错误信息并检查 Node.js、网络和 Cloudflare 配置。
pause
exit /b 1
