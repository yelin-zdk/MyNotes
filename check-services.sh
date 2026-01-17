#!/bin/bash

# MyNotes 服务诊断脚本
# 用于检查所有服务状态并诊断问题

echo "======================================"
echo "MyNotes 服务诊断脚本"
echo "======================================"
echo ""

# 颜色定义
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# 错误计数
ERROR_COUNT=0

# 1. 检查 MySQL 服务
echo "1. 检查 MySQL 服务..."
if sudo systemctl is-active --quiet mysql; then
    echo -e "${GREEN}✓ MySQL 服务运行中${NC}"

    # 检查 MySQL 监听端口
    MYSQL_LISTEN=$(sudo netstat -tlnp 2>/dev/null | grep :3306 | head -1)
    if [ -n "$MYSQL_LISTEN" ]; then
        echo -e "${GREEN}✓ MySQL 监听端口 3306${NC}"
        echo "  $MYSQL_LISTEN"
    else
        echo -e "${RED}✗ MySQL 未监听端口 3306${NC}"
        ERROR_COUNT=$((ERROR_COUNT + 1))
    fi

    # 检查 MySQL 监听地址
    BIND_ADDRESS=$(sudo grep "^bind-address" /etc/mysql/mysql.conf.d/mysqld.cnf 2>/dev/null || echo "not found")
    echo "  监听地址配置: $BIND_ADDRESS"

else
    echo -e "${RED}✗ MySQL 服务未运行${NC}"
    ERROR_COUNT=$((ERROR_COUNT + 1))
    echo "  执行以下命令启动: sudo systemctl start mysql"
fi
echo ""

# 2. 检查 Docker 服务
echo "2. 检查 Docker 服务..."
if sudo systemctl is-active --quiet docker; then
    echo -e "${GREEN}✓ Docker 服务运行中${NC}"
    DOCKER_VERSION=$(docker --version 2>/dev/null)
    echo "  $DOCKER_VERSION"
else
    echo -e "${RED}✗ Docker 服务未运行${NC}"
    ERROR_COUNT=$((ERROR_COUNT + 1))
    echo "  执行以下命令启动: sudo systemctl start docker"
fi
echo ""

# 3. 检查项目目录
echo "3. 检查项目目录..."
if [ -f "docker-compose.yml" ]; then
    echo -e "${GREEN}✓ 找到 docker-compose.yml${NC}"
    echo "  当前目录: $(pwd)"
else
    echo -e "${RED}✗ 未找到 docker-compose.yml${NC}"
    ERROR_COUNT=$((ERROR_COUNT + 1))
    echo "  请确保在 MyNotes 项目根目录下运行此脚本"
    echo "  使用: cd /path/to/MyNotes"
fi
echo ""

# 4. 检查环境变量文件
echo "4. 检查环境变量文件..."
if [ -f ".env" ]; then
    echo -e "${GREEN}✓ 找到 .env 文件${NC}"

    # 检查必需的环境变量
    REQUIRED_VARS=("DB_PASSWORD" "JWT_SECRET" "COS_SECRET_ID" "COS_SECRET_KEY" "COS_BUCKET" "COS_REGION")
    MISSING_VARS=()

    for VAR in "${REQUIRED_VARS[@]}"; do
        if ! grep -q "^${VAR}=" .env 2>/dev/null; then
            MISSING_VARS+=("$VAR")
        fi
    done

    if [ ${#MISSING_VARS[@]} -eq 0 ]; then
        echo -e "${GREEN}✓ 所有必需的环境变量都已配置${NC}"
    else
        echo -e "${RED}✗ 缺少以下环境变量:${NC}"
        for VAR in "${MISSING_VARS[@]}"; do
            echo "  - $VAR"
        done
        ERROR_COUNT=$((ERROR_COUNT + 1))
    fi

    # 检查 JWT_SECRET 长度
    JWT_SECRET=$(grep "^JWT_SECRET=" .env 2>/dev/null | cut -d'=' -f2)
    if [ -n "$JWT_SECRET" ] && [ ${#JWT_SECRET} -lt 32 ]; then
        echo -e "${YELLOW}⚠ JWT_SECRET 长度不足 32 字符（当前: ${#JWT_SECRET}）${NC}"
        ERROR_COUNT=$((ERROR_COUNT + 1))
    fi
else
    echo -e "${RED}✗ 未找到 .env 文件${NC}"
    ERROR_COUNT=$((ERROR_COUNT + 1))
    echo "  需要创建 .env 文件，包含必需的环境变量"
fi
echo ""

# 5. 检查 Docker 容器
echo "5. 检查 Docker 容器..."
if command -v docker-compose &> /dev/null || command -v docker &> /dev/null; then
    CONTAINERS=$(docker ps -a --filter "name=mynotes" --format "table {{.Names}}\t{{.Status}}\t{{.Ports}}" 2>/dev/null)

    if [ -n "$CONTAINERS" ]; then
        echo "$CONTAINERS"
        echo ""

        # 检查后端容器
        BACKEND_STATUS=$(docker ps --filter "name=mynotes-backend" --format "{{.Status}}" 2>/dev/null)
        if [[ "$BACKEND_STATUS" == *"Up"* ]]; then
            if [[ "$BACKEND_STATUS" == *"healthy"* ]]; then
                echo -e "${GREEN}✓ Backend 容器运行中且健康${NC}"
            else
                echo -e "${YELLOW}⚠ Backend 容器运行中但未就绪${NC}"
                echo "  状态: $BACKEND_STATUS"
            fi
        else
            echo -e "${RED}✗ Backend 容器未运行${NC}"
            ERROR_COUNT=$((ERROR_COUNT + 1))
        fi

        # 检查前端容器
        FRONTEND_STATUS=$(docker ps --filter "name=mynotes-frontend" --format "{{.Status}}" 2>/dev/null)
        if [[ "$FRONTEND_STATUS" == *"Up"* ]]; then
            if [[ "$FRONTEND_STATUS" == *"healthy"* ]]; then
                echo -e "${GREEN}✓ Frontend 容器运行中且健康${NC}"
            else
                echo -e "${YELLOW}⚠ Frontend 容器运行中但未就绪${NC}"
                echo "  状态: $FRONTEND_STATUS"
            fi
        else
            echo -e "${RED}✗ Frontend 容器未运行${NC}"
            ERROR_COUNT=$((ERROR_COUNT + 1))
        fi
    else
        echo -e "${YELLOW}⚠ 未找到 MyNotes 容器${NC}"
        echo "  容器可能未启动，需要运行: docker-compose up -d"
    fi
else
    echo -e "${RED}✗ Docker 命令不可用${NC}"
    ERROR_COUNT=$((ERROR_COUNT + 1))
fi
echo ""

# 6. 检查端口占用
echo "6. 检查端口占用..."
PORT_3001=$(sudo netstat -tlnp 2>/dev/null | grep ":3001 " | head -1)
PORT_3000=$(sudo netstat -tlnp 2>/dev/null | grep ":3000 " | head -1)

if [ -n "$PORT_3001" ]; then
    echo -e "${GREEN}✓ 端口 3001 (Backend) 已占用${NC}"
    echo "  $PORT_3001"
else
    echo -e "${YELLOW}⚠ 端口 3001 (Backend) 未被占用${NC}"
fi

if [ -n "$PORT_3000" ]; then
    echo -e "${GREEN}✓ 端口 3000 (Frontend) 已占用${NC}"
    echo "  $PORT_3000"
else
    echo -e "${YELLOW}⚠ 端口 3000 (Frontend) 未被占用${NC}"
fi
echo ""

# 7. 测试数据库连接
echo "7. 测试数据库连接..."
if [ -f ".env" ]; then
    DB_HOST=$(grep "^DB_HOST=" docker-compose.yml | cut -d'=' -f2 | tr -d ' ' || echo "10.0.0.8")
    DB_USER=$(grep "^DB_USER=" docker-compose.yml | cut -d'=' -f2 | tr -d ' ' || echo "MyNotes")
    DB_NAME=$(grep "^DB_NAME=" docker-compose.yml | cut -d'=' -f2 | tr -d ' ' || echo "MyNotes")
    DB_PASSWORD=$(grep "^DB_PASSWORD=" .env | cut -d'=' -f2)

    echo "  尝试连接: $DB_USER@$DB_HOST/$DB_NAME"

    if command -v mysql &> /dev/null && [ -n "$DB_PASSWORD" ]; then
        if mysql -h "$DB_HOST" -u "$DB_USER" -p"$DB_PASSWORD" -e "USE $DB_NAME; SELECT 1;" &>/dev/null; then
            echo -e "${GREEN}✓ 数据库连接成功${NC}"
        else
            echo -e "${RED}✗ 数据库连接失败${NC}"
            ERROR_COUNT=$((ERROR_COUNT + 1))
            echo "  请检查:"
            echo "  - MySQL 是否运行: sudo systemctl status mysql"
            echo "  - 用户权限是否正确"
            echo "  - 防火墙规则是否允许连接"
        fi
    else
        echo -e "${YELLOW}⚠ 无法测试（mysql 客户端未安装或密码未配置）${NC}"
    fi
fi
echo ""

# 8. 检查最近的容器日志
echo "8. 检查最近的容器日志..."
if docker ps --filter "name=mynotes-backend" --format "{{.Names}}" | grep -q "mynotes-backend"; then
    echo "Backend 最近日志:"
    echo "----------------------------------------"
    docker logs mynotes-backend --tail 10 2>&1
    echo "----------------------------------------"
else
    echo -e "${YELLOW}⚠ Backend 容器未运行，无法查看日志${NC}"
fi
echo ""

# 9. 测试 API 健康检查
echo "9. 测试 API 健康检查..."
if command -v curl &> /dev/null; then
    HEALTH_CHECK=$(curl -s -o /dev/null -w "%{http_code}" http://localhost:3001/api/health 2>/dev/null)

    if [ "$HEALTH_CHECK" = "200" ]; then
        echo -e "${GREEN}✓ API 健康检查通过${NC}"
        curl -s http://localhost:3001/api/health 2>/dev/null | head -3
    else
        echo -e "${RED}✗ API 健康检查失败 (HTTP $HEALTH_CHECK)${NC}"
        ERROR_COUNT=$((ERROR_COUNT + 1))
    fi
else
    echo -e "${YELLOW}⚠ curl 未安装，无法测试${NC}"
fi
echo ""

# 10. Docker 网络检查
echo "10. 检查 Docker 网络..."
NETWORK=$(docker network ls --filter "name=mynotes" --format "{{.Name}}" 2>/dev/null)
if [ -n "$NETWORK" ]; then
    echo -e "${GREEN}✓ Docker 网络存在: $NETWORK${NC}"

    # 获取网络子网
    SUBNET=$(docker network inspect "$NETWORK" --format '{{range .IPAM.Config}}{{.Subnet}}{{end}}' 2>/dev/null)
    if [ -n "$SUBNET" ]; then
        echo "  子网: $SUBNET"
    fi
else
    echo -e "${YELLOW}⚠ Docker 网络未创建${NC}"
fi
echo ""

# 总结
echo "======================================"
echo "诊断总结"
echo "======================================"
if [ $ERROR_COUNT -eq 0 ]; then
    echo -e "${GREEN}✓ 所有检查通过！服务运行正常。${NC}"
else
    echo -e "${RED}✗ 发现 $ERROR_COUNT 个问题需要解决${NC}"
    echo ""
    echo "建议的解决步骤："
    echo "1. 根据上述错误信息，依次解决每个问题"
    echo "2. 如果 MySQL 或 Docker 未运行，先启动它们"
    echo "3. 如果缺少 .env 文件，创建它并填入必需的环境变量"
    echo "4. 如果容器未运行，执行: docker-compose up -d"
    echo "5. 查看详细日志: docker-compose logs -f"
fi
echo ""

# 快捷操作提示
echo "======================================"
echo "快捷操作命令"
echo "======================================"
echo "启动所有服务:     docker-compose up -d"
echo "停止所有服务:     docker-compose down"
echo "重启所有服务:     docker-compose restart"
echo "查看服务状态:     docker-compose ps"
echo "查看实时日志:     docker-compose logs -f"
echo "查看后端日志:     docker-compose logs -f backend"
echo "查看前端日志:     docker-compose logs -f frontend"
echo "重新构建启动:     docker-compose up -d --build"
echo "======================================"
