# MyNotes Docker 部署文档

## 服务器信息

- **系统版本**: Ubuntu Server 24.04 LTS 64bit
- **内网IP**: 10.0.0.8
- **外网IP**: 175.24.163.40
- **数据库**: MySQL 8.0+
- **对象存储**: 腾讯云 COS

## 前置要求

### 1. 安装 Docker 和 Docker Compose

```bash
# 更新系统包
sudo apt update && sudo apt upgrade -y

# 安装必要的依赖
sudo apt install -y apt-transport-https ca-certificates curl software-properties-common

# 添加 Docker GPG 密钥（使用阿里云镜像源，国内访问更稳定）
curl -fsSL https://mirrors.aliyun.com/docker-ce/linux/ubuntu/gpg | sudo gpg --dearmor -o /usr/share/keyrings/docker-archive-keyring.gpg

# 添加 Docker 仓库（使用阿里云镜像）
echo "deb [arch=amd64 signed-by=/usr/share/keyrings/docker-archive-keyring.gpg] https://mirrors.aliyun.com/docker-ce/linux/ubuntu $(lsb_release -cs) stable" | sudo tee /etc/apt/sources.list.d/docker.list > /dev/null

# 安装 Docker
sudo apt update
sudo apt install -y docker-ce docker-ce-cli containerd.io docker-compose-plugin

# 启动 Docker 服务
sudo systemctl start docker
sudo systemctl enable docker

# 验证安装
docker --version
docker compose version

# 配置 Docker 镜像加速器（提高镜像拉取速度）
sudo mkdir -p /etc/docker
sudo tee /etc/docker/daemon.json <<-'EOF'
{
  "registry-mirrors": [
    "https://mirror.ccs.tencentyun.com",
    "https://registry.docker-cn.com",
    "https://docker.mirrors.ustc.edu.cn"
  ],
  "log-driver": "json-file",
  "log-opts": {
    "max-size": "100m",
    "max-file": "3"
  }
}
EOF

# 重启 Docker 服务使配置生效
sudo systemctl daemon-reload
sudo systemctl restart docker

# 将当前用户添加到 docker 组（可选，避免每次使用 sudo）
sudo usermod -aG docker $USER
newgrp docker
```

**注意**：如果上述阿里云镜像源仍然无法访问，可以尝试使用清华大学镜像源：
```bash
# 使用清华大学镜像源
curl -fsSL https://mirrors.tuna.tsinghua.edu.cn/docker-ce/linux/ubuntu/gpg | sudo gpg --dearmor -o /usr/share/keyrings/docker-archive-keyring.gpg

echo "deb [arch=amd64 signed-by=/usr/share/keyrings/docker-archive-keyring.gpg] https://mirrors.tuna.tsinghua.edu.cn/docker-ce/linux/ubuntu $(lsb_release -cs) stable" | sudo tee /etc/apt/sources.list.d/docker.list > /dev/null
```

### 2. 配置 MySQL 数据库

```bash
# 安装 MySQL（如果未安装）
sudo apt install -y mysql-server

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
```

### 3. 配置防火墙

```bash
# 允许 HTTP 和 HTTPS 流量
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw allow 3000/tcp

# 启用防火墙
sudo ufw enable

# 查看防火墙状态
sudo ufw status
```

## 部署步骤

### 1. 克隆项目代码

```bash
# 创建项目目录
mkdir -p /opt/mynotes
cd /opt/mynotes

# 克隆代码（替换为您的 GitHub 仓库地址）
git clone https://github.com/your-username/MyNotes.git .

# 或者使用 scp 从本地上传
# scp -r /path/to/MyNotes root@175.24.163.40:/opt/mynotes/
```

### 2. 配置环境变量

```bash
# 复制环境变量示例文件
cp .env.example .env

# 编辑环境变量文件
nano .env
```

**重要配置项说明**：

```bash
# MySQL 根密码（用于 Docker MySQL 容器）
MYSQL_ROOT_PASSWORD=your_strong_root_password

# JWT 密钥（用于用户认证，建议使用随机字符串）
# 生成方法：openssl rand -base64 32
JWT_SECRET=your_generated_jwt_secret_key

# 腾讯云 COS 配置
COS_SECRET_ID=your_tencent_cloud_secret_id
COS_SECRET_KEY=your_tencent_cloud_secret_key
COS_BUCKET=your-bucket-name
COS_REGION=ap-guangzhou

# 数据库配置（使用本地 MySQL）
DB_HOST=10.0.0.8
DB_PORT=3306
DB_NAME=MyNotes
DB_USER=MyNotes
DB_PASSWORD=Zdk@2026
```

### 3. 创建必要的目录

```bash
# 创建日志和上传目录
mkdir -p backend/logs
mkdir -p backend/uploads
mkdir -p mysql/init

# 设置权限
chmod -R 755 backend/logs
chmod -R 755 backend/uploads
```

### 4. 构建和启动服务

```bash
# 构建 Docker 镜像
docker compose build

# 启动所有服务
docker compose up -d

# 查看服务状态
docker compose ps

# 查看日志
docker compose logs -f
```

### 5. 初始化数据库

```bash
# 进入后端容器
docker compose exec backend sh

# 运行数据库迁移（如果有迁移脚本）
# npm run migrate

# 创建初始管理员账户（根据您的应用逻辑）
# node scripts/createAdmin.js

# 退出容器
exit
```

### 6. 验证部署

```bash
# 检查所有容器是否正常运行
docker compose ps

# 测试后端 API
curl http://localhost:3000/api/health
curl http://175.24.163.40:3000/api/health

# 测试前端访问
curl http://localhost
curl http://175.24.163.40

# 查看容器日志
docker compose logs backend
docker compose logs frontend
```

**访问应用**：
- 前端地址：http://175.24.163.40
- 后端 API：http://175.24.163.40:3000/api

## 常见问题

### 1. 容器无法启动

```bash
# 查看详细日志
docker compose logs -f

# 检查端口占用
sudo netstat -tulpn | grep :80
sudo netstat -tulpn | grep :3000

# 重启服务
docker compose restart
```

### 2. 数据库连接失败

```bash
# 检查 MySQL 服务状态
sudo systemctl status mysql

# 测试数据库连接
mysql -h 10.0.0.8 -u MyNotes -p MyNotes

# 检查数据库用户权限
sudo mysql -u root -p
SHOW GRANTS FOR 'MyNotes'@'localhost';
```

### 3. 前端无法访问后端 API

检查 nginx 配置中的代理设置：
```bash
# 查看 nginx 配置
docker compose exec frontend cat /etc/nginx/conf.d/default.conf

# 重启前端容器
docker compose restart frontend
```

### 4. 文件上传失败

检查腾讯云 COS 配置：
```bash
# 查看环境变量
docker compose exec backend env | grep COS

# 测试 COS 连接（需要在后端容器中）
docker compose exec backend node -e "console.log(process.env.COS_SECRET_ID)"
```

## 维护命令

### 日常维护

```bash
# 查看所有容器状态
docker compose ps

# 查看实时日志
docker compose logs -f

# 查看特定服务日志
docker compose logs -f backend
docker compose logs -f frontend

# 重启所有服务
docker compose restart

# 重启特定服务
docker compose restart backend
docker compose restart frontend

# 停止所有服务
docker compose stop

# 启动所有服务
docker compose start
```

### 更新应用

```bash
# 拉取最新代码
cd /opt/mynotes
git pull origin main

# 重新构建镜像
docker compose build

# 重启服务
docker compose up -d

# 查看更新后的状态
docker compose ps
```

### 数据备份

```bash
# 备份 MySQL 数据库
docker compose exec mysql mysqldump -u MyNotes -pZdk@2026 MyNotes > backup_$(date +%Y%m%d_%H%M%S).sql

# 或使用主机 MySQL
mysqldump -h 10.0.0.8 -u MyNotes -pZdk@2026 MyNotes > backup_$(date +%Y%m%d_%H%M%S).sql

# 备份上传文件
tar -czf uploads_backup_$(date +%Y%m%d_%H%M%S).tar.gz backend/uploads/

# 恢复数据库
mysql -h 10.0.0.8 -u MyNotes -pZdk@2026 MyNotes < backup_20260116_120000.sql
```

### 清理资源

```bash
# 清理未使用的镜像
docker image prune -a

# 清理未使用的容器
docker container prune

# 清理未使用的卷
docker volume prune

# 查看磁盘使用情况
docker system df
```

## SSL 证书配置（可选）

### 使用 Let's Encrypt 免费证书

```bash
# 安装 Certbot
sudo apt install -y certbot python3-certbot-nginx

# 获取证书（需要域名）
sudo certbot --nginx -d yourdomain.com -d www.yourdomain.com

# 自动续期
sudo certbot renew --dry-run
```

### 配置 HTTPS

修改 `docker-compose.yml` 添加 443 端口：
```yaml
frontend:
  ports:
    - "80:80"
    - "443:443"
  volumes:
    - /etc/letsencrypt:/etc/letsencrypt:ro
```

## 性能优化建议

### 1. 启用 Redis 缓存（可选）

在 `docker-compose.yml` 中添加 Redis 服务：
```yaml
redis:
  image: redis:alpine
  container_name: mynotes-redis
  restart: unless-stopped
  ports:
    - "6379:6379"
  networks:
    - mynotes-network
```

### 2. 配置 Nginx 缓存

编辑 `frontend/nginx.conf` 添加缓存配置：
```nginx
proxy_cache_path /var/cache/nginx levels=1:2 keys_zone=api_cache:10m max_size=100m inactive=60m;
```

### 3. 数据库优化

```bash
# 编辑 MySQL 配置
sudo nano /etc/mysql/mysql.conf.d/mysqld.cnf

# 添加以下配置
[mysqld]
max_connections = 200
innodb_buffer_pool_size = 1G
innodb_log_file_size = 256M
query_cache_size = 64M
```

## 安全建议

### 1. 修改默认密码

```bash
# 修改数据库密码
ALTER USER 'MyNotes'@'localhost' IDENTIFIED BY 'new_strong_password';

# 更新 .env 文件中的密码
nano .env
```

### 2. 配置防火墙规则

```bash
# 只允许必要的端口
sudo ufw default deny incoming
sudo ufw default allow outgoing
sudo ufw allow 22/tcp   # SSH
sudo ufw allow 80/tcp   # HTTP
sudo ufw allow 443/tcp  # HTTPS
sudo ufw enable
```

### 3. 定期更新系统和依赖

```bash
# 更新系统包
sudo apt update && sudo apt upgrade -y

# 更新 Docker 镜像
docker compose pull
docker compose up -d
```

### 4. 限制容器资源

在 `docker-compose.yml` 中添加资源限制：
```yaml
backend:
  deploy:
    resources:
      limits:
        cpus: '1.0'
        memory: 1G
      reservations:
        cpus: '0.5'
        memory: 512M
```

## 监控和日志

### 查看日志

```bash
# 实时查看所有日志
docker compose logs -f

# 查看最近100行日志
docker compose logs --tail=100

# 查看特定时间段的日志
docker compose logs --since 2026-01-16T10:00:00

# 导出日志到文件
docker compose logs > logs_$(date +%Y%m%d_%H%M%S).log
```

### 监控容器资源

```bash
# 查看容器资源使用情况
docker stats

# 查看特定容器的资源使用
docker stats mynotes-backend mynotes-frontend
```

## 故障排查

### 容器健康检查

```bash
# 查看容器健康状态
docker inspect --format='{{.State.Health.Status}}' mynotes-backend

# 查看健康检查日志
docker inspect --format='{{json .State.Health}}' mynotes-backend | jq
```

### 进入容器调试

```bash
# 进入后端容器
docker compose exec backend sh

# 进入前端容器
docker compose exec frontend sh

# 以 root 用户进入
docker compose exec -u root backend sh
```

## 部署常见错误及解决方案

### 错误 1: Dockerfile 文件找不到

**错误信息**：
```
target backend: failed to solve: failed to read dockerfile: open Dockerfile: no such file or directory
```

**原因分析**：
- 本地代码已添加 Dockerfile，但未推送到远程仓库
- 服务器上执行 `git pull` 时无法获取 Dockerfile 文件

**解决方案**：
```bash
# 在本地开发机器上
git status  # 检查是否有未推送的提交
git push    # 推送所有提交到远程仓库

# 在服务器上
cd ~/projects/MyNotes
git pull    # 拉取最新代码
ls -la backend/Dockerfile frontend/Dockerfile  # 确认文件存在
```

**预防措施**：
- 在服务器部署前，确保本地所有更改已提交并推送
- 使用 `git log origin/main..HEAD` 检查未推送的提交

---

### 错误 2: docker-compose.yml 版本字段警告

**警告信息**：
```
WARN[0000] /path/to/docker-compose.yml: the attribute `version` is obsolete,
it will be ignored, please remove it to avoid potential confusion
```

**原因分析**：
- Docker Compose V2 已不再需要 `version` 字段
- 该字段在新版本中已被标记为过时

**解决方案**：
```bash
# 编辑 docker-compose.yml 文件
nano docker-compose.yml

# 删除文件开头的这两行：
# version: '3.8'
# (空行)

# 保存后提交更改
git add docker-compose.yml
git commit -m "Remove obsolete version field from docker-compose.yml"
git push
```

---

### 错误 3: git pull 时文件冲突

**错误信息**：
```
error: The following untracked working tree files would be overwritten by merge:
        docker-compose.yml
Please move or remove them before you merge.
Aborting
```

**原因分析**：
- 服务器上存在未被 Git 追踪的同名文件
- Git 无法自动覆盖该文件以避免数据丢失

**解决方案**：
```bash
# 方案 1：备份并删除冲突文件
mv docker-compose.yml docker-compose.yml.backup
git pull

# 方案 2：如果确认可以覆盖
rm docker-compose.yml
git pull

# 方案 3：如果需要保留本地修改
git stash  # 暂存本地更改
git pull   # 拉取远程代码
git stash pop  # 恢复本地更改（可能需要手动解决冲突）
```

**最佳实践**：
- 首次部署时先 `git clone`，不要手动创建配置文件
- 如有本地配置差异，使用 `.env` 文件而非修改源代码文件

---

### 错误 4: npm ci 参数过时

**错误信息**：
```
RUN npm ci --only=production
...
failed to solve: process "/bin/sh -c npm ci --only=production" did not complete successfully: exit code: 1
```

**原因分析**：
- npm 新版本中 `--only=production` 参数已废弃
- 应该使用 `--omit=dev` 替代

**解决方案**：
```bash
# 在本地修改 Dockerfile
# 将 backend/Dockerfile 中的：
RUN npm ci --only=production

# 改为：
RUN npm ci --omit=dev

# 提交并推送
git add backend/Dockerfile
git commit -m "Update npm ci flag to use --omit=dev"
git push

# 在服务器上
git pull
docker compose build
```

---

### 错误 5: package-lock.json 缺失或被忽略

**错误信息**：
```
npm error code EUSAGE
npm error
npm error The `npm ci` command can only install with an existing package-lock.json or
npm error npm-shrinkwrap.json with lockfileVersion >= 1.
```

**原因分析**：
- `package-lock.json` 文件被 `.gitignore` 忽略，未提交到 Git
- 服务器上拉取代码后缺少该文件
- `npm ci` 命令必须要有 `package-lock.json` 才能工作

**解决方案**：
```bash
# 在本地检查 .gitignore
cat backend/.gitignore

# 如果发现 package-lock.json 被忽略，移除该规则
# 编辑 backend/.gitignore，删除 package-lock.json 这一行

# 添加 package-lock.json 到 Git
git add backend/.gitignore backend/package-lock.json
git commit -m "Add backend package-lock.json for Docker builds"
git push

# 在服务器上
git pull
docker compose build
```

**最佳实践**：
- ✅ **应该提交** `package-lock.json` 到版本控制
- ✅ 确保所有环境使用相同的依赖版本
- ✅ Docker 构建需要 `package-lock.json`
- ❌ **不要忽略** `package-lock.json`（这是过时的做法）

---

### 错误 6: package-lock.json 与 package.json 不同步

**错误信息**：
```
npm error `npm ci` can only install packages when your package.json and package-lock.json
npm error or npm-shrinkwrap.json are in sync.
npm error Missing: @floating-ui/dom@1.7.4 from lock file
```

**原因分析**：
- `package.json` 已更新但 `package-lock.json` 未同步更新
- 依赖的子依赖版本发生变化
- 导致 `npm ci` 无法正确安装依赖

**解决方案**：
```bash
# 在本地项目目录（如 frontend/）
cd frontend

# 删除旧的依赖
rm -rf node_modules package-lock.json

# 重新安装生成新的 package-lock.json
npm install

# 回到项目根目录
cd ..

# 提交更新后的 package-lock.json
git add frontend/package-lock.json
git commit -m "Regenerate package-lock.json to sync with package.json"
git push

# 在服务器上
git pull
docker compose build
```

---

### 错误 7: Node 版本不兼容

**错误信息**：
```
npm warn EBADENGINE Unsupported engine {
npm warn EBADENGINE   package: '@vitejs/plugin-react@5.1.2',
npm warn EBADENGINE   required: { node: '^20.19.0 || >=22.12.0' },
npm warn EBADENGINE   current: { node: 'v18.20.8', npm: '10.8.2' }
npm warn EBADENGINE }
```

**原因分析**：
- Dockerfile 使用的 Node 版本过低（如 Node 18）
- 某些依赖包要求更高版本的 Node（如 Node 20+）
- 导致构建失败或运行时错误

**解决方案**：
```bash
# 在本地修改 Dockerfile
# 将 frontend/Dockerfile 中的：
FROM node:18-alpine AS builder

# 改为：
FROM node:20-alpine AS builder

# 同时建议更新 backend/Dockerfile（如果需要）
FROM node:20-alpine

# 提交并推送
git add frontend/Dockerfile backend/Dockerfile
git commit -m "Upgrade to Node 20 for compatibility"
git push

# 在服务器上
git pull
docker compose build --no-cache  # 使用 --no-cache 确保使用新的基础镜像
```

**版本选择建议**：
- ✅ 使用 **Node 20 LTS**（长期支持版本）
- ✅ 使用 Alpine 变体（`node:20-alpine`）以减小镜像体积
- ⚠️ 避免使用 `node:latest`（版本不固定，可能导致不一致）

---

### 错误 8: MySQL 连接失败（容器环境）

**错误信息**：
```
Error: connect ECONNREFUSED 10.0.0.8:3306
```

**原因分析**：
- Docker 容器网络隔离，无法访问宿主机的 MySQL
- 需要使用正确的网络配置

**解决方案**：

**选项 A：使用宿主机 MySQL**
```yaml
# docker-compose.yml 中修改 backend 服务
backend:
  environment:
    - DB_HOST=host.docker.internal  # macOS/Windows
    # 或
    - DB_HOST=172.17.0.1  # Linux
```

**选项 B：使用 Docker MySQL 容器**
```yaml
# docker-compose.yml 中使用内置 MySQL 服务
backend:
  environment:
    - DB_HOST=mysql  # 使用服务名
  depends_on:
    - mysql
```

---

### 错误 9: 端口已被占用

**错误信息**：
```
Error starting userland proxy: listen tcp 0.0.0.0:80: bind: address already in use
```

**解决方案**：
```bash
# 查看占用端口的进程
sudo lsof -i :80
sudo lsof -i :3000

# 停止占用端口的服务
sudo systemctl stop nginx    # 如果是 nginx
sudo systemctl stop apache2  # 如果是 apache

# 或者修改 docker-compose.yml 使用其他端口
ports:
  - "8080:80"  # 将主机 8080 端口映射到容器 80 端口
```

---

### 错误 10: 权限不足错误

**错误信息**：
```
Got permission denied while trying to connect to the Docker daemon socket
```

**解决方案**：
```bash
# 将当前用户添加到 docker 组
sudo usermod -aG docker $USER

# 刷新用户组（无需重新登录）
newgrp docker

# 验证
docker ps
```

---

### 调试技巧总结

**1. 查看完整构建日志**
```bash
docker compose build --progress=plain --no-cache
```

**2. 分步调试**
```bash
# 只构建特定服务
docker compose build backend
docker compose build frontend

# 单独启动服务
docker compose up backend
docker compose up frontend
```

**3. 检查网络连接**
```bash
# 进入容器测试网络
docker compose exec backend sh
ping mysql
ping host.docker.internal
curl http://backend:3000/api/health
```

**4. 清理缓存重新构建**
```bash
# 清理所有缓存
docker compose down -v
docker system prune -a
docker compose build --no-cache
docker compose up -d
```

---

## 总结

完成以上步骤后，您的 MyNotes 应用应该已经成功部署到腾讯云服务器。

**关键检查点**：
- ✅ Docker 和 Docker Compose 已安装
- ✅ MySQL 数据库已配置
- ✅ 环境变量已正确设置
- ✅ 所有容器正常运行
- ✅ 前端可以通过外网IP访问
- ✅ 后端API正常响应
- ✅ 文件上传到COS正常工作

**访问地址**：
- 前端：http://175.24.163.40
- 后端API：http://175.24.163.40:3000/api

**技术支持**：
如遇到问题，请查看日志文件或联系技术支持。

---

**文档版本**: 1.0
**最后更新**: 2026-01-16

