# Docker 容器连接宿主机 MySQL 配置说明

## 当前配置方案

你的 docker-compose.yml 现在使用 **host.docker.internal** 方式连接宿主机 MySQL。

### 配置详情

```yaml
backend:
  extra_hosts:
    - "host.docker.internal:host-gateway"  # 添加特殊主机名映射
  environment:
    - DB_HOST=host.docker.internal         # 使用特殊主机名连接宿主机
    - DB_PORT=3306
```

### 工作原理

1. `extra_hosts` 配置创建了一个特殊的主机名 `host.docker.internal`
2. `host-gateway` 会自动解析为宿主机的 IP 地址
3. 容器内的应用通过 `host.docker.internal:3306` 连接宿主机 MySQL
4. 对应用程序来说，就像连接一个普通的远程 MySQL 服务器

### 优点

✅ **保持网络隔离**：容器仍然在独立的网络中，不会直接暴露所有端口
✅ **安全性高**：只暴露必要的端口（3001）
✅ **灵活性好**：可以轻松切换到其他 MySQL（如云数据库）
✅ **跨平台**：在 Linux、Mac、Windows 上都能工作

### 缺点

⚠️ **不是真正的 localhost**：必须使用 `host.docker.internal` 而不是 `localhost`
⚠️ **需要记住特殊主机名**：代码中使用环境变量 `DB_HOST` 时要注意

---

## MySQL 服务被注释的原因

docker-compose.yml 中的 MySQL 服务被注释掉是因为：

```yaml
# MySQL service (optional - if not using external MySQL)
# Commented out because using external MySQL on host
# mysql:
#   image: mysql:8.0
#   ...
```

**这是正确的配置！** 因为：

1. ✅ 你使用的是**宿主机上的 MySQL**，不是容器内的 MySQL
2. ✅ 避免了运行两个 MySQL 实例（浪费资源）
3. ✅ 宿主机 MySQL 的数据不会因为容器重启而丢失
4. ✅ 可以直接在宿主机上管理 MySQL，更方便

---

## 宿主机 MySQL 必需配置

### 1. MySQL 监听地址

编辑 MySQL 配置文件：

```bash
sudo vi /etc/mysql/mysql.conf.d/mysqld.cnf
```

确保 MySQL 监听所有接口（包括 Docker 网络）：

```ini
# 方式一：监听所有接口（推荐）
bind-address = 0.0.0.0

# 方式二：监听本机地址
# bind-address = 127.0.0.1
```

重启 MySQL：

```bash
sudo systemctl restart mysql
```

### 2. 创建数据库和用户

```sql
-- 连接到 MySQL
mysql -u root -p

-- 创建数据库
CREATE DATABASE IF NOT EXISTS MyNotes CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- 创建用户（允许从任何主机连接）
CREATE USER IF NOT EXISTS 'MyNotes'@'%' IDENTIFIED BY 'your-password';

-- 授予权限
GRANT ALL PRIVILEGES ON MyNotes.* TO 'MyNotes'@'%';

-- 刷新权限
FLUSH PRIVILEGES;

-- 验证
SELECT user, host FROM mysql.user WHERE user = 'MyNotes';
```

### 3. 防火墙配置（如果需要）

```bash
# 允许 Docker 网络访问 MySQL
# Docker 默认网络通常是 172.17.0.0/16 或 172.18.0.0/16

sudo ufw allow from 172.17.0.0/16 to any port 3306
sudo ufw allow from 172.18.0.0/16 to any port 3306

# 或者允许本机访问
sudo ufw allow from 127.0.0.1 to any port 3306
```

---

## 验证连接

### 从宿主机测试

```bash
# 测试 MySQL 服务
sudo systemctl status mysql

# 测试监听端口
sudo netstat -tlnp | grep 3306

# 应该看到类似：
# tcp        0      0 0.0.0.0:3306            0.0.0.0:*               LISTEN

# 测试数据库连接
mysql -h 127.0.0.1 -u MyNotes -p MyNotes
```

### 从容器内测试

```bash
# 启动容器
docker-compose up -d

# 进入后端容器
docker exec -it mynotes-backend sh

# 测试解析（应该能解析到宿主机 IP）
ping -c 2 host.docker.internal

# 测试 MySQL 端口（需要安装 nc 或 telnet）
nc -zv host.docker.internal 3306
# 或
telnet host.docker.internal 3306

# 退出容器
exit
```

### 查看应用日志

```bash
# 查看后端日志
docker-compose logs backend | grep -i database

# 应该看到：
# Database connection established successfully
```

---

## 常见问题排查

### 问题 1: 容器无法连接 MySQL

**错误信息：**
```
Error: connect ECONNREFUSED
Error: Unable to connect to database
```

**解决方法：**

```bash
# 1. 检查 MySQL 是否运行
sudo systemctl status mysql

# 2. 检查 MySQL 监听地址
sudo netstat -tlnp | grep 3306

# 3. 检查 MySQL 配置
sudo grep bind-address /etc/mysql/mysql.conf.d/mysqld.cnf

# 4. 测试从宿主机连接
mysql -h 127.0.0.1 -u MyNotes -p MyNotes

# 5. 进入容器测试连接
docker exec -it mynotes-backend sh
ping host.docker.internal
```

### 问题 2: Access denied for user

**错误信息：**
```
Access denied for user 'MyNotes'@'172.x.x.x'
```

**解决方法：**

```sql
-- 检查用户权限
SELECT user, host FROM mysql.user WHERE user = 'MyNotes';

-- 如果 host 不是 '%'，更新它
UPDATE mysql.user SET host = '%' WHERE user = 'MyNotes';
FLUSH PRIVILEGES;

-- 或者重新创建用户
DROP USER IF EXISTS 'MyNotes'@'localhost';
CREATE USER 'MyNotes'@'%' IDENTIFIED BY 'your-password';
GRANT ALL PRIVILEGES ON MyNotes.* TO 'MyNotes'@'%';
FLUSH PRIVILEGES;
```

### 问题 3: host.docker.internal 无法解析

**错误信息：**
```
getaddrinfo ENOTFOUND host.docker.internal
```

**解决方法：**

检查 docker-compose.yml 是否包含 extra_hosts：

```yaml
backend:
  extra_hosts:
    - "host.docker.internal:host-gateway"  # 必需！
```

如果已经配置但还是无法解析，重新构建容器：

```bash
docker-compose down
docker-compose up -d --build
```

### 问题 4: 环境变量未生效

**解决方法：**

```bash
# 检查 .env 文件
cat .env

# 应该包含
DB_PASSWORD=your-password

# 重启容器使环境变量生效
docker-compose down
docker-compose up -d

# 验证容器内的环境变量
docker exec mynotes-backend env | grep DB_
```

---

## 方案对比

### 当前方案：host.docker.internal（推荐）

```yaml
backend:
  extra_hosts:
    - "host.docker.internal:host-gateway"
  environment:
    - DB_HOST=host.docker.internal
```

**优点：**
- ✅ 保持网络隔离和安全性
- ✅ 灵活，易于切换到其他数据库
- ✅ 跨平台兼容

**缺点：**
- ⚠️ 不是真正的 localhost
- ⚠️ 需要记住特殊主机名

### 备选方案：network_mode: host

```yaml
backend:
  network_mode: host
  environment:
    - DB_HOST=127.0.0.1  # 或 localhost
```

**优点：**
- ✅ 真正的 localhost 连接
- ✅ 最简单的配置

**缺点：**
- ❌ 失去网络隔离
- ❌ 容器端口直接暴露到宿主机
- ❌ 无法使用 Docker 网络
- ❌ frontend 无法通过容器名访问 backend

### 备选方案：使用内网 IP (10.0.0.8)

```yaml
backend:
  environment:
    - DB_HOST=10.0.0.8
```

**优点：**
- ✅ 直接明确的 IP 连接

**缺点：**
- ⚠️ IP 改变时需要修改配置
- ⚠️ 需要确保 MySQL 监听该 IP
- ⚠️ 需要配置防火墙规则

---

## 推荐配置总结

### docker-compose.yml（当前配置）

```yaml
services:
  backend:
    build:
      context: ./backend
      dockerfile: Dockerfile
    container_name: mynotes-backend
    restart: unless-stopped
    ports:
      - "3001:3001"
    extra_hosts:
      - "host.docker.internal:host-gateway"
    environment:
      - DB_HOST=host.docker.internal
      - DB_PORT=3306
      - DB_NAME=MyNotes
      - DB_USER=MyNotes
      - DB_PASSWORD=${DB_PASSWORD}
    networks:
      - mynotes-network

  frontend:
    # ... 保持不变
```

### .env 文件

```bash
DB_PASSWORD=your-secure-password
JWT_SECRET=your-jwt-secret-at-least-32-characters-long
COS_SECRET_ID=your-cos-secret-id
COS_SECRET_KEY=your-cos-secret-key
COS_BUCKET=your-bucket
COS_REGION=ap-guangzhou
```

### MySQL 配置 (/etc/mysql/mysql.conf.d/mysqld.cnf)

```ini
[mysqld]
bind-address = 0.0.0.0
port = 3306
character-set-server = utf8mb4
collation-server = utf8mb4_unicode_ci
```

---

## 快速启动检查清单

使用我提供的启动脚本前，确保：

- [ ] MySQL 服务运行中：`sudo systemctl status mysql`
- [ ] MySQL 监听 0.0.0.0：`sudo netstat -tlnp | grep 3306`
- [ ] MySQL 用户已创建：`SELECT user, host FROM mysql.user WHERE user = 'MyNotes';`
- [ ] .env 文件已创建：`cat .env`
- [ ] docker-compose.yml 包含 extra_hosts 配置

然后运行：

```bash
./start.sh
```

或手动启动：

```bash
docker-compose up -d
docker-compose logs -f backend
```

---

## 需要帮助？

如果遇到连接问题，运行诊断脚本：

```bash
./check-services.sh
```

它会自动检查：
- MySQL 服务状态
- MySQL 监听地址
- 容器连接测试
- 环境变量配置
- 数据库权限

并提供具体的错误信息和修复建议。
