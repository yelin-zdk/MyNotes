#!/bin/bash

# 云端服务重启完整脚本
# 适用于腾讯云服务器 MyNotes 项目

echo "======================================"
echo "云端 MyNotes 服务重启脚本"
echo "======================================"
echo ""

# 颜色定义
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

# 项目目录（根据实际情况修改）
PROJECT_DIR="${PROJECT_DIR:-/home/dk/projects/MyNotes}"

echo -e "${BLUE}步骤 1/8: 进入项目目录${NC}"
cd "$PROJECT_DIR" || {
    echo -e "${RED}✗ 无法进入项目目录: $PROJECT_DIR${NC}"
    echo "请设置正确的项目目录："
    echo "  export PROJECT_DIR=/path/to/MyNotes"
    echo "  然后重新运行此脚本"
    exit 1
}
echo -e "${GREEN}✓ 当前目录: $(pwd)${NC}"
echo ""

echo -e "${BLUE}步骤 2/8: 从 GitHub 拉取最新代码${NC}"
echo "正在拉取代码..."
git pull origin main
if [ $? -eq 0 ]; then
    echo -e "${GREEN}✓ 代码拉取成功${NC}"
else
    echo -e "${RED}✗ 代码拉取失败${NC}"
    echo "请检查："
    echo "  1. 网络连接是否正常"
    echo "  2. GitHub 访问是否正常"
    echo "  3. 本地是否有未提交的修改冲突"
    read -p "是否继续？(y/n) " -n 1 -r
    echo
    if [[ ! $REPLY =~ ^[Yy]$ ]]; then
        exit 1
    fi
fi
echo ""

echo -e "${BLUE}步骤 3/8: 检查 .env 文件${NC}"
if [ ! -f ".env" ]; then
    echo -e "${YELLOW}⚠ .env 文件不存在，正在创建模板...${NC}"
    cat > .env << 'ENVEOF'
# 数据库配置
DB_PASSWORD=your-database-password

# JWT 密钥（至少 32 字符）
JWT_SECRET=your-secure-jwt-secret-at-least-32-characters-long

# 腾讯云 COS 配置
COS_SECRET_ID=your-cos-secret-id
COS_SECRET_KEY=your-cos-secret-key
COS_BUCKET=your-bucket-name
COS_REGION=ap-guangzhou
ENVEOF
    chmod 600 .env
    echo -e "${YELLOW}⚠ .env 模板已创建，请立即编辑填入正确的值！${NC}"
    echo ""
    echo "使用以下命令编辑："
    echo "  vi .env"
    echo "  或"
    echo "  nano .env"
    echo ""
    read -p "按回车继续（编辑完成后）..."
fi

# 验证环境变量
echo "验证环境变量..."
MISSING_VARS=()
for VAR in DB_PASSWORD JWT_SECRET COS_SECRET_ID COS_SECRET_KEY COS_BUCKET COS_REGION; do
    if ! grep -q "^${VAR}=" .env 2>/dev/null || grep -q "^${VAR}=your-" .env 2>/dev/null; then
        MISSING_VARS+=("$VAR")
    fi
done

if [ ${#MISSING_VARS[@]} -gt 0 ]; then
    echo -e "${RED}✗ .env 文件中以下变量缺失或未修改:${NC}"
    for VAR in "${MISSING_VARS[@]}"; do
        echo "  - $VAR"
    done
    echo ""
    echo "请编辑 .env 文件并填入正确的值"
    exit 1
fi

echo -e "${GREEN}✓ 环境变量配置完整${NC}"
echo ""

echo -e "${BLUE}步骤 4/8: 检查 MySQL 服务${NC}"
if sudo systemctl is-active --quiet mysql; then
    echo -e "${GREEN}✓ MySQL 服务运行中${NC}"

    # 检查 MySQL 监听端口
    if sudo netstat -tlnp 2>/dev/null | grep -q ":3306 "; then
        echo -e "${GREEN}✓ MySQL 监听端口 3306${NC}"
    else
        echo -e "${YELLOW}⚠ MySQL 可能未监听 3306 端口${NC}"
    fi
else
    echo -e "${YELLOW}⚠ MySQL 服务未运行，正在启动...${NC}"
    sudo systemctl start mysql
    sleep 2
    if sudo systemctl is-active --quiet mysql; then
        echo -e "${GREEN}✓ MySQL 启动成功${NC}"
    else
        echo -e "${RED}✗ MySQL 启动失败${NC}"
        echo "请检查: sudo systemctl status mysql"
        exit 1
    fi
fi
echo ""

echo -e "${BLUE}步骤 5/8: 检查 Docker 服务${NC}"
if sudo systemctl is-active --quiet docker; then
    echo -e "${GREEN}✓ Docker 服务运行中${NC}"
else
    echo -e "${YELLOW}⚠ Docker 服务未运行，正在启动...${NC}"
    sudo systemctl start docker
    sleep 3
    if sudo systemctl is-active --quiet docker; then
        echo -e "${GREEN}✓ Docker 启动成功${NC}"
    else
        echo -e "${RED}✗ Docker 启动失败${NC}"
        echo "请检查: sudo systemctl status docker"
        exit 1
    fi
fi
echo ""

echo -e "${BLUE}步骤 6/8: 停止旧容器${NC}"
echo "停止并删除旧容器..."
docker compose down
echo -e "${GREEN}✓ 旧容器已停止${NC}"
echo ""

echo -e "${BLUE}步骤 7/8: 重新构建并启动服务${NC}"
echo "重新构建镜像并启动服务（这可能需要几分钟）..."
docker compose up -d --build

if [ $? -eq 0 ]; then
    echo -e "${GREEN}✓ 服务启动命令执行成功${NC}"
else
    echo -e "${RED}✗ 服务启动失败${NC}"
    echo "查看错误日志: docker compose logs"
    exit 1
fi
echo ""

echo -e "${BLUE}步骤 8/8: 等待服务就绪并验证${NC}"
echo "等待 15 秒让服务完全启动..."
for i in {15..1}; do
    echo -ne "\r剩余 $i 秒...  "
    sleep 1
done
echo -e "\r${GREEN}✓ 等待完成${NC}     "
echo ""

# 检查容器状态
echo "容器状态："
docker compose ps
echo ""

# 检查后端日志
echo "后端最近日志："
echo "----------------------------------------"
docker logs mynotes-backend --tail 20 2>&1 | tail -20
echo "----------------------------------------"
echo ""

# 测试健康检查
echo "测试 API 健康检查..."
HEALTH_STATUS=$(curl -s -o /dev/null -w "%{http_code}" http://localhost:3001/api/health 2>/dev/null)

echo ""
echo "======================================"
echo "部署结果"
echo "======================================"

BACKEND_HEALTHY=$(docker ps --filter "name=mynotes-backend" --format "{{.Status}}" | grep -c "healthy")
FRONTEND_HEALTHY=$(docker ps --filter "name=mynotes-frontend" --format "{{.Status}}" | grep -c "healthy")

if [ "$BACKEND_HEALTHY" -eq 1 ] && [ "$FRONTEND_HEALTHY" -eq 1 ] && [ "$HEALTH_STATUS" = "200" ]; then
    echo -e "${GREEN}✓✓✓ 服务重启成功！ ✓✓✓${NC}"
    echo ""
    echo "访问地址："
    echo "  前端 (IP): http://175.24.163.40:3000"
    echo "  前端 (域名 HTTP): http://mynotes.dekun.vip:3000"
    echo "  前端 (域名 HTTPS): https://mynotes.dekun.vip"
    echo "  健康检查: http://175.24.163.40:3000/api/health"
    echo ""
    echo "查看日志："
    echo "  实时日志: docker compose logs -f"
    echo "  后端日志: docker compose logs -f backend"
    echo "  前端日志: docker compose logs -f frontend"
else
    echo -e "${YELLOW}⚠ 服务正在启动中...${NC}"
    echo ""
    echo "容器状态："
    if [ "$BACKEND_HEALTHY" -eq 1 ]; then
        echo -e "  后端: ${GREEN}健康${NC}"
    else
        echo -e "  后端: ${YELLOW}未就绪${NC}"
    fi

    if [ "$FRONTEND_HEALTHY" -eq 1 ]; then
        echo -e "  前端: ${GREEN}健康${NC}"
    else
        echo -e "  前端: ${YELLOW}未就绪${NC}"
    fi

    echo ""
    echo "如果持续未就绪，请："
    echo "  1. 查看日志: docker compose logs -f"
    echo "  2. 运行诊断: ./check-services.sh"
    echo "  3. 检查数据库连接"
fi

echo "======================================"
echo ""
echo "常用命令："
echo "  查看状态: docker compose ps"
echo "  查看日志: docker compose logs -f"
echo "  重启服务: docker compose restart"
echo "  停止服务: docker compose down"
echo "  运行诊断: ./check-services.sh"
echo ""
