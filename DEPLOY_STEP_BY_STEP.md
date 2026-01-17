# MyNotes 云端重新部署详细操作步骤

## 📋 部署前准备

### 确认信息清单

- [ ] 服务器 IP 地址：`your-server-ip`
- [ ] 服务器用户名：`dk`
- [ ] 项目路径：`/home/dk/projects/MyNotes`
- [ ] 数据库密码
- [ ] JWT 密钥（至少 32 字符）
- [ ] 腾讯云 COS 配置信息

---

## 🚀 完整部署流程

### 步骤 1：SSH 登录到服务器

```bash
ssh dk@your-server-ip
```

**预期输出：**
```
Welcome to Ubuntu...
Last login: ...
dk@server:~$
```

**如果连接失败：**
- 检查服务器 IP 是否正确
- 检查网络连接
- 检查 SSH 密钥或密码

---

### 步骤 2：进入项目目录

```bash
cd /home/dk/projects/MyNotes
```

**验证当前目录：**
```bash
pwd
```

**预期输出：**
```
/home/dk/projects/MyNotes
```

**查看目录内容：**
```bash
ls -la
```

**预期看到的文件：**
```
drwxr-xr-x  backend/
drwxr-xr-x  frontend/
-rw-r--r--  docker compose.yml
-rwxr-xr-x  deploy-cloud.sh
-rwxr-xr-x  start.sh
-rwxr-xr-x  check-services.sh
...
```

---

### 步骤 3：查看当前 Git 状态

```bash
git status
```

**预期输出：**
```
On branch main
Your branch is behind 'origin/main' by X commits.
  (use "git pull" to update your local branch)

nothing to commit, working tree clean
```

**如果有未提交的修改：**
```bash
# 查看修改的文件
git status

# 如果要保留修改
git stash

# 如果要放弃修改
git reset --hard HEAD
```

---

### 步骤 4：拉取最新代码

```bash
git pull origin main
```

**预期输出：**
```
remote: Enumerating objects: XX, done.
remote: Counting objects: 100% (XX/XX), done.
remote: Compressing objects: 100% (XX/XX), done.
remote: Total XX (delta XX), reused XX (delta XX)
Unpacking objects: 100% (XX/XX), done.
From https://github.com/yelin-zdk/MyNotes
 * branch            main       -> FETCH_HEAD
   aa2f17e..59030f3  main       -> origin/main
Updating aa2f17e..59030f3
Fast-forward
 backend/Dockerfile                |   4 +-
 backend/src/app.js                |  33 ++++++
 docker compose.yml                |   7 +-
 DOCKER_MYSQL_CONNECTION.md        | 500 ++++++++++++++++++
 MYSQL_SETUP.md                    | 300 +++++++++++
 ...
```

**查看最新提交：**
```bash
git log -1 --oneline
```

**预期输出：**
```
59030f3 Update project path to /home/dk/projects/MyNotes in all scripts and docs
```

---

### 步骤 5：检查并配置 .env 文件

#### 5.1 检查 .env 文件是否存在

```bash
ls -la .env
```

**如果文件存在：**
```
-rw------- 1 dk dk 256 Jan 17 10:00 .env
```

**如果文件不存在：**
```
ls: cannot access '.env': No such file or directory
```

#### 5.2 如果 .env 不存在，创建它

```bash
cat > .env << 'EOF'
# 数据库配置
DB_PASSWORD=Zdk@2026

# JWT 密钥（至少 32 字符）
JWT_SECRET=your-secure-jwt-secret-at-least-32-characters-long-change-this

# 腾讯云 COS 配置
COS_SECRET_ID=your-cos-secret-id
COS_SECRET_KEY=your-cos-secret-key
COS_BUCKET=your-bucket-name
COS_REGION=ap-guangzhou
EOF
```

#### 5.3 设置安全权限

```bash
chmod 600 .env
```

#### 5.4 编辑 .env 文件填入真实值

```bash
vi .env
```

**或使用 nano：**
```bash
nano .env
```

**必须修改的内容：**
- `DB_PASSWORD`: 填入你的实际数据库密码
- `JWT_SECRET`: 修改为至少 32 字符的随机字符串
- `COS_SECRET_ID`: 填入腾讯云 COS 密钥 ID
- `COS_SECRET_KEY`: 填入腾讯云 COS 密钥
- `COS_BUCKET`: 填入你的存储桶名称
- `COS_REGION`: 确认区域（如 ap-guangzhou）

**保存并退出：**
- vi 编辑器：按 `ESC`，输入 `:wq`，按回车
- nano 编辑器：按 `Ctrl+X`，按 `Y`，按回车

#### 5.5 验证 .env 文件（不显示敏感信息）

```bash
cat .env | grep -E "^[A-Z]" | sed 's/=.*/=***/'
```

**预期输出：**
```
DB_PASSWORD=***
JWT_SECRET=***
COS_SECRET_ID=***
COS_SECRET_KEY=***
COS_BUCKET=***
COS_REGION=***
```

---

### 步骤 6：检查 MySQL 服务

#### 6.1 检查 MySQL 状态

```bash
sudo systemctl status mysql
```

**预期输出（运行中）：**
```
● mysql.service - MySQL Community Server
     Loaded: loaded (/lib/systemd/system/mysql.service; enabled)
     Active: active (running) since ...
```

**如果显示 inactive (dead)，启动 MySQL：**
```bash
sudo systemctl start mysql
```

#### 6.2 验证 MySQL 监听端口

```bash
sudo netstat -tlnp | grep 3306
```

**预期输出：**
```
tcp        0      0 0.0.0.0:3306            0.0.0.0:*               LISTEN      12345/mysqld
```

或

```
tcp        0      0 127.0.0.1:3306          0.0.0.0:*               LISTEN      12345/mysqld
```

#### 6.3 测试数据库连接

```bash
mysql -h 127.0.0.1 -u MyNotes -p
```

输入密码后，**预期输出：**
```
Welcome to the MySQL monitor.  Commands end with ; or \g.
Your MySQL connection id is 123
Server version: 8.0.xx MySQL Community Server - GPL

mysql>
```

**在 MySQL 提示符下测试：**
```sql
USE MyNotes;
SHOW TABLES;
EXIT;
```

---

### 步骤 7：检查 Docker 服务

#### 7.1 检查 Docker 状态

```bash
sudo systemctl status docker
```

**预期输出（运行中）：**
```
● docker.service - Docker Application Container Engine
     Loaded: loaded (/lib/systemd/system/docker.service; enabled)
     Active: active (running) since ...
```

**如果未运行，启动 Docker：**
```bash
sudo systemctl start docker
```

#### 7.2 验证 Docker 版本

```bash
docker --version
docker compose --version
```

**预期输出：**
```
Docker version 24.0.x, build ...
docker compose version 1.29.x, build ...
```

或

```
Docker Compose version v2.x.x
```

---

### 步骤 8：查看当前运行的容器

```bash
docker compose ps
```

**如果有旧容器运行，预期输出：**
```
NAME                 IMAGE                    STATUS                   PORTS
mynotes-backend      mynotes-backend         Up 2 days (healthy)      0.0.0.0:3001->3001/tcp
mynotes-frontend     mynotes-frontend        Up 2 days (healthy)      0.0.0.0:3000->80/tcp
```

**或者容器可能已停止：**
```
NAME                 IMAGE                    STATUS
mynotes-backend      mynotes-backend         Exit 0
mynotes-frontend     mynotes-frontend        Exit 0
```

**或者没有容器：**
```
（空输出）
```

---

### 步骤 9：停止并删除旧容器

```bash
docker compose down
```

**预期输出：**
```
Stopping mynotes-frontend ... done
Stopping mynotes-backend  ... done
Removing mynotes-frontend ... done
Removing mynotes-backend  ... done
Removing network mynotes_mynotes-network
```

**验证容器已删除：**
```bash
docker ps -a | grep mynotes
```

**预期输出：**
```
（应该没有输出，表示容器已删除）
```

---

### 步骤 10：重新构建并启动服务

#### 10.1 重新构建镜像并启动容器

```bash
docker compose up -d --build
```

**预期输出（这会需要几分钟）：**
```
Building backend
[+] Building 45.2s (12/12) FINISHED
 => [internal] load build definition from Dockerfile
 => [internal] load .dockerignore
 => [internal] load metadata for docker.io/library/node:20-alpine
 => [1/6] FROM docker.io/library/node:20-alpine
 => [internal] load build context
 => [2/6] WORKDIR /app
 => [3/6] COPY package*.json ./
 => [4/6] RUN npm ci --omit=dev
 => [5/6] COPY . .
 => [6/6] RUN mkdir -p uploads
 => exporting to image
 => => exporting layers
 => => writing image sha256:...
 => => naming to docker.io/library/mynotes-backend

Building frontend
[+] Building 35.1s (11/11) FINISHED
 ...

Creating network "mynotes_mynotes-network" ... done
Creating mynotes-backend  ... done
Creating mynotes-frontend ... done
```

**这个过程会：**
1. 构建 backend 镜像（约 30-60 秒）
2. 构建 frontend 镜像（约 20-40 秒）
3. 创建 Docker 网络
4. 启动容器

---

### 步骤 11：等待服务启动

#### 11.1 等待容器启动（约 15-30 秒）

```bash
echo "等待服务启动..."
sleep 15
```

#### 11.2 查看容器状态

```bash
docker compose ps
```

**预期输出（健康状态）：**
```
NAME                 IMAGE                    STATUS                   PORTS
mynotes-backend      mynotes-backend         Up 20 seconds (healthy)  0.0.0.0:3001->3001/tcp
mynotes-frontend     mynotes-frontend        Up 20 seconds (healthy)  0.0.0.0:3000->80/tcp
```

**注意 STATUS 列：**
- `Up XX seconds (starting)` - 正在启动中，继续等待
- `Up XX seconds (healthy)` - 健康，启动成功 ✅
- `Up XX seconds (unhealthy)` - 不健康，需要检查日志 ⚠️
- `Exit X` - 容器退出，启动失败 ❌

**如果状态是 starting，再等待 10 秒：**
```bash
sleep 10
docker compose ps
```

---

### 步骤 12：查看后端日志

```bash
docker compose logs backend | tail -30
```

**预期看到的成功日志：**
```
mynotes-backend  | Environment variables validated successfully
mynotes-backend  | Database connection established successfully.
mynotes-backend  | Database models synchronized
mynotes-backend  | Server is running on port 3001
mynotes-backend  | Environment: production
mynotes-backend  | API available at: http://localhost:3001/api
```

**关键成功标志：**
- ✅ `Environment variables validated successfully` - 环境变量验证通过
- ✅ `Database connection established successfully` - 数据库连接成功
- ✅ `Server is running on port 3001` - 服务器启动成功

---

### 步骤 13：查看前端日志

```bash
docker compose logs frontend | tail -20
```

**预期看到的成功日志：**
```
mynotes-frontend  | /docker-entrypoint.sh: Configuration complete; ready for start up
```

---

### 步骤 14：测试 API 健康检查

```bash
curl http://localhost:3001/api/health
```

**预期输出：**
```json
{"status":"ok"}
```

**如果返回错误或连接失败：**
```bash
# 查看详细错误
curl -v http://localhost:3001/api/health

# 检查端口是否监听
sudo netstat -tlnp | grep 3001
```

---

### 步骤 15：测试前端

```bash
curl http://localhost:3000 | head -20
```

**预期输出（HTML 内容）：**
```html
<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <link rel="icon" type="image/svg+xml" href="/vite.svg" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>MyNotes</title>
    ...
```

---

### 步骤 16：验证容器网络连接

#### 16.1 查看 Docker 网络

```bash
docker network ls | grep mynotes
```

**预期输出：**
```
abc123def456   mynotes_mynotes-network   bridge    local
```

#### 16.2 进入后端容器测试主机连接

```bash
docker exec -it mynotes-backend sh
```

**在容器内执行：**
```bash
# 测试 host.docker.internal 解析
ping -c 2 host.docker.internal

# 测试 MySQL 端口
nc -zv host.docker.internal 3306
# 或
telnet host.docker.internal 3306

# 退出容器
exit
```

**预期看到 ping 成功和端口连接成功**

---

### 步骤 17：查看完整的服务状态摘要

```bash
echo "=========================================="
echo "服务状态摘要"
echo "=========================================="
echo ""
echo "容器状态："
docker compose ps
echo ""
echo "端口监听："
sudo netstat -tlnp | grep -E "3000|3001"
echo ""
echo "MySQL 状态："
sudo systemctl status mysql | grep Active
echo ""
echo "Docker 状态："
sudo systemctl status docker | grep Active
echo ""
```

---

## ✅ 验证部署成功的标准

### 所有检查项应该通过：

- [ ] **容器状态**：两个容器都显示 `(healthy)`
- [ ] **后端日志**：显示 "Server is running on port 3001"
- [ ] **前端日志**：显示 "ready for start up"
- [ ] **API 健康检查**：`curl http://localhost:3001/api/health` 返回 `{"status":"ok"}`
- [ ] **前端访问**：`curl http://localhost:3000` 返回 HTML
- [ ] **端口监听**：3000 和 3001 端口都在监听
- [ ] **MySQL 连接**：能从容器连接到 host.docker.internal:3306

---

## 🌐 外网访问验证

### 在本地浏览器中访问：

1. **前端页面**：
   ```
   http://mynotes.dekun.vip:3000
   ```
   应该能看到 MyNotes 应用界面

2. **后端 API**：
   ```
   http://mynotes.dekun.vip:3001/api/health
   ```
   应该返回：
   ```json
   {"status":"ok"}
   ```

3. **后端 API 文档**（如果有）：
   ```
   http://mynotes.dekun.vip:3001/
   ```

---

## 🔍 故障排查步骤

### 问题 1：容器启动失败或 unhealthy

```bash
# 查看详细日志
docker compose logs backend
docker compose logs frontend

# 检查容器状态
docker ps -a | grep mynotes

# 查看容器详细信息
docker inspect mynotes-backend
```

**常见原因和解决方法：**

| 错误信息 | 原因 | 解决方法 |
|---------|------|---------|
| `Missing required environment variables` | .env 文件缺失或不完整 | 检查并编辑 .env 文件 |
| `Unable to connect to database` | MySQL 未运行或连接失败 | 检查 MySQL 服务，测试连接 |
| `Port 3001 already in use` | 端口被占用 | 查找并停止占用进程 |
| `JWT_SECRET must be at least 32 characters` | JWT 密钥太短 | 修改 .env 中的 JWT_SECRET |

---

### 问题 2：环境变量错误

```bash
# 检查 .env 文件内容
cat .env

# 检查环境变量是否被容器读取
docker exec mynotes-backend env | grep -E "DB_|JWT_|COS_"

# 重新启动服务使环境变量生效
docker compose down
docker compose up -d
```

---

### 问题 3：数据库连接失败

```bash
# 1. 检查 MySQL 服务
sudo systemctl status mysql

# 2. 启动 MySQL
sudo systemctl start mysql

# 3. 测试从宿主机连接
mysql -h 127.0.0.1 -u MyNotes -p

# 4. 检查 MySQL 监听地址
sudo grep bind-address /etc/mysql/mysql.conf.d/mysqld.cnf

# 5. 如果 bind-address 不是 0.0.0.0 或 127.0.0.1，修改它
sudo vi /etc/mysql/mysql.conf.d/mysqld.cnf
# 修改为：bind-address = 0.0.0.0

# 6. 重启 MySQL
sudo systemctl restart mysql

# 7. 重启容器
docker compose restart backend
```

---

### 问题 4：端口被占用

```bash
# 查看端口占用
sudo netstat -tlnp | grep 3001
sudo netstat -tlnp | grep 3000

# 如果被其他进程占用，停止该进程
sudo kill -9 <PID>

# 或停止旧容器
docker ps -a | grep mynotes
docker rm -f mynotes-backend mynotes-frontend

# 重新启动
docker compose up -d
```

---

### 问题 5：Git pull 失败

```bash
# 如果有本地修改
git status
git stash
git pull origin main
git stash pop

# 如果有冲突
git reset --hard origin/main
git pull origin main

# 如果网络问题
ping github.com
# 可能需要配置代理或使用国内镜像
```

---

## 📊 部署后的日常维护

### 查看实时日志

```bash
# 查看所有服务的实时日志
docker compose logs -f

# 只看后端
docker compose logs -f backend

# 只看前端
docker compose logs -f frontend

# 按 Ctrl+C 退出日志查看
```

### 重启服务

```bash
# 重启所有服务
docker compose restart

# 只重启后端
docker compose restart backend

# 只重启前端
docker compose restart frontend
```

### 查看资源使用

```bash
# 查看容器资源使用
docker stats mynotes-backend mynotes-frontend

# 查看磁盘使用
df -h
du -sh /home/dk/projects/MyNotes/*
```

### 清理日志（如果磁盘空间不足）

```bash
# 查看日志大小
du -sh /home/dk/projects/MyNotes/backend/logs/

# 清理旧日志（谨慎操作）
rm -f /home/dk/projects/MyNotes/backend/logs/*.log.old

# 截断当前日志文件
truncate -s 0 /home/dk/projects/MyNotes/backend/logs/*.log
```

---

## 🎯 快速重新部署命令总结

**如果熟悉流程后，可以使用以下命令快速部署：**

```bash
# 登录服务器
ssh dk@your-server-ip

# 进入项目目录
cd /home/dk/projects/MyNotes

# 拉取代码
git pull origin main

# 停止旧服务
docker compose down

# 重新构建并启动
docker compose up -d --build

# 等待启动
sleep 15

# 查看状态
docker compose ps
docker compose logs backend | tail -20

# 测试
curl http://localhost:3001/api/health
```

---

## 🛠️ 使用自动化脚本（最简单）

```bash
# 登录服务器
ssh dk@your-server-ip

# 进入项目目录
cd /home/dk/projects/MyNotes

# 拉取最新代码
git pull origin main

# 运行自动部署脚本
./deploy-cloud.sh
```

**脚本会自动完成所有步骤并显示结果！**

---

## 📞 需要帮助？

### 运行诊断脚本

```bash
./check-services.sh
```

这个脚本会自动检查：
- MySQL 服务状态
- Docker 服务状态
- 环境变量配置
- 容器运行状态
- 端口占用情况
- 数据库连接
- API 健康检查
- Docker 网络

并提供详细的错误信息和修复建议。

---

## 📚 相关文档

- `CLOUD_DEPLOY_GUIDE.md` - 云端部署指南
- `DOCKER_MYSQL_CONNECTION.md` - Docker MySQL 连接说明
- `MYSQL_SETUP.md` - MySQL 配置指南
- `SERVER_RESTART_GUIDE.md` - 服务器重启指南
- `START_SERVICES.md` - 服务启动说明
