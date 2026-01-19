# MyNotes 快速参考

## 🚀 快速部署

```bash
# 1. 克隆代码
git clone <repo-url> /home/dk/projects/MyNotes/
cd /home/dk/projects/MyNotes/

# 2. 配置环境变量
cp .env.production .env
nano .env  # 修改配置

# 3. 一键部署
./deploy-tencent-cloud.sh
```

## 📋 常用命令

### 服务管理

```bash
# 启动服务
docker compose up -d

# 停止服务
docker compose down

# 重启服务
docker compose restart

# 重启特定服务
docker compose restart backend
docker compose restart frontend

# 查看服务状态
docker compose ps

# 查看资源使用
docker stats
```

### 日志查看

```bash
# 查看所有日志
docker compose logs -f

# 查看后端日志
docker compose logs -f backend

# 查看前端日志
docker compose logs -f frontend

# 查看最近 100 行
docker compose logs --tail=100 backend

# 查看特定时间的日志
docker compose logs --since 30m backend
```

### 更新部署

```bash
# 拉取最新代码
git pull origin main

# 重新构建并启动
docker compose down
docker compose build --no-cache
docker compose up -d

# 查看日志确认
docker compose logs -f
```

### 数据库操作

```bash
# 连接数据库
mysql -u MyNotes -p'Zdk@2026' MyNotes

# 备份数据库
mysqldump -u MyNotes -p'Zdk@2026' MyNotes > backup_$(date +%Y%m%d).sql

# 恢复数据库
mysql -u MyNotes -p'Zdk@2026' MyNotes < backup_20260119.sql

# 查看数据库表
mysql -u MyNotes -p'Zdk@2026' -e "USE MyNotes; SHOW TABLES;"
```

### 故障排查

```bash
# 运行诊断脚本
./diagnose.sh

# 检查容器状态
docker compose ps

# 检查健康状态
curl http://localhost:3001/api/health
curl http://localhost:3000/api/health

# 进入容器调试
docker compose exec backend sh
docker compose exec frontend sh

# 查看容器详细信息
docker inspect mynotes-backend
docker inspect mynotes-frontend
```

## 🔧 配置文件位置

| 文件 | 位置 | 说明 |
|------|------|------|
| 环境变量 | `.env` | 敏感配置信息 |
| Docker 编排 | `docker-compose.yml` | 服务定义 |
| Nginx 配置 | `frontend/nginx.conf` | Web 服务器配置 |
| 后端 Dockerfile | `backend/Dockerfile` | 后端镜像构建 |
| 前端 Dockerfile | `frontend/Dockerfile` | 前端镜像构建 |

## 🌐 访问地址

| 服务 | 地址 | 说明 |
|------|------|------|
| 前端 | http://175.24.163.40:3000 | 主应用 |
| 后端 | http://175.24.163.40:3001 | API 服务 |
| 域名 | http://mynotes.dekun.vip | 需配置 DNS |
| 健康检查 | http://175.24.163.40:3001/api/health | 后端状态 |

## 🐛 常见问题速查

### CORS 错误

```bash
# 检查 CORS 配置
cat .env | grep CORS_ORIGIN

# 重启后端
docker compose restart backend
```

### 数据库连接失败

```bash
# 测试数据库连接
mysql -u MyNotes -p'Zdk@2026' -e "SELECT 1;"

# 检查 MySQL 服务
sudo systemctl status mysql

# 从容器测试连接
docker compose exec backend sh -c "nc -zv host.docker.internal 3306"
```

### 容器无法启动

```bash
# 查看错误日志
docker compose logs backend
docker compose logs frontend

# 检查端口占用
sudo netstat -tlnp | grep -E "3000|3001"

# 重新构建
docker compose down
docker compose build --no-cache
docker compose up -d
```

### 前端页面空白

```bash
# 检查构建产物
docker compose exec frontend ls -la /usr/share/nginx/html/

# 重新构建前端
docker compose build --no-cache frontend
docker compose up -d frontend
```

### 图片上传失败

```bash
# 检查 COS 配置
cat .env | grep COS

# 查看后端日志
docker compose logs backend | grep -i "cos\|upload"
```

## 📊 监控命令

```bash
# 实时资源监控
docker stats

# 磁盘使用
df -h

# 内存使用
free -h

# 网络连接
sudo netstat -tlnp | grep -E "3000|3001|3306"

# 进程监控
top
htop  # 需要安装
```

## 🔐 安全检查

```bash
# 检查防火墙状态
sudo ufw status

# 检查开放端口
sudo netstat -tlnp

# 检查 Docker 安全
docker scan mynotes-backend
docker scan mynotes-frontend

# 更新系统
sudo apt update && sudo apt upgrade -y
```

## 📦 备份与恢复

```bash
# 完整备份
./backup.sh  # 如果有备份脚本

# 手动备份
mysqldump -u MyNotes -p'Zdk@2026' MyNotes > db_backup.sql
tar -czf uploads_backup.tar.gz backend/uploads/

# 恢复
mysql -u MyNotes -p'Zdk@2026' MyNotes < db_backup.sql
tar -xzf uploads_backup.tar.gz
```

## 🔗 相关文档

- [完整部署指南](TENCENT_CLOUD_DEPLOY.md)
- [配置文件说明](CONFIG_GUIDE.md)
- [故障诊断脚本](diagnose.sh)
- [快速部署脚本](deploy-tencent-cloud.sh)

## 📞 紧急联系

如遇紧急问题：

1. 运行诊断脚本: `./diagnose.sh`
2. 查看日志: `docker compose logs -f`
3. 检查文档: `TENCENT_CLOUD_DEPLOY.md`

---

**提示**: 将此文件保存为书签，方便快速查阅！
