# 云端服务重启完整指南

## 🚀 快速开始（推荐方式）

### 方式一：使用自动化脚本（最简单）

```bash
# 1. SSH 登录到腾讯云服务器
ssh root@your-server-ip

# 2. 进入项目目录
cd /home/dk/projects/MyNotes

# 3. 拉取最新代码（包含新的脚本）
git pull origin main

# 4. 赋予脚本执行权限（首次需要）
chmod +x deploy-cloud.sh start.sh check-services.sh

# 5. 运行部署脚本
./deploy-cloud.sh
```

**这个脚本会自动完成：**
- ✅ 拉取 GitHub 最新代码
- ✅ 检查并创建 .env 文件
- ✅ 检查并启动 MySQL
- ✅ 检查并启动 Docker
- ✅ 停止旧容器
- ✅ 重新构建并启动服务
- ✅ 等待服务就绪
- ✅ 验证服务状态

---

## 📋 详细步骤（手动操作）

如果你想了解每一步在做什么，或者脚本执行失败需要手动处理：

### 第一步：SSH 登录服务器

```bash
ssh root@your-server-ip

# 或使用其他用户
ssh ubuntu@your-server-ip
```

### 第二步：进入项目目录

```bash
# 进入 MyNotes 项目目录
cd /home/dk/projects/MyNotes

# 确认当前目录
pwd
```

### 第三步：拉取最新代码

```bash
# 查看当前分支
git branch

# 查看远程更新
git fetch origin

# 拉取最新代码
git pull origin main

# 如果有冲突，查看状态
git status

# 查看最新的提交
git log -1
```

**预期看到的最新提交：**
```
commit d8baaa9...
Author: ...
Date: ...

Fix critical security issues and configure Docker MySQL connection
```

### 第四步：检查并配置 .env 文件

```bash
# 检查 .env 文件是否存在
ls -la .env

# 如果不存在，创建它
cat > .env << 'EOF'
# 数据库配置
DB_PASSWORD=Zdk@2026

# JWT 密钥（至少 32 字符）
JWT_SECRET=your-secure-jwt-secret-at-least-32-characters-long-xxxxx

# 腾讯云 COS 配置
COS_SECRET_ID=your-cos-secret-id
COS_SECRET_KEY=your-cos-secret-key
COS_BUCKET=your-bucket-name
COS_REGION=ap-guangzhou
EOF

# 设置安全权限
chmod 600 .env

# 编辑填入正确的值
vi .env
# 或
nano .env

# 验证配置（不显示敏感信息）
cat .env | grep -v "PASSWORD\|SECRET"
```

**必需的环境变量：**
- `DB_PASSWORD`: 数据库密码
- `JWT_SECRET`: JWT 密钥（至少 32 字符）
- `COS_SECRET_ID`: 腾讯云对象存储密钥 ID
- `COS_SECRET_KEY`: 腾讯云对象存储密钥
- `COS_BUCKET`: COS 存储桶名称
- `COS_REGION`: COS 区域（如 ap-guangzhou）

### 第五步：检查 MySQL 服务

```bash
# 检查 MySQL 状态
sudo systemctl status mysql

# 如果未运行，启动 MySQL
sudo systemctl start mysql

# 设置开机自启
sudo systemctl enable mysql

# 验证 MySQL 监听
sudo netstat -tlnp | grep 3306

# 应该看到：
# tcp        0      0 0.0.0.0:3306            0.0.0.0:*               LISTEN
# 或
# tcp        0      0 127.0.0.1:3306          0.0.0.0:*               LISTEN

# 测试数据库连接
mysql -h 127.0.0.1 -u MyNotes -p MyNotes
# 输入密码后应该能成功连接
```

### 第六步：检查 Docker 服务

```bash
# 检查 Docker 状态
sudo systemctl status docker

# 如果未运行，启动 Docker
sudo systemctl start docker

# 设置开机自启
sudo systemctl enable docker

# 验证 Docker 版本
docker --version
docker compose --version
```

### 第七步：停止旧容器

```bash
# 查看当前运行的容器
docker compose ps

# 停止并删除旧容器
docker compose down

# 确认容器已停止
docker ps -a | grep mynotes
```

### 第八步：重新构建并启动服务

```bash
# 重新构建镜像并启动（推荐 - 确保使用最新代码）
docker compose up -d --build

# 或者只启动（如果代码没变化）
docker compose up -d

# 等待服务启动
sleep 10

# 查看容器状态
docker compose ps
```

**预期输出：**
```
NAME                 IMAGE                    STATUS                   PORTS
mynotes-backend      mynotes-backend         Up XX seconds (healthy)  0.0.0.0:3001->3001/tcp
mynotes-frontend     mynotes-frontend        Up XX seconds (healthy)  0.0.0.0:3000->80/tcp
```

### 第九步：验证服务

```bash
# 1. 查看后端日志（应该看到成功信息）
docker compose logs backend | tail -30

# 应该看到：
# ✓ Environment variables validated successfully
# ✓ Database connection established successfully
# ✓ Server is running on port 3001

# 2. 查看前端日志
docker compose logs frontend | tail -20

# 3. 测试 API 健康检查
curl http://localhost:3001/api/health

# 应该返回：
# {"status":"ok",...}

# 4. 测试前端
curl http://localhost:3000

# 应该返回 HTML 内容

# 5. 查看实时日志
docker compose logs -f

# 按 Ctrl+C 退出日志查看
```

### 第十步：验证外网访问

在本地浏览器中访问：

```
前端 (IP): http://175.24.163.40:3000
前端 (域名 HTTP): http://mynotes.dekun.vip:3000
前端 (域名 HTTPS): https://mynotes.dekun.vip
后端 API: http://175.24.163.40:3000/api/health 或 https://mynotes.dekun.vip/api/health
```

---

## 🔧 重要配置变更说明

### 1. Docker 连接 MySQL 的方式已更改

**之前：** 使用内网 IP (10.0.0.8)
```yaml
environment:
  - DB_HOST=10.0.0.8
```

**现在：** 使用 host.docker.internal（更可靠）
```yaml
extra_hosts:
  - "host.docker.internal:host-gateway"
environment:
  - DB_HOST=host.docker.internal
```

**优点：**
- ✅ 不需要担心内网 IP 变化
- ✅ 更标准的 Docker 主机访问方式
- ✅ 跨平台兼容

### 2. 环境变量验证

现在后端启动时会自动验证环境变量：
- 检查所有必需的环境变量是否存在
- 验证 JWT_SECRET 长度（至少 32 字符）
- 如果配置不完整，会拒绝启动并显示详细错误

### 3. 端口配置

- **Backend**: 3001 (已修复 Dockerfile 端口不匹配)
- **Frontend**: 3000 (映射到容器内的 80)

---

## ⚙️ 设置开机自启（推荐）

### 方式一：使用 systemd 服务

```bash
# 创建 systemd 服务文件
sudo nano /etc/systemd/system/mynotes.service
```

添加以下内容（**修改 WorkingDirectory 为你的项目路径**）：

```ini
[Unit]
Description=MyNotes Application
Requires=docker.service mysql.service
After=docker.service mysql.service

[Service]
Type=oneshot
RemainAfterExit=yes
WorkingDirectory=/home/dk/projects/MyNotes
ExecStart=/usr/bin/docker compose up -d
ExecStop=/usr/bin/docker compose down
TimeoutStartSec=0

[Install]
WantedBy=multi-user.target
```

启用服务：

```bash
# 重载 systemd
sudo systemctl daemon-reload

# 启用开机自启
sudo systemctl enable mynotes.service

# 立即启动
sudo systemctl start mynotes.service

# 查看状态
sudo systemctl status mynotes.service
```

### 方式二：利用 Docker 的 restart 策略

docker compose.yml 已配置 `restart: unless-stopped`，所以只需确保 Docker 开机自启：

```bash
sudo systemctl enable docker
sudo systemctl enable mysql
```

重启服务器后，Docker 会自动启动之前运行的容器。

---

## 🔍 故障排查

### 问题 1: 容器启动失败

```bash
# 查看详细错误日志
docker compose logs backend
docker compose logs frontend

# 常见原因：
# 1. 环境变量缺失 -> 检查 .env 文件
# 2. 端口被占用 -> sudo netstat -tlnp | grep 3001
# 3. 数据库连接失败 -> 检查 MySQL 服务
```

### 问题 2: 环境变量错误

```bash
# 错误信息：
# CRITICAL: Missing required environment variables

# 解决方法：
cat .env  # 检查 .env 文件
vi .env   # 编辑并填入正确的值

# 重启服务
docker compose down
docker compose up -d
```

### 问题 3: 数据库连接失败

```bash
# 错误信息：
# Error: Unable to connect to database

# 检查步骤：
# 1. MySQL 是否运行
sudo systemctl status mysql

# 2. 测试连接
mysql -h 127.0.0.1 -u MyNotes -p MyNotes

# 3. 检查 MySQL 监听地址
sudo grep bind-address /etc/mysql/mysql.conf.d/mysqld.cnf

# 4. 从容器内测试
docker exec -it mynotes-backend sh
ping host.docker.internal
```

### 问题 4: 容器 unhealthy

```bash
# 查看健康检查日志
docker inspect mynotes-backend | grep -A 10 Health

# 常见原因：
# 1. 应用启动慢 -> 等待更长时间
# 2. 端口配置错误 -> 检查 Dockerfile EXPOSE
# 3. 数据库连接失败 -> 检查 MySQL

# 重启容器
docker compose restart backend
```

### 问题 5: Git pull 失败

```bash
# 如果有本地修改冲突
git status
git stash  # 暂存本地修改
git pull origin main
git stash pop  # 恢复本地修改

# 如果网络问题
# 检查 GitHub 访问
ping github.com

# 或者手动下载代码
# wget https://github.com/yelin-zdk/MyNotes/archive/refs/heads/main.zip
```

---

## 📊 监控和维护

### 查看服务状态

```bash
# 查看所有容器
docker compose ps

# 查看资源使用
docker stats mynotes-backend mynotes-frontend

# 查看磁盘使用
df -h
du -sh /root/MyNotes/*

# 查看日志大小
du -sh backend/logs/
```

### 日志管理

```bash
# 查看实时日志
docker compose logs -f

# 查看最近 100 行
docker compose logs --tail 100

# 只看后端
docker compose logs -f backend

# 只看前端
docker compose logs -f frontend

# 保存日志到文件
docker compose logs > /tmp/mynotes-logs-$(date +%Y%m%d).log
```

### 清理和优化

```bash
# 清理未使用的镜像
docker image prune -a

# 清理未使用的容器
docker container prune

# 清理未使用的卷
docker volume prune

# 查看 Docker 磁盘占用
docker system df

# 完整清理（谨慎使用）
docker system prune -a
```

---

## 🎯 完整的云端重启流程总结

### 快速版（使用脚本）

```bash
ssh root@your-server-ip
cd /home/dk/projects/MyNotes
git pull origin main
chmod +x deploy-cloud.sh
./deploy-cloud.sh
```

### 完整版（手动步骤）

```bash
# 1. 登录服务器
ssh root@your-server-ip

# 2. 进入项目目录
cd /home/dk/projects/MyNotes

# 3. 拉取最新代码
git pull origin main

# 4. 检查/创建 .env 文件
ls -la .env || vi .env

# 5. 检查基础服务
sudo systemctl status mysql
sudo systemctl status docker

# 6. 停止旧容器
docker compose down

# 7. 重新构建并启动
docker compose up -d --build

# 8. 验证服务
docker compose ps
docker compose logs backend | tail -20
curl http://localhost:3001/api/health
```

---

## 📞 需要帮助？

### 使用诊断脚本

```bash
./check-services.sh
```

它会检查：
- MySQL 服务状态和配置
- Docker 服务状态
- 环境变量配置
- 容器运行状态
- 端口占用情况
- 数据库连接测试
- API 健康检查
- Docker 网络配置

### 查看文档

- `DOCKER_MYSQL_CONNECTION.md` - Docker MySQL 连接配置
- `MYSQL_SETUP.md` - MySQL 详细配置
- `SERVER_RESTART_GUIDE.md` - 服务器重启指南
- `START_SERVICES.md` - 服务启动详细说明

### 常用命令速查

| 操作 | 命令 |
|------|------|
| 快速部署 | `./deploy-cloud.sh` |
| 诊断检查 | `./check-services.sh` |
| 启动服务 | `docker compose up -d` |
| 停止服务 | `docker compose down` |
| 重启服务 | `docker compose restart` |
| 查看状态 | `docker compose ps` |
| 查看日志 | `docker compose logs -f` |
| 重新构建 | `docker compose up -d --build` |
| 进入容器 | `docker exec -it mynotes-backend sh` |
| 测试 API | `curl http://localhost:3001/api/health` |
