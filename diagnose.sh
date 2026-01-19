#!/bin/bash

# ========================================
# MyNotes 故障诊断脚本
# ========================================
# 使用方法: ./diagnose.sh

set -e

# 颜色定义
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

print_section() {
    echo -e "\n${BLUE}========================================${NC}"
    echo -e "${BLUE}$1${NC}"
    echo -e "${BLUE}========================================${NC}\n"
}

print_info() {
    echo -e "${GREEN}[✓]${NC} $1"
}

print_warn() {
    echo -e "${YELLOW}[!]${NC} $1"
}

print_error() {
    echo -e "${RED}[✗]${NC} $1"
}

# 检查是否在项目根目录
if [ ! -f "docker-compose.yml" ]; then
    print_error "请在项目根目录执行此脚本！"
    exit 1
fi

print_section "1. 系统信息"
echo "操作系统: $(uname -s)"
echo "内核版本: $(uname -r)"
echo "主机名: $(hostname)"
echo "当前用户: $(whoami)"
echo "当前目录: $(pwd)"

print_section "2. Docker 环境检查"

# Docker 版本
if command -v docker &> /dev/null; then
    print_info "Docker 已安装"
    docker --version
else
    print_error "Docker 未安装"
fi

# Docker Compose 版本
if docker compose version &> /dev/null; then
    print_info "Docker Compose 已安装"
    docker compose version
else
    print_error "Docker Compose 未安装或版本过低"
fi

# Docker 服务状态
if systemctl is-active --quiet docker; then
    print_info "Docker 服务运行中"
else
    print_error "Docker 服务未运行"
fi

print_section "3. 容器状态检查"

echo "容器列表:"
docker compose ps

echo -e "\n容器详细状态:"
for container in mynotes-backend mynotes-frontend; do
    if docker ps -a --format '{{.Names}}' | grep -q "^${container}$"; then
        status=$(docker inspect --format='{{.State.Status}}' $container)
        if [ "$status" = "running" ]; then
            print_info "$container: $status"
        else
            print_error "$container: $status"
        fi
    else
        print_warn "$container: 不存在"
    fi
done

print_section "4. 网络检查"

echo "Docker 网络列表:"
docker network ls | grep mynotes

echo -e "\n端口监听状态:"
if command -v netstat &> /dev/null; then
    netstat -tlnp 2>/dev/null | grep -E "3000|3001|3306" || echo "未找到相关端口"
elif command -v ss &> /dev/null; then
    ss -tlnp 2>/dev/null | grep -E "3000|3001|3306" || echo "未找到相关端口"
else
    print_warn "netstat 和 ss 命令都不可用"
fi

print_section "5. 服务健康检查"

# 后端健康检查
echo "后端健康检查 (http://localhost:3001/api/health):"
if curl -f -s http://localhost:3001/api/health; then
    echo ""
    print_info "后端服务正常"
else
    echo ""
    print_error "后端服务异常"
fi

# 前端检查
echo -e "\n前端检查 (http://localhost:3000):"
if curl -f -s -o /dev/null http://localhost:3000; then
    print_info "前端服务正常"
else
    print_error "前端服务异常"
fi

# API 代理检查
echo -e "\nAPI 代理检查 (http://localhost:3000/api/health):"
if curl -f -s http://localhost:3000/api/health; then
    echo ""
    print_info "API 代理正常"
else
    echo ""
    print_error "API 代理异常"
fi

print_section "6. 数据库连接检查"

if [ -f ".env" ]; then
    source .env

    if command -v mysql &> /dev/null; then
        echo "测试数据库连接 ($DB_USER@$DB_HOST:$DB_PORT/$DB_NAME):"
        if mysql -u "$DB_USER" -p"$DB_PASSWORD" -h "$DB_HOST" -P "$DB_PORT" -e "USE $DB_NAME; SELECT 1;" &> /dev/null; then
            print_info "数据库连接成功"

            # 显示表信息
            echo -e "\n数据库表列表:"
            mysql -u "$DB_USER" -p"$DB_PASSWORD" -h "$DB_HOST" -P "$DB_PORT" -e "USE $DB_NAME; SHOW TABLES;"
        else
            print_error "数据库连接失败"
        fi
    else
        print_warn "MySQL 客户端未安装，跳过数据库测试"
    fi

    # 从容器内测试数据库连接
    echo -e "\n从后端容器测试数据库连接:"
    if docker compose exec -T backend sh -c "nc -zv host.docker.internal 3306" 2>&1 | grep -q "succeeded"; then
        print_info "容器可以连接到宿主机 MySQL"
    else
        print_error "容器无法连接到宿主机 MySQL"
    fi
else
    print_warn ".env 文件不存在"
fi

print_section "7. 配置文件检查"

# 检查 .env
if [ -f ".env" ]; then
    print_info ".env 文件存在"
    echo "关键配置项:"
    grep -E "^(DB_|JWT_|COS_|CORS_|NODE_ENV)" .env | sed 's/=.*/=***/' || true
else
    print_error ".env 文件不存在"
fi

# 检查 docker-compose.yml
if [ -f "docker-compose.yml" ]; then
    print_info "docker-compose.yml 文件存在"
else
    print_error "docker-compose.yml 文件不存在"
fi

# 检查 Nginx 配置
if [ -f "frontend/nginx.conf" ]; then
    print_info "frontend/nginx.conf 文件存在"
else
    print_error "frontend/nginx.conf 文件不存在"
fi

print_section "8. 磁盘和资源使用"

echo "磁盘使用情况:"
df -h | grep -E "Filesystem|/$|/home"

echo -e "\n内存使用情况:"
free -h

echo -e "\nDocker 资源使用:"
docker stats --no-stream --format "table {{.Container}}\t{{.CPUPerc}}\t{{.MemUsage}}\t{{.NetIO}}"

print_section "9. 最近的容器日志"

echo "后端最近 20 行日志:"
docker compose logs --tail=20 backend 2>/dev/null || print_warn "无法获取后端日志"

echo -e "\n前端最近 20 行日志:"
docker compose logs --tail=20 frontend 2>/dev/null || print_warn "无法获取前端日志"

print_section "10. 常见问题建议"

echo "如果遇到问题，请尝试以下操作:"
echo ""
echo "1. CORS 错误:"
echo "   - 检查 .env 中的 CORS_ORIGIN 配置"
echo "   - 确保包含所有访问方式（IP、域名、端口）"
echo "   - 重启后端: docker compose restart backend"
echo ""
echo "2. 数据库连接失败:"
echo "   - 检查 MySQL 服务: sudo systemctl status mysql"
echo "   - 测试连接: mysql -u MyNotes -p'Zdk@2026' -e 'SELECT 1;'"
echo "   - 检查防火墙: sudo ufw status"
echo ""
echo "3. 容器无法启动:"
echo "   - 查看详细日志: docker compose logs -f"
echo "   - 检查端口占用: sudo netstat -tlnp | grep -E '3000|3001'"
echo "   - 重新构建: docker compose build --no-cache"
echo ""
echo "4. 前端页面空白:"
echo "   - 检查构建产物: docker compose exec frontend ls -la /usr/share/nginx/html/"
echo "   - 检查 Nginx 配置: docker compose exec frontend cat /etc/nginx/conf.d/default.conf"
echo "   - 重新构建前端: docker compose build --no-cache frontend"
echo ""
echo "5. 查看实时日志:"
echo "   docker compose logs -f backend"
echo "   docker compose logs -f frontend"

print_section "诊断完成"

echo "如需更多帮助，请查看 TENCENT_CLOUD_DEPLOY.md 文档"
