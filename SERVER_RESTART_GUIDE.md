# 服务器重启后快速操作指南

## 🚀 方式一：使用自动化脚本（推荐）

### 1. 上传脚本到服务器

将以下文件上传到服务器的 MyNotes 项目目录：
- `start.sh` - 自动启动脚本
- `check-services.sh` - 诊断脚本

```bash
# 在本地执行（将脚本上传到服务器）
scp start.sh root@your-server-ip:/path/to/MyNotes/
scp check-services.sh root@your-server-ip:/path/to/MyNotes/

# 或者使用 git pull（如果脚本已提交）
ssh root@your-server-ip
cd /home/dk/projects/MyNotes
git pull
```

### 2. 运行启动脚本

```bash
# SSH 登录到服务器
ssh root@your-server-ip

# 进入项目目录
cd /home/dk/projects/MyNotes

# 赋予执行权限（首次需要）
chmod +x start.sh check-services.sh

# 运行启动脚本
./start.sh
```

启动脚本会自动：
- ✓ 检查并启动 MySQL
- ✓ 检查并启动 Docker
- ✓ 检查环境变量配置
- ✓ 启动所有 Docker 容器
- ✓ 等待服务就绪并显示状态

### 3. 如果遇到问题，运行诊断脚本

```bash
./check-services.sh
```

诊断脚本会检查：
- MySQL 服务状态和监听端口
- Docker 服务状态
- 环境变量配置
- Docker 容器状态
- 端口占用情况
- 数据库连接测试
- API 健康检查
- Docker 网络配置

---

## 📋 方式二：手动操作

如果不想使用脚本，可以按照以下步骤手动操作：

### 第一步：检查基础服务

```bash
# 检查 MySQL
sudo systemctl status mysql
sudo systemctl start mysql    # 如果未运行

# 检查 Docker
sudo systemctl status docker
sudo systemctl start docker   # 如果未运行
```

### 第二步：进入项目目录

```bash
cd /home/dk/projects/MyNotes

# 例如：
# cd /root/MyNotes
# cd /home/ubuntu/MyNotes
```

### 第三步：检查并创建 .env 文件

```bash
# 检查 .env 是否存在
ls -la .env

# 如果不存在，创建它
cat > .env << 'EOF'
DB_PASSWORD=Zdk@2026
JWT_SECRET=your-secure-jwt-secret-at-least-32-characters-long
COS_SECRET_ID=your-cos-secret-id
COS_SECRET_KEY=your-cos-secret-key
COS_BUCKET=your-bucket-name
COS_REGION=ap-guangzhou
EOF

# 设置安全权限
chmod 600 .env
```

### 第四步：启动服务

```bash
# 启动所有容器
docker-compose up -d

# 等待几秒
sleep 5

# 查看状态
docker-compose ps
```

### 第五步：验证服务

```bash
# 查看后端日志
docker-compose logs backend | tail -20

# 查看前端日志
docker-compose logs frontend | tail -20

# 测试 API
curl http://localhost:3001/api/health

# 查看容器状态（应该显示 healthy）
docker ps
```

---

## 🔍 常见问题排查

### 问题 1: 容器状态显示 unhealthy

```bash
# 查看详细日志
docker-compose logs backend

# 常见原因：
# 1. 数据库连接失败
sudo systemctl status mysql
mysql -h 10.0.0.8 -u MyNotes -p MyNotes

# 2. 环境变量缺失
cat .env

# 3. 端口被占用
sudo netstat -tlnp | grep 3001
```

### 问题 2: 提示缺少环境变量

```
CRITICAL: Missing required environment variables:
  - DB_PASSWORD
  - JWT_SECRET
```

**解决方法：**
```bash
# 检查 .env 文件
cat .env

# 确保包含所有必需的变量
vi .env

# 重启服务
docker-compose down
docker-compose up -d
```

### 问题 3: 数据库连接失败

```
Error: Unable to connect to database
```

**解决方法：**
```bash
# 1. 检查 MySQL 服务
sudo systemctl status mysql
sudo systemctl start mysql

# 2. 检查 MySQL 监听地址
sudo grep bind-address /etc/mysql/mysql.conf.d/mysqld.cnf
# 应该是 0.0.0.0 或 10.0.0.8

# 3. 测试连接
mysql -h 10.0.0.8 -u MyNotes -p MyNotes

# 4. 检查防火墙
sudo ufw status
sudo ufw allow from 172.17.0.0/16 to any port 3306

# 5. 查看 MySQL 监听端口
sudo netstat -tlnp | grep 3306
```

### 问题 4: 端口被占用

```
Error: bind: address already in use
```

**解决方法：**
```bash
# 查看占用端口的进程
sudo netstat -tlnp | grep 3001
sudo netstat -tlnp | grep 3000

# 停止旧容器
docker-compose down

# 或杀掉占用进程
sudo kill -9 <PID>

# 重新启动
docker-compose up -d
```

---

## ⚙️ 设置开机自启（推荐）

### 方式一：使用 systemd 服务

```bash
# 创建 systemd 服务文件
sudo nano /etc/systemd/system/mynotes.service
```

添加以下内容（修改 WorkingDirectory 为你的项目路径）：

```ini
[Unit]
Description=MyNotes Application
Requires=docker.service mysql.service
After=docker.service mysql.service

[Service]
Type=oneshot
RemainAfterExit=yes
WorkingDirectory=/home/dk/projects/MyNotes
ExecStart=/usr/bin/docker-compose up -d
ExecStop=/usr/bin/docker-compose down
TimeoutStartSec=0

[Install]
WantedBy=multi-user.target
```

启用服务：

```bash
# 重载配置
sudo systemctl daemon-reload

# 启用开机自启
sudo systemctl enable mynotes.service

# 启动服务
sudo systemctl start mynotes.service

# 查看状态
sudo systemctl status mynotes.service
```

### 方式二：利用 Docker 的 restart 策略

docker-compose.yml 中已配置 `restart: unless-stopped`，所以只需确保 Docker 开机自启：

```bash
# 设置 Docker 开机自启
sudo systemctl enable docker

# 设置 MySQL 开机自启
sudo systemctl enable mysql
```

这样重启服务器后，Docker 会自动启动之前运行的容器。

---

## 📊 监控和维护

### 查看服务状态

```bash
# 查看所有容器
docker-compose ps

# 查看资源使用
docker stats mynotes-backend mynotes-frontend

# 查看实时日志
docker-compose logs -f

# 只看后端日志
docker-compose logs -f backend

# 只看前端日志
docker-compose logs -f frontend
```

### 重启服务

```bash
# 重启所有服务
docker-compose restart

# 只重启后端
docker-compose restart backend

# 只重启前端
docker-compose restart frontend

# 重新构建并启动
docker-compose up -d --build
```

### 停止服务

```bash
# 停止（保留容器）
docker-compose stop

# 停止并删除容器
docker-compose down

# 停止并删除所有数据（危险！）
docker-compose down -v
```

---

## 📝 快速参考命令

| 操作 | 命令 |
|------|------|
| 快速启动 | `./start.sh` |
| 诊断检查 | `./check-services.sh` |
| 启动服务 | `docker-compose up -d` |
| 停止服务 | `docker-compose down` |
| 重启服务 | `docker-compose restart` |
| 查看状态 | `docker-compose ps` |
| 查看日志 | `docker-compose logs -f` |
| 重新构建 | `docker-compose up -d --build` |
| 进入容器 | `docker exec -it mynotes-backend sh` |
| 测试 API | `curl http://localhost:3001/api/health` |

---

## 🎯 推荐的服务器重启流程

1. **使用自动化脚本（最简单）：**
   ```bash
   ssh root@your-server-ip
   cd /home/dk/projects/MyNotes
   ./start.sh
   ```

2. **使用 systemd 服务（最可靠）：**
   - 设置好 systemd 服务后，重启服务器时自动启动
   - 无需手动操作

3. **手动启动（最灵活）：**
   ```bash
   ssh root@your-server-ip
   cd /home/dk/projects/MyNotes
   docker-compose up -d
   docker-compose ps
   ```

---

## 🆘 需要帮助？

如果遇到问题：
1. 先运行诊断脚本：`./check-services.sh`
2. 查看详细日志：`docker-compose logs -f`
3. 检查具体服务：参考上面的"常见问题排查"部分
