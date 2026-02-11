#!/bin/bash

# ========================================
# MyNotes SSL 证书配置脚本
# 使用 Let's Encrypt 免费 SSL 证书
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

print_warning() {
    echo -e "${YELLOW}[⚠]${NC} $1"
}

# 配置参数
DOMAIN="mynotes.dekun.vip"
EMAIL="your-email@example.com"  # 修改为你的邮箱
PROJECT_DIR="$(cd "$(dirname "$0")" && pwd)"
SSL_DIR="$PROJECT_DIR/ssl"

print_step "MyNotes SSL 证书配置"
echo "域名: $DOMAIN"
echo "项目目录: $PROJECT_DIR"
echo "SSL 目录: $SSL_DIR"
echo ""

# 检查是否以 root 运行
if [ "$EUID" -ne 0 ]; then
    print_error "请使用 root 权限运行此脚本"
    echo "使用: sudo $0"
    exit 1
fi

# 步骤 1: 安装 certbot
print_step "步骤 1: 检查并安装 certbot"
if ! command -v certbot &> /dev/null; then
    print_info "正在安装 certbot..."
    apt-get update
    apt-get install -y certbot
    print_info "certbot 安装完成"
else
    print_info "certbot 已安装"
fi

# 步骤 2: 创建 SSL 目录
print_step "步骤 2: 创建 SSL 证书目录"
mkdir -p "$SSL_DIR"
print_info "SSL 目录已创建: $SSL_DIR"

# 步骤 3: 停止现有的 Docker 服务（避免端口冲突）
print_step "步骤 3: 临时停止 Docker 服务"
cd "$PROJECT_DIR"
if docker compose ps | grep -q "mynotes-frontend"; then
    print_info "正在停止前端服务..."
    docker compose stop frontend
    print_info "前端服务已停止"
else
    print_info "前端服务未运行,跳过"
fi

# 步骤 4: 获取 SSL 证书
print_step "步骤 4: 获取 SSL 证书"
print_warning "请确保:"
print_warning "1. 域名 $DOMAIN 已正确解析到此服务器"
print_warning "2. 端口 80 和 443 已开放"
echo ""
read -p "按回车继续..."

print_info "正在获取 SSL 证书..."

# 使用 standalone 模式获取证书
certbot certonly --standalone \
    --preferred-challenges http \
    --email "$EMAIL" \
    --agree-tos \
    --no-eff-email \
    -d "$DOMAIN"

if [ $? -eq 0 ]; then
    print_info "SSL 证书获取成功!"
else
    print_error "SSL 证书获取失败"
    print_info "正在恢复服务..."
    docker compose up -d frontend
    exit 1
fi

# 步骤 5: 复制证书到项目目录
print_step "步骤 5: 复制证书到项目目录"
CERT_PATH="/etc/letsencrypt/live/$DOMAIN"

if [ -d "$CERT_PATH" ]; then
    cp "$CERT_PATH/fullchain.pem" "$SSL_DIR/"
    cp "$CERT_PATH/privkey.pem" "$SSL_DIR/"
    chmod 644 "$SSL_DIR/fullchain.pem"
    chmod 600 "$SSL_DIR/privkey.pem"
    print_info "证书已复制到 $SSL_DIR"
else
    print_error "证书目录不存在: $CERT_PATH"
    exit 1
fi

# 步骤 6: 设置证书自动续期
print_step "步骤 6: 设置证书自动续期"

# 创建续期钩子脚本
RENEW_HOOK="/etc/letsencrypt/renewal-hooks/post/mynotes-renew.sh"
mkdir -p "$(dirname "$RENEW_HOOK")"

cat > "$RENEW_HOOK" << EOF
#!/bin/bash
# MyNotes SSL 证书续期后钩子

# 复制新证书到项目目录
cp /etc/letsencrypt/live/$DOMAIN/fullchain.pem $SSL_DIR/
cp /etc/letsencrypt/live/$DOMAIN/privkey.pem $SSL_DIR/
chmod 644 $SSL_DIR/fullchain.pem
chmod 600 $SSL_DIR/privkey.pem

# 重启 Docker 前端服务以加载新证书
cd $PROJECT_DIR
docker compose restart frontend

echo "MyNotes SSL 证书已更新并重启服务"
EOF

chmod +x "$RENEW_HOOK"
print_info "续期钩子已创建: $RENEW_HOOK"

# 测试自动续期
print_info "测试证书自动续期..."
certbot renew --dry-run

if [ $? -eq 0 ]; then
    print_info "自动续期测试通过"
else
    print_warning "自动续期测试失败,请检查配置"
fi

# 步骤 7: 重启服务
print_step "步骤 7: 重启服务"
cd "$PROJECT_DIR"
docker compose up -d --build

print_info "等待服务启动..."
sleep 10

# 步骤 8: 验证配置
print_step "步骤 8: 验证 HTTPS 配置"

# 检查容器状态
docker compose ps

echo ""
print_info "正在测试 HTTPS 连接..."
sleep 5

# 测试 HTTPS
if curl -k -f https://localhost/api/health 2>/dev/null; then
    print_info "HTTPS 本地测试成功"
else
    print_warning "HTTPS 本地测试失败,请检查日志"
fi

print_step "SSL 证书配置完成!"
echo ""
echo "访问地址:"
echo "  - https://mynotes.dekun.vip"
echo ""
echo "证书信息:"
echo "  证书路径: $SSL_DIR"
echo "  证书有效期: 90 天"
echo "  自动续期: 已配置 (certbot 会自动续期)"
echo ""
echo "查看日志:"
echo "  docker compose logs -f frontend"
echo ""
echo "手动续期证书:"
echo "  sudo certbot renew"
echo ""
echo "证书续期后会自动:"
echo "  1. 复制新证书到项目目录"
echo "  2. 重启前端服务"
echo ""
