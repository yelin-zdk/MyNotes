# 宿主机 MySQL 配置指南

## 当前配置说明

Docker 容器中的 backend 服务连接到宿主机上的 MySQL（10.0.0.8:3306），而不是容器内的 MySQL。这就是为什么 docker compose.yml 中的 mysql 服务被注释掉了。

## 必须完成的配置步骤

### 1. 确保 MySQL 监听正确的地址

编辑 MySQL 配置文件（通常在 `/etc/mysql/mysql.conf.d/mysqld.cnf`）:

```bash
sudo vi /etc/mysql/mysql.conf.d/mysqld.cnf
```

找到 `bind-address` 配置，修改为：

```ini
# 允许所有网络接口访问（包括 Docker 容器）
bind-address = 0.0.0.0

# 或者只允许本机和 Docker 网络
# bind-address = 10.0.0.8
```

重启 MySQL：

```bash
sudo systemctl restart mysql
```

### 2. 创建数据库用户并授权

连接到 MySQL：

```bash
mysql -u root -p
```

执行以下 SQL 命令：

```sql
-- 创建数据库
CREATE DATABASE IF NOT EXISTS MyNotes CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- 创建用户（允许从任何主机连接）
CREATE USER IF NOT EXISTS 'MyNotes'@'%' IDENTIFIED BY 'your-password-here';

-- 授予权限
GRANT ALL PRIVILEGES ON MyNotes.* TO 'MyNotes'@'%';

-- 刷新权限
FLUSH PRIVILEGES;

-- 验证用户
SELECT user, host FROM mysql.user WHERE user = 'MyNotes';
```

### 3. 配置防火墙（重要！）

如果使用 ufw：

```bash
# 允许 Docker 网络访问 MySQL
# Docker 默认网络通常是 172.17.0.0/16 或 172.18.0.0/16
sudo ufw allow from 172.17.0.0/16 to any port 3306
sudo ufw allow from 172.18.0.0/16 to any port 3306

# 查看当前规则
sudo ufw status
```

如果使用 iptables：

```bash
# 允许 Docker 网络访问 MySQL
sudo iptables -A INPUT -s 172.17.0.0/16 -p tcp --dport 3306 -j ACCEPT
sudo iptables -A INPUT -s 172.18.0.0/16 -p tcp --dport 3306 -j ACCEPT
```

### 4. 验证 MySQL 连接

从宿主机测试：

```bash
mysql -h 10.0.0.8 -u MyNotes -p MyNotes
```

从 Docker 容器测试：

```bash
# 启动一个临时容器测试连接
docker run --rm -it --network mynotes_mynotes-network mysql:8.0 \
  mysql -h 10.0.0.8 -u MyNotes -p MyNotes
```

### 5. 检查 Docker 网络

查看 Docker 网络配置：

```bash
# 查看 Docker 网络
docker network ls

# 查看网络详情
docker network inspect mynotes_mynotes-network

# 检查网络 IP 范围
docker network inspect mynotes_mynotes-network | grep Subnet
```

## 常见问题排查

### 问题 1: "Can't connect to MySQL server on '10.0.0.8'"

**原因：** MySQL 未监听 10.0.0.8 或防火墙阻止

**解决：**
```bash
# 检查 MySQL 监听地址
sudo netstat -tlnp | grep 3306

# 应该看到：
# tcp        0      0 0.0.0.0:3306            0.0.0.0:*               LISTEN      xxx/mysqld
# 或
# tcp        0      0 10.0.0.8:3306           0.0.0.0:*               LISTEN      xxx/mysqld
```

### 问题 2: "Access denied for user 'MyNotes'@'172.x.x.x'"

**原因：** 用户未授权从 Docker 容器 IP 访问

**解决：**
```sql
-- 查看用户授权
SELECT user, host FROM mysql.user WHERE user = 'MyNotes';

-- 如果 host 不是 '%'，需要更新：
UPDATE mysql.user SET host = '%' WHERE user = 'MyNotes';
FLUSH PRIVILEGES;
```

### 问题 3: Docker 容器无法解析 10.0.0.8

**原因：** 网络配置问题

**解决：**
```bash
# 进入容器检查
docker exec -it mynotes-backend sh

# 测试网络连通性
ping 10.0.0.8

# 测试 MySQL 端口
nc -zv 10.0.0.8 3306
# 或
telnet 10.0.0.8 3306
```

## 替代方案：使用 host.docker.internal

如果使用 Docker Desktop（Mac/Windows），可以使用特殊域名：

修改 docker compose.yml：

```yaml
environment:
  - DB_HOST=host.docker.internal  # 代替 10.0.0.8
```

但在 Linux 上需要额外配置：

```yaml
backend:
  extra_hosts:
    - "host.docker.internal:host-gateway"
  environment:
    - DB_HOST=host.docker.internal
```

## 推荐的生产环境配置

对于腾讯云生产环境，建议：

1. **使用腾讯云 TencentDB for MySQL（云数据库）**
   - 更高可用性、自动备份、监控
   - 使用私有网络 VPC 内网连接
   - 不需要暴露 3306 端口

2. **如果继续使用宿主机 MySQL：**
   - 定期备份数据库
   - 限制防火墙规则只允许 Docker 网络访问
   - 使用强密码并通过环境变量配置
   - 监控 MySQL 性能和日志

## 安全最佳实践

```bash
# 1. 使用环境变量存储敏感信息
echo "DB_PASSWORD=your-secure-password" >> .env
chmod 600 .env

# 2. 限制 MySQL 用户权限
# 只授予必要的权限，不要使用 ALL PRIVILEGES

# 3. 配置 MySQL SSL
# 在 my.cnf 中启用 SSL 连接

# 4. 定期备份
sudo crontab -e
# 添加：
# 0 2 * * * mysqldump -u MyNotes -p'password' MyNotes > /backup/mynotes_$(date +\%Y\%m\%d).sql
```

## 验证完整流程

```bash
# 1. 检查 MySQL 状态
sudo systemctl status mysql

# 2. 检查 MySQL 监听
sudo netstat -tlnp | grep 3306

# 3. 测试数据库连接
mysql -h 10.0.0.8 -u MyNotes -p MyNotes

# 4. 启动 Docker 服务
cd /path/to/MyNotes
docker compose down
docker compose up -d

# 5. 检查容器日志
docker compose logs backend

# 6. 检查健康状态
docker compose ps

# 应该看到 backend 状态为 healthy
```
