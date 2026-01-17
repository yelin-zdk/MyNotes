#!/bin/bash

# MyNotes 快速启动脚本
# 自动检查并启动所有必需的服务

echo "======================================"
echo "MyNotes 快速启动脚本"
echo "======================================"
echo ""

# 颜色定义
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

# 1. 检查并启动 MySQL
echo "步骤 1/5: 检查 MySQL..."
if sudo systemctl is-active --quiet mysql; then
    echo -e "${GREEN}✓ MySQL 已运行${NC}"
else
    echo -e "${YELLOW}MySQL 未运行，正在启动...${NC}"
    sudo systemctl start mysql
    sleep 2

    if sudo systemctl is-active --quiet mysql; then
        echo -e "${GREEN}✓ MySQL 启动成功${NC}"
    else
        echo -e "${RED}✗ MySQL 启动失败${NC}"
        echo "请手动检查: sudo systemctl status mysql"
        exit 1
    fi
fi
echo ""

# 2. 检查并启动 Docker
echo "步骤 2/5: 检查 Docker..."
if sudo systemctl is-active --quiet docker; then
    echo -e "${GREEN}✓ Docker 已运行${NC}"
else
    echo -e "${YELLOW}Docker 未运行，正在启动...${NC}"
    sudo systemctl start docker
    sleep 3

    if sudo systemctl is-active --quiet docker; then
        echo -e "${GREEN}✓ Docker 启动成功${NC}"
    else
        echo -e "${RED}✗ Docker 启动失败${NC}"
        echo "请手动检查: sudo systemctl status docker"
        exit 1
    fi
fi
echo ""

# 3. 检查环境变量
echo "步骤 3/5: 检查环境变量..."
if [ ! -f ".env" ]; then
    echo -e "${RED}✗ .env 文件不存在${NC}"
    echo ""
    echo "正在创建 .env 模板..."

    cat > .env << 'EOF'
DB_PASSWORD=Zdk@2026
JWT_SECRET=please-change-this-to-a-secure-secret-at-least-32-characters-long
COS_SECRET_ID=your-cos-secret-id
COS_SECRET_KEY=your-cos-secret-key
COS_BUCKET=your-bucket
COS_REGION=your-region
EOF

    chmod 600 .env

    echo -e "${YELLOW}⚠ .env 文件已创建，请编辑填入正确的值：${NC}"
    echo "  vi .env"
    echo ""
    echo "必需的环境变量："
    echo "  - DB_PASSWORD: 数据库密码"
    echo "  - JWT_SECRET: JWT 密钥（至少 32 字符）"
    echo "  - COS_SECRET_ID: 腾讯云 COS 密钥 ID"
    echo "  - COS_SECRET_KEY: 腾讯云 COS 密钥"
    echo "  - COS_BUCKET: COS 存储桶名称"
    echo "  - COS_REGION: COS 区域"
    echo ""
    read -p "按回车继续（编辑完成后）..."
fi

# 检查必需的环境变量
MISSING_VARS=()
for VAR in DB_PASSWORD JWT_SECRET COS_SECRET_ID COS_SECRET_KEY COS_BUCKET COS_REGION; do
    if ! grep -q "^${VAR}=" .env 2>/dev/null; then
        MISSING_VARS+=("$VAR")
    fi
done

if [ ${#MISSING_VARS[@]} -gt 0 ]; then
    echo -e "${RED}✗ .env 文件缺少以下环境变量:${NC}"
    for VAR in "${MISSING_VARS[@]}"; do
        echo "  - $VAR"
    done
    echo ""
    echo "请编辑 .env 文件添加缺失的变量"
    exit 1
fi

echo -e "${GREEN}✓ 环境变量配置完整${NC}"
echo ""

# 4. 启动 Docker 服务
echo "步骤 4/5: 启动 Docker 服务..."
docker-compose up -d

if [ $? -eq 0 ]; then
    echo -e "${GREEN}✓ Docker 服务启动命令执行成功${NC}"
else
    echo -e "${RED}✗ Docker 服务启动失败${NC}"
    echo "查看错误信息: docker-compose logs"
    exit 1
fi
echo ""

# 5. 等待服务就绪
echo "步骤 5/5: 等待服务就绪..."
echo "等待 10 秒让服务完全启动..."
sleep 10

# 检查容器状态
echo ""
echo "容器状态："
docker-compose ps

echo ""
echo "======================================"

# 检查健康状态
BACKEND_HEALTHY=$(docker ps --filter "name=mynotes-backend" --format "{{.Status}}" | grep -c "healthy")
FRONTEND_HEALTHY=$(docker ps --filter "name=mynotes-frontend" --format "{{.Status}}" | grep -c "healthy")

if [ "$BACKEND_HEALTHY" -eq 1 ] && [ "$FRONTEND_HEALTHY" -eq 1 ]; then
    echo -e "${GREEN}✓✓✓ 所有服务启动成功！ ✓✓✓${NC}"
    echo ""
    echo "访问地址："
    echo "  前端: http://mynotes.dekun.vip:3000"
    echo "  后端 API: http://mynotes.dekun.vip:3001/api"
    echo "  健康检查: http://mynotes.dekun.vip:3001/api/health"
else
    echo -e "${YELLOW}⚠ 服务正在启动中...${NC}"
    echo ""
    echo "查看后端日志: docker-compose logs backend"
    echo "查看前端日志: docker-compose logs frontend"
    echo "实时日志: docker-compose logs -f"
    echo ""
    echo "如果持续未就绪，运行诊断脚本: ./check-services.sh"
fi

echo "======================================"
echo ""
echo "常用命令："
echo "  查看状态: docker-compose ps"
echo "  查看日志: docker-compose logs -f"
echo "  重启服务: docker-compose restart"
echo "  停止服务: docker-compose down"
echo "  运行诊断: ./check-services.sh"
echo ""
