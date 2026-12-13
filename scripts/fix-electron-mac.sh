#!/bin/bash
# macOS 开发辅助：修复 Gatekeeper 拦截未签名 Electron 二进制的问题。
#
# 现象：`npm start` 无法启动，macOS 提示无法打开并把 Electron.app 移入废纸篓。
# 原因：npm 安装的 Electron dev 二进制带下载来源标记（com.apple.provenance）且为
#       非公证签名，新版 macOS 会拦截。
# 用法：npm install 之后若遇到上述现象，执行一次：
#         bash scripts/fix-electron-mac.sh
set -e
E="node_modules/electron/dist/Electron.app"
if [ ! -d "$E" ]; then
  echo "未找到 $E —— 请先执行 npm install。"
  exit 1
fi
xattr -cr "$E" 2>/dev/null || true
codesign --force --deep --sign - "$E" >/dev/null 2>&1 || true
echo "✅ 已移除隔离属性并对 Electron dev 二进制做了 ad-hoc 重签名，可重新 npm start。"
