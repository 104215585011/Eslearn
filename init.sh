#!/bin/bash
# init.sh — EsLearn 项目启动脚本
# 在 eslearn/ 目录下运行，或从项目根目录运行

set -e

# ── 配置区（按项目调整这三个变量）──────────────────────────────────────────
INSTALL_CMD="npm install"
VERIFY_CMD="npm run lint && npx tsc --noEmit"
START_CMD="npm run dev"
# 设为 1 则直接启动开发服务器，否则只打印命令
RUN_START_COMMAND=0
# ───────────────────────────────────────────────────────────────────────────

echo "========================================"
echo "EsLearn 项目初始化"
echo "========================================"
echo ""

# 确认目录
echo "[1/3] 当前目录：$(pwd)"
if [ ! -f "package.json" ]; then
  echo "❌ 未找到 package.json，请在 eslearn/ 目录下运行此脚本"
  exit 1
fi
echo "✓ package.json 存在"
echo ""

# 安装依赖
echo "[2/3] 安装依赖：$INSTALL_CMD"
eval "$INSTALL_CMD"
echo "✓ 依赖安装完成"
echo ""

# 验证
echo "[3/3] 基础验证：$VERIFY_CMD"
if eval "$VERIFY_CMD"; then
  echo "✓ 验证通过"
else
  echo ""
  echo "❌ 验证失败。请先修复上述错误，不要在损坏的基础上继续开发。"
  exit 1
fi
echo ""

echo "========================================"
echo "初始化完成 ✓"
echo "========================================"
echo ""
echo "启动命令：$START_CMD"
echo ""

if [ "$RUN_START_COMMAND" = "1" ]; then
  echo "启动开发服务器..."
  eval "$START_CMD"
fi
