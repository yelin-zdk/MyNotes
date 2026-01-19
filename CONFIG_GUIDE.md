# MyNotes 配置文件说明

本文档详细说明了 MyNotes 项目的所有配置文件及其作用。

## 📁 配置文件清单

### 1. `.env` - 环境变量配置文件

**位置**: 项目根目录
**用途**: 存储敏感配置信息和环境变量
**重要性**: ⭐⭐⭐⭐⭐ 必须配置

#### 配置项说明

```bash
# ========================================
# 数据库配置
# ========================================
DB_HOST=host.docker.internal          # 数据库主机地址
                                       # - host.docker.internal: Docker 容器访问宿主机
                                       # - localhost: 本地开发
                                       # - 10.0.0.8: 内网 IP

DB_PORT=3306                          # MySQL 端口，默认 3306

DB_NAME=MyNotes                       # 数据库名称

DB_USER=MyNotes                       # 数据库用户名

DB_PASSWORD=Zdk@2026                  # 数据库密码
                                       # ⚠️ 生产环境请使用强密码

# ========================================
# JWT 配置
# ========================================
JWT_SECRET=your_jwt_secret_key        # JWT 签名密钥
                                       # ⚠️ 必须修改为随机字符串
                                       # 生成方法:
                                       # node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"

# ========================================
# 腾讯云 COS 配置
# ========================================
COS_SECRET_ID=your_cos_secret_id      # 腾讯云 API 密钥 ID
                                       # 获取地址: https://console.cloud.tencent.com/cam/capi

COS_SECRET_KEY=your_cos_secret_key    # 腾讯云 API 密钥 Key

COS_BUCKET=your-bucket-name           # COS 存储桶名称
                                       # 格式: bucket-appid
                                       # 例如: mynotes-1234567890

COS_REGION=ap-guangzhou               # COS 地域
                                       # 可选值: ap-guangzhou, ap-shanghai, ap-beijing 等

# ========================================
# CORS 跨域配置
# ========================================
CORS_ORIGIN=http://mynotes.dekun.vip,https://mynotes.dekun.vip,http://175.24.163.40,http://175.24.163.40:3000,http://localhost:3000
                                       # 允许的跨域来源，多个用逗号分隔
                                       # 包含所有可能的访问方式：
                                       # - 域名（HTTP/HTTPS）
                                       # - IP 地址
                                       # - 带端口的地址
                                       # - 本地开发地址

# ========================================
# 应用配置
# ========================================
NODE_ENV=production                   # 运行环境
                                       # - development: 开发环境
                                       # - production: 生产环境

PORT=3001                             # 后端服务端口

# ========================================
# MySQL Root 密码（可选）
# ========================================
MYSQL_ROOT_PASSWORD=your_root_password # 仅在使用 Docker MySQL 时需要
```

#### 安全建议

1. **不要提交到 Git**
   - `.env` 文件已在 `.gitignore` 中
   - 使用 `.env.example` 作为模板

2. **使用强密码**
   ```bash
   # 生成随机密码
   openssl rand -base64 32
   ```

3. **定期更换密钥**
   - JWT_SECRET 应定期更换
   - 更换后所有用户需要重新登录

---

### 2. `docker-compose.yml` - Docker 编排配置

**位置**: 项目根目录
**用途**: 定义 Docker 服务、网络、卷等
**重要性**: ⭐⭐⭐⭐⭐ 核心配置

#### 服务说明

##### Backend 服务

```yaml
backend:
  build:
    context: ./backend
    dockerfile: Dockerfile
  container_name: mynotes-backend
  restart: unless-stopped          # 自动重启策略
  ports:
    - "3001:3001"                  # 端口映射 宿主机:容器
  extra_hosts:
    - "host.docker.internal:host-gateway"  # 允许容器访问宿主机
  environment:
    # 环境变量从 .env 文件读取
    - NODE_ENV=production
    - PORT=3001
    - DB_HOST=host.docker.internal
    # ... 其他环境变量
  volumes:
    - ./backend/uploads:/app/uploads  # 上传文件持久化
    - ./backend/logs:/app/logs        # 日志持久化
  networks:
    - mynotes-network              # 加入自定义网络
  healthcheck:                     # 健康检查
    test: ["CMD", "node", "-e", "require('http').get('http://localhost:3001/api/health', (r) => {process.exit(r.statusCode === 200 ? 0 : 1)})"]
    interval: 30s
    timeout: 10s
    retries: 3
    start_period: 40s
```

##### Frontend 服务

```yaml
frontend:
  build:
    context: ./frontend
    dockerfile: Dockerfile
  container_name: mynotes-frontend
  restart: unless-stopped
  ports:
    - "3000:80"                    # Nginx 监听 80 端口
  networks:
    - mynotes-network
  depends_on:
    - backend                      # 依赖后端服务
  healthcheck:
    test: ["CMD", "wget", "--quiet", "--tries=1", "--spider", "http://localhost/"]
    interval: 30s
    timeout: 10s
    retries: 3
```

#### 网络配置

```yaml
networks:
  mynotes-network:
    driver: bridge                 # 桥接网络模式
```

#### 卷配置

```yaml
volumes:
  mysql-data:                      # MySQL 数据持久化（可选）
    driver: local
```

---

### 3. `frontend/nginx.conf` - Nginx 配置

**位置**: `frontend/nginx.conf`
**用途**: 前端 Web 服务器配置
**重要性**: ⭐⭐⭐⭐⭐ 核心配置

#### 配置说明

```nginx
server {
    listen 80;                                    # 监听端口
    server_name mynotes.dekun.vip 175.24.163.40 localhost;  # 服务器名称

    root /usr/share/nginx/html;                   # 静态文件根目录
    index index.html;                             # 默认首页

    # Gzip 压缩
    gzip on;
    gzip_vary on;
    gzip_min_length 1024;
    gzip_types text/plain text/css text/xml text/javascript application/x-javascript application/xml+rss application/json application/javascript;

    # 安全头
    add_header X-Frame-Options "SAMEORIGIN" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header X-XSS-Protection "1; mode=block" always;

    # React Router 支持
    location / {
        try_files $uri $uri/ /index.html;         # SPA 路由支持
    }

    # 静态资源缓存
    location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg|woff|woff2|ttf|eot)$ {
        expires 1y;
        add_header Cache-Control "public, immutable";
    }

    # API 代理
    location /api/ {
        proxy_pass http://backend:3001;           # 代理到后端服务
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;

        # OPTIONS 预检请求处理
        if ($request_method = 'OPTIONS') {
            add_header 'Access-Control-Allow-Origin' '$http_origin' always;
            add_header 'Access-Control-Allow-Methods' 'GET, POST, PUT, DELETE, OPTIONS' always;
            add_header 'Access-Control-Allow-Headers' 'DNT,User-Agent,X-Requested-With,If-Modified-Since,Cache-Control,Content-Type,Range,Authorization' always;
            add_header 'Access-Control-Allow-Credentials' 'true' always;
            add_header 'Access-Control-Max-Age' 1728000;
            add_header 'Content-Type' 'text/plain; charset=utf-8';
            add_header 'Content-Length' 0;
            return 204;
        }
    }
}
```

#### 关键配置项

1. **server_name**: 支持多个域名/IP
2. **location /**: SPA 路由支持
3. **location /api/**: API 反向代理
4. **gzip**: 启用压缩，提升性能
5. **缓存策略**: 静态资源长期缓存

---

### 4. `backend/Dockerfile` - 后端镜像构建

**位置**: `backend/Dockerfile`
**用途**: 定义后端 Docker 镜像构建过程
**重要性**: ⭐⭐⭐⭐

```dockerfile
FROM node:20-alpine                # 基础镜像

WORKDIR /app                       # 工作目录

COPY package*.json ./              # 复制依赖文件
RUN npm ci --omit=dev              # 安装生产依赖

COPY . .                           # 复制应用代码

RUN mkdir -p uploads               # 创建上传目录

EXPOSE 3001                        # 暴露端口

HEALTHCHECK --interval=30s --timeout=3s --start-period=40s --retries=3 \
  CMD node -e "require('http').get('http://localhost:3001/api/health', (r) => {process.exit(r.statusCode === 200 ? 0 : 1)})"

CMD ["node", "src/app.js"]         # 启动命令
```

---

### 5. `frontend/Dockerfile` - 前端镜像构建

**位置**: `frontend/Dockerfile`
**用途**: 定义前端 Docker 镜像构建过程（多阶段构建）
**重要性**: ⭐⭐⭐⭐

```dockerfile
# 构建阶段
FROM node:20-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build                  # 构建生产版本

# 生产阶段
FROM nginx:alpine
COPY --from=builder /app/dist /usr/share/nginx/html  # 复制构建产物
COPY nginx.conf /etc/nginx/conf.d/default.conf       # 复制 Nginx 配置
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
```

#### 多阶段构建优势

1. **减小镜像体积**: 最终镜像只包含运行时文件
2. **提高安全性**: 不包含构建工具和源代码
3. **加快部署速度**: 镜像更小，传输更快

---

## 🔧 配置修改指南

### 修改数据库配置

1. 编辑 `.env` 文件
2. 修改 `DB_*` 相关配置
3. 重启后端服务: `docker compose restart backend`

### 修改 CORS 配置

1. 编辑 `.env` 文件
2. 修改 `CORS_ORIGIN`，添加新的域名/IP
3. 重启后端服务: `docker compose restart backend`

### 修改 Nginx 配置

1. 编辑 `frontend/nginx.conf`
2. 重新构建前端: `docker compose build frontend`
3. 重启前端服务: `docker compose up -d frontend`

### 修改端口映射

1. 编辑 `docker-compose.yml`
2. 修改 `ports` 配置
3. 重新启动服务: `docker compose up -d`

---

## 🚨 常见配置错误

### 1. CORS 配置不完整

**错误**: 浏览器报 CORS 错误

**原因**: `CORS_ORIGIN` 未包含所有访问方式

**解决**:
```bash
# 确保包含所有可能的访问方式
CORS_ORIGIN=http://domain.com,https://domain.com,http://ip:port
```

### 2. 数据库连接失败

**错误**: 后端无法连接数据库

**原因**: `DB_HOST` 配置错误

**解决**:
```bash
# Docker 容器访问宿主机 MySQL
DB_HOST=host.docker.internal

# 或使用内网 IP
DB_HOST=10.0.0.8
```

### 3. JWT_SECRET 未修改

**错误**: 使用默认值，安全风险

**解决**:
```bash
# 生成随机密钥
JWT_SECRET=$(node -e "console.log(require('crypto').randomBytes(64).toString('hex'))")
```

### 4. COS 配置错误

**错误**: 图片上传失败

**原因**: COS 凭证或存储桶配置错误

**解决**:
1. 检查 SecretId 和 SecretKey 是否正确
2. 确认存储桶名称格式: `bucket-appid`
3. 确认地域配置正确

---

## 📝 配置检查清单

部署前请确认以下配置：

- [ ] `.env` 文件已创建并填写真实值
- [ ] `JWT_SECRET` 已修改为随机字符串
- [ ] `DB_PASSWORD` 已设置强密码
- [ ] `COS_*` 配置已填写正确的腾讯云凭证
- [ ] `CORS_ORIGIN` 包含所有访问方式
- [ ] `docker-compose.yml` 端口映射正确
- [ ] `frontend/nginx.conf` 的 `server_name` 包含所有域名/IP
- [ ] 数据库已创建并授权
- [ ] 防火墙已开放必要端口

---

## 🔗 相关文档

- [部署指南](TENCENT_CLOUD_DEPLOY.md)
- [故障排查](diagnose.sh)
- [快速部署](deploy-tencent-cloud.sh)

---

**最后更新**: 2026-01-19
