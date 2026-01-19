# CORS 问题完整解决方案

## 🔍 问题分析

你遇到的错误信息：
```
已拦截跨源请求：同源策略禁止读取位于 http://localhost:3000/api/notes 的远程资源
```

**根本原因**：前端在生产环境中仍然使用了 `http://localhost:3000/api` 作为 API 地址，而不是使用相对路径 `/api`。

## 🛠️ 解决方案

### 问题 1: 前端构建时环境变量未注入

**原因**：Vite 在构建时需要读取环境变量，但 Dockerfile 没有设置环境变量。

**解决方案**：已修改 `frontend/Dockerfile`，在构建时设置环境变量：

```dockerfile
# Set environment variable for build
ENV VITE_API_BASE_URL=/api

# Build application
RUN npm run build
```

### 问题 2: 需要重新构建前端镜像

**原因**：旧的前端镜像是用错误的配置构建的，需要重新构建。

## 📋 在服务器上执行以下步骤

### 步骤 1: 拉取最新代码

```bash
cd /home/dk/projects/MyNotes/
git pull origin main
```

### 步骤 2: 使用重新部署脚本

```bash
chmod +x redeploy.sh
./redeploy.sh
```

### 或者手动执行：

```bash
# 1. 停止服务
docker compose down

# 2. 删除旧镜像
docker rmi mynotes-frontend mynotes-backend

# 3. 重新构建（不使用缓存）
docker compose build --no-cache

# 4. 启动服务
docker compose up -d

# 5. 查看日志
docker compose logs -f
```

## 🔍 验证修复

### 1. 检查前端构建产物

```bash
# 进入前端容器
docker compose exec frontend sh

# 查看构建的 JavaScript 文件
grep -r "localhost:3000" /usr/share/nginx/html/assets/ || echo "✅ 没有找到 localhost:3000"

# 退出容器
exit
```

如果输出 `✅ 没有找到 localhost:3000`，说明前端已正确构建。

### 2. 检查 API 请求

打开浏览器开发者工具（F12），切换到 Network 标签，刷新页面，检查：

- ✅ API 请求应该是 `/api/notes`（相对路径）
- ❌ 不应该是 `http://localhost:3000/api/notes`（绝对路径）

### 3. 检查后端 CORS 配置

```bash
# 查看后端日志中的 CORS 配置
docker compose logs backend | grep -i "allowed\|cors"

# 应该看到类似这样的输出：
# allowedOrigins: [
#   'http://mynotes.dekun.vip',
#   'https://mynotes.dekun.vip',
#   'http://175.24.163.40',
#   ...
# ]
```

### 4. 测试 API 请求

```bash
# 从服务器测试
curl -v http://localhost:3000/api/health

# 应该返回：
# {"status":"ok","timestamp":"..."}
```

## 🐛 如果问题仍然存在

### 检查清单

1. **确认前端环境变量**
   ```bash
   cat frontend/.env
   # 应该显示：VITE_API_BASE_URL=/api
   ```

2. **确认 Dockerfile 已更新**
   ```bash
   grep "VITE_API_BASE_URL" frontend/Dockerfile
   # 应该显示：ENV VITE_API_BASE_URL=/api
   ```

3. **确认镜像已重新构建**
   ```bash
   docker images | grep mynotes
   # 检查镜像创建时间，应该是最近的时间
   ```

4. **清除浏览器缓存**
   - 按 Ctrl+Shift+Delete
   - 清除缓存和 Cookie
   - 或使用无痕模式访问

5. **检查后端日志**
   ```bash
   docker compose logs backend | tail -100
   ```

6. **检查前端日志**
   ```bash
   docker compose logs frontend | tail -100
   ```

## 📊 完整的请求流程

正确的请求流程应该是：

```
浏览器 (http://175.24.163.40:3000)
  ↓
  请求: /api/notes
  ↓
Nginx (容器内的 80 端口)
  ↓
  匹配 location /api/
  ↓
  proxy_pass http://backend:3001
  ↓
Backend (容器内的 3001 端口)
  ↓
  返回数据 + CORS 头
  ↓
Nginx 转发响应
  ↓
浏览器接收数据
```

## 🔧 调试命令

### 查看前端容器内的文件

```bash
# 查看 Nginx 配置
docker compose exec frontend cat /etc/nginx/conf.d/default.conf

# 查看前端构建产物
docker compose exec frontend ls -la /usr/share/nginx/html/

# 搜索是否有 localhost:3000
docker compose exec frontend grep -r "localhost:3000" /usr/share/nginx/html/assets/ || echo "✅ 没有找到"
```

### 查看后端容器内的配置

```bash
# 查看环境变量
docker compose exec backend env | grep -E "CORS|NODE_ENV|DB_"

# 测试后端健康检查
docker compose exec backend wget -O- http://localhost:3001/api/health
```

### 实时查看日志

```bash
# 同时查看前后端日志
docker compose logs -f backend frontend

# 只看错误日志
docker compose logs backend frontend | grep -i "error\|fail\|cors"
```

## 🎯 预期结果

修复后，你应该看到：

1. ✅ 浏览器控制台没有 CORS 错误
2. ✅ Network 标签显示 API 请求使用相对路径 `/api/notes`
3. ✅ API 请求返回 200 状态码
4. ✅ 页面正常加载数据

## 📞 如果还有问题

请提供以下信息：

1. 浏览器控制台的完整错误信息
2. `docker compose logs backend | tail -100` 的输出
3. `docker compose logs frontend | tail -100` 的输出
4. `docker compose ps` 的输出
5. 浏览器 Network 标签中失败请求的详细信息

---

**最后更新**: 2026-01-19
