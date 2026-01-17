#!/bin/bash

# 后端启动失败诊断脚本

echo "======================================"
echo "后端容器诊断"
echo "======================================"
echo ""

# 颜色定义
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

echo -e "${BLUE}1. 查看容器状态${NC}"
docker compose ps
echo ""

echo -e "${BLUE}2. 查看后端容器日志（最近 50 行）${NC}"
echo "========================================"
docker compose logs backend --tail 50
echo "========================================"
echo ""

echo -e "${BLUE}3. 查看容器详细信息${NC}"
docker inspect mynotes-backend --format='{{json .State}}' | python3 -m json.tool 2>/dev/null || docker inspect mynotes-backend --format='{{json .State}}'
echo ""

echo -e "${BLUE}4. 检查环境变量${NC}"
echo "检查容器内的环境变量..."
docker exec mynotes-backend env 2>/dev/null | grep -E "DB_|JWT_|COS_|NODE_|PORT" || echo "容器未运行，无法检查环境变量"
echo ""

echo -e "${BLUE}5. 检查 MySQL 连接${NC}"
echo "从宿主机测试 MySQL..."
mysql -h 127.0.0.1 -u MyNotes -p -e "SELECT 1;" 2>&1 | head -5
echo ""

echo -e "${BLUE}6. 检查宿主机 MySQL 状态${NC}"
sudo systemctl status mysql --no-pager | head -10
echo ""

echo -e "${BLUE}7. 检查 MySQL 监听${NC}"
sudo netstat -tlnp | grep 3306
echo ""

echo "======================================"
echo "建议的修复步骤："
echo "======================================"
echo "1. 查看上面的日志输出，找到具体错误信息"
echo "2. 常见问题："
echo "   - 数据库连接失败：检查 MySQL 是否运行"
echo "   - 环境变量缺失：检查 .env 文件"
echo "   - 端口被占用：检查 3001 端口"
echo ""
