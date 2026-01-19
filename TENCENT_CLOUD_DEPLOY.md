# MyNotes 腾讯云服务器部署指南

## 📋 服务器信息

- **服务器系统**: Ubuntu Server 24.04 LTS 64bit
- **项目目录**: `/home/dk/projects/MyNotes/`
- **内网IP**: 10.0.0.8
- **外网IP**: 175.24.163.40
- **域名**: mynotes.dekun.vip
- **数据库**: 宿主机 MySQL 8.0+

## 🎯 部署架构

```
浏览器 → Nginx (容器:80) → 前端静态文件
                         ↓
                    /api/* → Backend (容器:3001) → MySQL (宿主机:3306)
                                                 ↓
                                            腾讯云 COS
```

## 📦 前置准备

### 1. 安装必要软件

```bash
# 更新系统
sudo apt update && sudo apt upgrade -y

# 安装 Docker
curl -fsSL https://get.docker.com -o get-docker.sh
sudo sh get-docker.sh

# 启动 Docker 服务
sudo systemctl start docker
sudo systemctl enable docker

# 将当前用户添加到 docker 组（避免每次使用 sudo）
sudo usermod -aG docker $USER
newgrp docker

# 验证 Docker 安装
docker --version
docker compose version
```

### 2. 配置 MySQL 数据库

```bash
# 安装 MySQL（如果未安装）
sudo apt install mysql-server -y

# 启动 MySQL 服务
sudo systemctl start mysql
sudo systemctl enable mysql

# 登录 MySQL
sudo mysql -u root -p

# 执行以下 SQL 命令
CREATE DATABASE IF NOT EXISTS MyNotes DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER IF NOT EXISTS 'MyNotes'@'localhost' IDENTIFIED BY 'Zdk@2026';
GRANT ALL PRIVILEGES ON MyNotes.* TO 'MyNotes'@'localhost';
FLUSH PRIVILEGES;
EXIT;

# 测试数据库连接
mysql -u MyNotes -p'Zdk@2026' -e "USE MyNotes; SHOW TABLES;"
```

### 3. 配置防火墙

```bash
# 允许 HTTP 和 HTTPS 流量
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw allow 3000/tcp  # 前端端口（可选，用于直接访问）
sudo ufw allow 3001/tcp  # 后端端口（可选，用于调试）

# 启用防火墙
sudo ufw enable

# 查看防火墙状态
sudo ufw status
```

## 🚀 部署步骤

### 步骤 1: 清理旧环境（如果存在）

```bash
# 进入项目目录
cd /home/dk/projects/MyNotes/

# 停止并删除所有容器
docker compose down

# 删除旧的镜像（可选）
docker rmi mynotes-backend mynotes-frontend

# 清理未使用的 Docker 资源
docker system prune -f
```

### 步骤 2: 拉取最新代码

```bash
# 如果是首次部署，克隆仓库
# git clone <your-repo-url> /home/dk/projects/MyNotes/

# 如果已存在，拉取最新代码
cd /home/dk/projects/MyNotes/
git pull origin main
```

### 步骤 3: 配置环境变量

```bash
# 复制环境变量模板
cp .env.production .env

# 编辑环境变量文件
nano .env
```

**重要：请修改以下配置项**

```bash
# JWT 密钥 - 生成随机密钥
JWT_SECRET=$(node -e "console.log(require('crypto').randomBytes(64).toString('hex'))")

# 腾讯云 COS 配置
COS_SECRET_ID=your_actual_cos_secret_id
COS_SECRET_KEY=your_actual_cos_secret_key
COS_BUCKET=your-actual-bucket-name
COS_REGION=ap-guangzhou

# 数据库密码（已配置）
DB_PASSWORD=Zdk@2026
```

保存并退出（Ctrl+X, Y, Enter）

### 步骤 4: 验证配置文件

```bash
# 检查 docker-compose.yml
cat docker-compose.yml

# 检查 .env 文件
cat .env

# 检查 Nginx 配置
cat frontend/nginx.conf
```

### 步骤 5: 构建并启动服务

```bash
# 构建镜像（首次部署或代码更新后）
docker compose build --no-cache

# 启动服务
docker compose up -d

# 查看服务状态
docker compose ps

# 查看日志
docker compose logs -f
```

### 步骤 6: 验证部署

```bash
# 1. 检查容器状态
docker compose ps
# 应该看到 mynotes-backend 和 mynotes-frontend 都是 Up 状态

# 2. 检查后端健康状态
curl http://localhost:3001/api/health
# 应该返回: {"status":"ok","timestamp":"..."}

# 3. 检查前端
curl http://localhost:3000
# 应该返回 HTML 内容

# 4. 检查数据库连接
docker compose logs backend | grep -i "database\|mysql\|connected"

# 5. 测试 API 请求
curl http://localhost:3000/api/health
# 应该返回: {"status":"ok","timestamp":"..."}
```

### 步骤 7: 浏览器访问测试

打开浏览器，访问以下地址：

1. **通过 IP 访问**: http://175.24.163.40:3000
2. **通过域名访问**: http://mynotes.dekun.vip（需要配置域名解析）

**预期结果**：
- 页面正常加载
- 可以注册/登录
- API 请求正常，无 CORS 错误

## 🔧 常见问题排查

### 问题 1: CORS 跨域错误

**症状**：浏览器控制台显示 CORS 错误

**解决方案**：

```bash
# 1. 检查后端 CORS 配置
docker compose logs backend | grep -i cors

# 2. 确认 .env 中的 CORS_ORIGIN 包含所有访问方式
cat .env | grep CORS_ORIGIN

# 3. 重启服务
docker compose restart backend
```

### 问题 2: 数据库连接失败

**症状**：后端日志显示数据库连接错误

**解决方案**：

```bash
# 1. 测试宿主机 MySQL 连接
mysql -u MyNotes -p'Zdk@2026' -e "SELECT 1;"

# 2. 检查 MySQL 是否监听正确端口
sudo netstat -tlnp | grep 3306

# 3. 从容器内测试连接
docker compose exec backend sh -c "nc -zv host.docker.internal 3306"

# 4. 查看后端日志
docker compose logs backend | tail -50
```

### 问题 3: 容器无法启动

**症状**：docker compose ps 显示容器状态为 Exit

**解决方案**：

```bash
# 1. 查看详细日志
docker compose logs backend
docker compose logs frontend

# 2. 检查端口占用
sudo netstat -tlnp | grep -E "3000|3001"

# 3. 重新构建
docker compose down
docker compose build --no-cache
docker compose up -d
```

### 问题 4: 前端页面空白

**症状**：访问页面显示空白或 404

**解决方案**：

```bash
# 1. 检查前端容器日志
docker compose logs frontend

# 2. 进入容器检查文件
docker compose exec frontend ls -la /usr/share/nginx/html/

# 3. 检查 Nginx 配置
docker compose exec frontend cat /etc/nginx/conf.d/default.conf

# 4. 重新构建前端
docker compose build --no-cache frontend
docker compose up -d frontend
```

### 问题 5: 文件上传大小限制（413 Request Entity Too Large）

**症状**：上传较大文件时返回 413 错误

**原因**：Nginx 或后端的文件大小限制配置不足

**当前配置**（2026-01-19 已更新）：
- Nginx 限制: **1100MB** (frontend/nginx.conf)
- 收藏附件限制: **1000MB** (backend/src/controllers/collectionAttachmentController.js)
- 笔记附件限制: **1000MB** (backend/src/controllers/attachmentController.js)
- 用户头像限制: **5MB** (backend/src/routes/userRoutes.js)
- Express 全局限制: **1100MB** (backend/src/app.js)

**解决方案**：

```bash
# 1. 检查 Nginx 配置（应该已包含 client_max_body_size）
docker compose exec frontend grep -A 2 "client_max_body_size" /etc/nginx/conf.d/default.conf

# 2. 如果配置正确但仍有问题，重新构建并部署
./redeploy.sh

# 3. 验证后端配置
docker compose logs backend | grep -i "limit\|size"
```

**注意事项**：
- 上传 1GB 文件需要足够的服务器内存（后端使用 memoryStorage）
- 上传大文件需要较长时间，确保网络稳定
- 确保腾讯云 COS 有足够的存储空间

### 问题 6: 图片上传失败

**症状**：上传图片时报错

**解决方案**：

```bash
# 1. 检查 COS 配置
cat .env | grep COS

# 2. 检查后端日志
docker compose logs backend | grep -i "cos\|upload"

# 3. 验证 COS 凭证是否正确
# 登录腾讯云控制台检查 SecretId 和 SecretKey
```

## 📊 服务管理命令

### 启动服务

```bash
docker compose up -d
```

### 停止服务

```bash
docker compose down
```

### 重启服务

```bash
docker compose restart
```

### 查看日志

```bash
# 查看所有服务日志
docker compose logs -f

# 查看特定服务日志
docker compose logs -f backend
docker compose logs -f frontend

# 查看最近 100 行日志
docker compose logs --tail=100 backend
```

### 更新代码并重新部署

```bash
# 1. 拉取最新代码
git pull origin main

# 2. 停止服务
docker compose down

# 3. 重新构建
docker compose build --no-cache

# 4. 启动服务
docker compose up -d

# 5. 查看日志确认
docker compose logs -f
```

### 备份数据

```bash
# 备份 MySQL 数据库
mysqldump -u MyNotes -p'Zdk@2026' MyNotes > mynotes_backup_$(date +%Y%m%d_%H%M%S).sql

# 备份上传文件
tar -czf uploads_backup_$(date +%Y%m%d_%H%M%S).tar.gz backend/uploads/
```

### 恢复数据

```bash
# 恢复数据库
mysql -u MyNotes -p'Zdk@2026' MyNotes < mynotes_backup_20260119_120000.sql

# 恢复上传文件
tar -xzf uploads_backup_20260119_120000.tar.gz
```

## 🔒 安全建议

1. **修改默认密码**
   - 修改数据库密码
   - 生成强随机 JWT_SECRET

2. **配置 HTTPS**
   ```bash
   # 安装 Certbot
   sudo apt install certbot python3-certbot-nginx -y

   # 获取 SSL 证书
   sudo certbot --nginx -d mynotes.dekun.vip
   ```

3. **限制 CORS 来源**
   - 在 .env 中只允许必要的域名

4. **定期更新**
   ```bash
   # 更新系统
   sudo apt update && sudo apt upgrade -y

   # 更新 Docker 镜像
   docker compose pull
   docker compose up -d
   ```

5. **配置防火墙**
   - 只开放必要的端口
   - 考虑使用 fail2ban 防止暴力破解

## 📝 监控和维护

### 查看系统资源使用

```bash
# 查看 Docker 容器资源使用
docker stats

# 查看磁盘使用
df -h

# 查看内存使用
free -h
```

### 设置自动重启

Docker Compose 配置中已包含 `restart: unless-stopped`，容器会在系统重启后自动启动。

### 日志轮转

```bash
# 配置 Docker 日志大小限制
# 编辑 /etc/docker/daemon.json
sudo nano /etc/docker/daemon.json

# 添加以下内容
{
  "log-driver": "json-file",
  "log-opts": {
    "max-size": "10m",
    "max-file": "3"
  }
}

# 重启 Docker
sudo systemctl restart docker
```

## 🎉 部署完成检查清单

- [ ] MySQL 数据库已创建并配置
- [ ] 环境变量文件 .env 已正确配置
- [ ] Docker 容器全部正常运行
- [ ] 后端健康检查通过
- [ ] 前端页面可以正常访问
- [ ] API 请求无 CORS 错误
- [ ] 用户注册/登录功能正常
- [ ] 图片上传功能正常（COS）
- [ ] 防火墙规则已配置
- [ ] 已设置定期备份计划

## 📞 技术支持

如遇到问题，请检查：
1. Docker 容器日志：`docker compose logs -f`
2. MySQL 日志：`sudo tail -f /var/log/mysql/error.log`
3. 系统日志：`sudo journalctl -xe`

---

**部署日期**: 2026-01-19
**文档版本**: v1.0
**维护者**: DK
