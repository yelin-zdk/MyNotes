#!/bin/bash

# ========================================
# MyNotes 重新部署脚本
# ========================================

set -e

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

print_step() {
    echo -e "\n${BLUE}========================================${NC}"
    echo -e "${BLUE}$1${NC}"
    echo -e "${BLUE}========================================${NC}\n"
}

print_info() {
    echo -e "${GREEN}[✓]${NC} $1"
}

print_error() {
    echo -e "${RED}[✗]${NC} $1"
}

print_step "步骤 1: 停止现有服务"
docker compose down
print_info "服务已停止"

print_step "步骤 2: 清理旧镜像"
docker rmi mynotes-frontend mynotes-backend 2>/dev/null || true
print_info "旧镜像已清理"

print_step "步骤 3: 重新构建镜像（强制不使用缓存）"
print_info "正在构建前端镜像..."
docker compose build --no-cache frontend

print_info "正在构建后端镜像..."
docker compose build --no-cache backend

print_step "步骤 4: 启动服务"
docker compose up -d
print_info "服务已启动"

print_step "步骤 5: 等待服务就绪"
echo "等待 30 秒让服务完全启动..."
sleep 30

print_step "步骤 6: 检查服务状态"
docker compose ps

print_step "步骤 7: 检查后端健康状态"
if curl -f http://localhost:3001/api/health 2>/dev/null; then
    echo ""
    print_info "后端服务正常"
else
    echo ""
    print_error "后端服务异常"
fi

print_step "步骤 8: 检查前端服务"
if curl -f http://localhost:3000 2>/dev/null; then
    print_info "前端服务正常"
else
    print_error "前端服务异常"
fi

print_step "步骤 9: 检查 API 代理"
if curl -f http://localhost:3000/api/health 2>/dev/null; then
    echo ""
    print_info "API 代理正常"
else
    echo ""
    print_error "API 代理异常"
fi

print_step "步骤 10: 查看后端日志（最近 50 行）"
docker compose logs --tail=50 backend

print_step "部署完成！"
echo ""
echo "访问地址："
echo "  - http://175.24.163.40:3000"
echo "  - http://mynotes.dekun.vip:3000"
echo "  - https://mynotes.dekun.vip (需要先配置 SSL)"
echo ""
echo "如果还有问题，请运行："
echo "  docker compose logs -f backend"
echo "  docker compose logs -f frontend"
