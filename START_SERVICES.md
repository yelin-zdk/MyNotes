# 服务器重启后启动服务指南

## 快速启动（推荐）

```bash
# 1. 进入项目目录
cd /home/dk/projects/MyNotes

# 2. 启动所有服务
docker compose up -d

# 3. 查看服务状态
docker compose ps

# 4. 查看日志（确认启动成功）
docker compose logs -f
```

## 完整启动流程

### 第一步：检查 Docker 服务

```bash
# 检查 Docker 服务状态
sudo systemctl status docker

# 如果 Docker 未运行，启动它
sudo systemctl start docker

# 设置 Docker 开机自启（推荐）
sudo systemctl enable docker
```

### 第二步：进入项目目录

```bash
# 进入 MyNotes 项目目录
cd /home/dk/projects/MyNotes

# 例如：
# cd /home/dk/projects/MyNotes
# 或
# cd /home/ubuntu/MyNotes
```

### 第三步：检查环境变量

```bash
# 确保 .env 文件存在且包含必要的环境变量
cat .env

# 应该包含：
# DB_PASSWORD=your-password
# JWT_SECRET=your-jwt-secret-at-least-32-chars
# COS_SECRET_ID=your-cos-secret-id
# COS_SECRET_KEY=your-cos-secret-key
# COS_BUCKET=your-bucket
# COS_REGION=your-region
```

如果 .env 文件不存在，创建它：

```bash
cat > .env << 'EOF'
DB_PASSWORD=Zdk@2026
JWT_SECRET=your-jwt-secret-here-must-be-at-least-32-characters-long
COS_SECRET_ID=your-cos-secret-id
COS_SECRET_KEY=your-cos-secret-key
COS_BUCKET=your-bucket
COS_REGION=your-region
EOF

# 设置安全权限
chmod 600 .env
```

### 第四步：启动服务

```bash
# 启动所有服务（后台运行）
docker compose up -d

# 等待几秒让服务启动
sleep 5

# 查看服务状态
docker compose ps
```

预期输出：
```
NAME                 IMAGE                    STATUS                   PORTS
mynotes-backend      mynotes-backend         Up XX seconds (healthy)  0.0.0.0:3001->3001/tcp
mynotes-frontend     mynotes-frontend        Up XX seconds (healthy)  0.0.0.0:3000->80/tcp
```

### 第五步：验证服务

```bash
# 1. 查看后端日志
docker compose logs backend | tail -20

# 应该看到：
# - Environment variables validated successfully
# - Database connection established successfully
# - Server is running on port 3001

# 2. 查看前端日志
docker compose logs frontend | tail -20

# 3. 测试健康检查
curl http://localhost:3001/api/health

# 应该返回：{"status":"ok"}

# 4. 测试前端
curl http://localhost:3000

# 应该返回 HTML 内容
```

## 常见问题处理

### 问题 1: Docker 服务未运行

```bash
# 启动 Docker
sudo systemctl start docker

# 检查状态
sudo systemctl status docker
```

### 问题 2: 环境变量缺失错误

如果看到错误：
```
CRITICAL: Missing required environment variables:
  - DB_PASSWORD
  - JWT_SECRET
```

解决：
```bash
# 创建 .env 文件（见上面第三步）
# 然后重启服务
docker compose down
docker compose up -d
```

### 问题 3: 端口被占用

如果看到错误：
```
Error: bind: address already in use
```

解决：
```bash
# 查看占用端口的进程
sudo netstat -tlnp | grep 3001
sudo netstat -tlnp | grep 3000

# 停止旧容器
docker compose down

# 或者杀掉占用端口的进程
sudo kill -9 <PID>

# 重新启动
docker compose up -d
```

### 问题 4: 容器状态为 unhealthy

```bash
# 查看详细日志
docker compose logs backend --tail=50

# 常见原因：
# 1. 数据库连接失败 - 检查 MySQL 是否运行
sudo systemctl status mysql

# 2. 环境变量错误 - 检查 .env 文件
cat .env

# 3. 端口冲突 - 检查端口占用
sudo netstat -tlnp | grep 3001
```

### 问题 5: 数据库连接失败

```bash
# 1. 检查 MySQL 服务
sudo systemctl status mysql

# 如果未运行，启动它
sudo systemctl start mysql
sudo systemctl enable mysql

# 2. 测试数据库连接
mysql -h 10.0.0.8 -u MyNotes -p MyNotes

# 3. 检查 MySQL 监听地址
sudo netstat -tlnp | grep 3306

# 4. 检查防火墙
sudo ufw status
```

## 设置开机自启

### 方式一：使用 systemd（推荐）

创建 systemd 服务：

```bash
# 创建服务文件
sudo nano /etc/systemd/system/mynotes.service
```

添加以下内容：

```ini
[Unit]
Description=MyNotes Application
Requires=docker.service mysql.service
After=docker.service mysql.service

[Service]
Type=oneshot
RemainAfterExit=yes
WorkingDirectory=/path/to/MyNotes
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

### 方式二：使用 docker compose restart policy

docker compose.yml 中已经配置了 `restart: unless-stopped`，所以 Docker 服务启动时会自动启动容器。

只需确保 Docker 开机自启：

```bash
sudo systemctl enable docker
```

## 完整重启流程脚本

创建一个启动脚本方便使用：

```bash
# 创建启动脚本
cat > ~/start-mynotes.sh << 'EOF'
#!/bin/bash

echo "=== MyNotes 服务启动脚本 ==="

# 检查 MySQL
echo "1. 检查 MySQL 服务..."
sudo systemctl status mysql > /dev/null 2>&1
if [ $? -ne 0 ]; then
    echo "   启动 MySQL..."
    sudo systemctl start mysql
fi

# 检查 Docker
echo "2. 检查 Docker 服务..."
sudo systemctl status docker > /dev/null 2>&1
if [ $? -ne 0 ]; then
    echo "   启动 Docker..."
    sudo systemctl start docker
    sleep 3
fi

# 进入项目目录
echo "3. 进入项目目录..."
cd /home/dk/projects/MyNotes || exit 1

# 启动服务
echo "4. 启动 Docker 服务..."
docker compose up -d

# 等待启动
echo "5. 等待服务启动..."
sleep 5

# 显示状态
echo "6. 服务状态："
docker compose ps

# 显示日志
echo ""
echo "7. 最近日志："
docker compose logs --tail=10

echo ""
echo "=== 启动完成 ==="
echo "访问地址："
echo "  前端: http://mynotes.dekun.vip:3000"
echo "  后端: http://mynotes.dekun.vip:3001/api"
echo ""
echo "查看实时日志: docker compose logs -f"
EOF

# 添加执行权限
chmod +x ~/start-mynotes.sh
```

使用脚本：

```bash
# 启动服务
~/start-mynotes.sh

# 或者添加到 PATH
sudo ln -s ~/start-mynotes.sh /usr/local/bin/start-mynotes
# 然后可以直接运行
start-mynotes
```

## 监控和维护

### 查看服务状态

```bash
# 查看所有容器状态
docker compose ps

# 查看资源使用情况
docker stats mynotes-backend mynotes-frontend

# 查看实时日志
docker compose logs -f

# 只查看后端日志
docker compose logs -f backend

# 只查看前端日志
docker compose logs -f frontend
```

### 重启单个服务

```bash
# 重启后端
docker compose restart backend

# 重启前端
docker compose restart frontend

# 重新构建并重启
docker compose up -d --build backend
```

### 停止服务

```bash
# 停止所有服务（但保留容器）
docker compose stop

# 停止并删除容器
docker compose down

# 停止、删除容器并删除数据卷
docker compose down -v
```

## 快速参考

| 操作 | 命令 |
|------|------|
| 启动所有服务 | `docker compose up -d` |
| 停止所有服务 | `docker compose down` |
| 重启所有服务 | `docker compose restart` |
| 查看状态 | `docker compose ps` |
| 查看日志 | `docker compose logs -f` |
| 重新构建 | `docker compose up -d --build` |
| 查看资源 | `docker stats` |
| 进入容器 | `docker exec -it mynotes-backend sh` |
