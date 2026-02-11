#!/bin/bash

# ========================================
# MyNotes 腾讯云快速部署脚本
# ========================================
# 使用方法: ./deploy-tencent-cloud.sh
# 确保在项目根目录执行此脚本

set -e  # 遇到错误立即退出

# 颜色定义
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# 打印函数
print_info() {
    echo -e "${GREEN}[INFO]${NC} $1"
}

print_warn() {
    echo -e "${YELLOW}[WARN]${NC} $1"
}

print_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

print_step() {
    echo -e "\n${GREEN}========================================${NC}"
    echo -e "${GREEN}$1${NC}"
    echo -e "${GREEN}========================================${NC}\n"
}

# 检查是否在项目根目录
if [ ! -f "docker-compose.yml" ]; then
    print_error "请在项目根目录执行此脚本！"
    exit 1
fi

print_step "步骤 1: 检查环境"

# 检查 Docker
if ! command -v docker &> /dev/null; then
    print_error "Docker 未安装，请先安装 Docker"
    exit 1
fi
print_info "Docker 版本: $(docker --version)"

# 检查 Docker Compose
if ! docker compose version &> /dev/null; then
    print_error "Docker Compose 未安装或版本过低"
    exit 1
fi
print_info "Docker Compose 版本: $(docker compose version)"

# 检查 MySQL
if ! command -v mysql &> /dev/null; then
    print_warn "MySQL 客户端未安装，跳过数据库连接测试"
else
    print_info "MySQL 客户端已安装"
fi

print_step "步骤 2: 检查配置文件"

# 检查 .env 文件
if [ ! -f ".env" ]; then
    print_warn ".env 文件不存在，从 .env.production 复制"
    if [ -f ".env.production" ]; then
        cp .env.production .env
        print_info "已创建 .env 文件，请编辑并填写真实配置"
        print_warn "请按任意键继续，或 Ctrl+C 退出编辑 .env 文件"
        read -n 1 -s
    else
        print_error ".env.production 文件不存在"
        exit 1
    fi
else
    print_info ".env 文件已存在"
fi

# 检查必要的环境变量
print_info "检查环境变量配置..."
source .env

if [ -z "$JWT_SECRET" ] || [ "$JWT_SECRET" = "your_jwt_secret_key_here_please_change_this_to_a_random_string" ]; then
    print_error "JWT_SECRET 未配置或使用默认值，请修改 .env 文件"
    exit 1
fi

if [ -z "$COS_SECRET_ID" ] || [ "$COS_SECRET_ID" = "your_cos_secret_id" ]; then
    print_error "COS_SECRET_ID 未配置，请修改 .env 文件"
    exit 1
fi

if [ -z "$DB_PASSWORD" ]; then
    print_error "DB_PASSWORD 未配置，请修改 .env 文件"
    exit 1
fi

print_info "环境变量配置检查通过"

print_step "步骤 3: 测试数据库连接"

if command -v mysql &> /dev/null; then
    print_info "测试 MySQL 连接..."
    if mysql -u "$DB_USER" -p"$DB_PASSWORD" -e "USE $DB_NAME; SELECT 1;" &> /dev/null; then
        print_info "数据库连接成功"
    else
        print_error "数据库连接失败，请检查 MySQL 配置"
        print_info "数据库配置: Host=$DB_HOST, Port=$DB_PORT, User=$DB_USER, Database=$DB_NAME"
        exit 1
    fi
else
    print_warn "跳过数据库连接测试"
fi

print_step "步骤 4: 清理旧环境"

print_info "停止并删除旧容器..."
docker compose down

print_info "清理未使用的 Docker 资源..."
docker system prune -f

print_step "步骤 5: 构建 Docker 镜像"

print_info "开始构建镜像（这可能需要几分钟）..."
docker compose build --no-cache

print_step "步骤 6: 启动服务"

print_info "启动所有服务..."
docker compose up -d

print_info "等待服务启动（30秒）..."
sleep 30

print_step "步骤 7: 验证部署"

# 检查容器状态
print_info "检查容器状态..."
docker compose ps

# 检查后端健康状态
print_info "检查后端健康状态..."
if curl -f http://localhost:3001/api/health &> /dev/null; then
    print_info "✓ 后端服务正常"
else
    print_error "✗ 后端服务异常"
    print_info "查看后端日志:"
    docker compose logs --tail=50 backend
    exit 1
fi

# 检查前端
print_info "检查前端服务..."
if curl -f http://localhost:3000 &> /dev/null; then
    print_info "✓ 前端服务正常"
else
    print_error "✗ 前端服务异常"
    print_info "查看前端日志:"
    docker compose logs --tail=50 frontend
    exit 1
fi

# 检查 API 代理
print_info "检查 API 代理..."
if curl -f http://localhost:3000/api/health &> /dev/null; then
    print_info "✓ API 代理正常"
else
    print_error "✗ API 代理异常"
    exit 1
fi

print_step "部署完成！"

print_info "服务访问地址:"
echo "  - 前端: http://175.24.163.40:3000"
echo "  - 后端: http://175.24.163.40:3001"
echo "  - 域名: http://mynotes.dekun.vip (需配置 DNS)"
echo ""
print_info "常用命令:"
echo "  - 查看日志: docker compose logs -f"
echo "  - 重启服务: docker compose restart"
echo "  - 停止服务: docker compose down"
echo "  - 查看状态: docker compose ps"
echo ""
print_info "如遇到问题，请查看日志:"
echo "  docker compose logs -f backend"
echo "  docker compose logs -f frontend"
echo ""
print_info "详细文档请参考: TENCENT_CLOUD_DEPLOY.md"

# 显示容器状态
print_step "当前容器状态"
docker compose ps
