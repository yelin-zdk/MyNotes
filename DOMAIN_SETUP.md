# 域名配置指南

本指南帮助你为 MyNotes 项目配置域名 `mynotes.dekun.vip`。

---

## 📋 配置概览

配置完成后，你的应用可以通过以下方式访问：

| 访问方式 | URL | 说明 |
|---------|-----|------|
| IP + 端口 (HTTP) | http://175.24.163.40:3000 | 直接 IP 访问，推荐用于测试 |
| 域名 + 端口 (HTTP) | http://mynotes.dekun.vip:3000 | 域名访问，需要配置 DNS |
| 域名 (HTTPS) | https://mynotes.dekun.vip | 安全访问，需要配置 SSL 证书 |

---

## 🔧 第一步：DNS 配置

### 1. 添加 DNS 记录

在你的域名注册商(如阿里云、腾讯云、Cloudflare)的 DNS 管理面板中添加以下记录：

#### A 记录配置

| 记录类型 | 主机记录 | 记录值 | TTL |
|---------|---------|--------|-----|
| A | mynotes | 175.24.163.40 | 600 |

**说明:**
- `mynotes` 是子域名前缀，会组成 `mynotes.dekun.vip`
- `175.24.163.40` 是你的服务器 IP
- TTL 600 表示缓存 10 分钟

#### 腾讯云 DNS 配置示例

1. 登录腾讯云控制台
2. 进入 **云解析 DNS** → **域名解析列表**
3. 找到 `dekun.vip`，点击 **解析**
4. 点击 **添加记录**
5. 填写以下信息：
   - 主机记录: `mynotes`
   - 记录类型: `A`
   - 线路类型: `默认`
   - 记录值: `175.24.163.40`
   - TTL: `600`
6. 点击 **保存**

### 2. 验证 DNS 解析

在本地电脑运行以下命令，确认 DNS 已生效：

```bash
# 检查域名解析
nslookup mynotes.dekun.vip

# 应该返回:
# Name:    mynotes.dekun.vip
# Address: 175.24.163.40

# 或使用 ping
ping mynotes.dekun.vip
```

**注意:** DNS 解析通常需要 5-30 分钟生效，部分地区可能需要更长时间。

---

## 🚀 第二步：部署应用

### 1. 推送代码到服务器

在本地执行以下命令：

```bash
# 提交并推送代码
git add .
git commit -m "Configure domain mynotes.dekun.vip"
git push origin main
```

### 2. 在服务器上更新代码

SSH 登录到服务器：

```bash
ssh root@175.24.163.40
```

进入项目目录并拉取最新代码：

```bash
cd /home/dk/projects/MyNotes
git pull origin main
```

### 3. 重启服务

使用自动化脚本重启：

```bash
./deploy-cloud.sh
```

或手动重启：

```bash
# 停止旧容器
docker compose down

# 重新构建并启动
docker compose up -d --build

# 等待服务启动
sleep 15

# 查看状态
docker compose ps
```

---

## ✅ 第三步：验证访问

### 1. 测试 IP 访问

在浏览器中访问：

```
http://175.24.163.40:3000
```

应该能够看到 MyNotes 应用界面。

### 2. 测试域名访问 (HTTP)

在浏览器中访问：

```
http://mynotes.dekun.vip:3000
```

如果 DNS 已生效，应该能够访问应用。

### 3. 测试 API

```bash
# 测试健康检查
curl http://175.24.163.40:3000/api/health
curl http://mynotes.dekun.vip:3000/api/health

# 应该返回: {"status":"ok",...}
```

---

## 🔒 第四步：配置 HTTPS (可选但推荐)

HTTPS 可以保护数据传输安全，强烈建议配置。

### 前置要求

1. ✅ DNS 已配置并生效
2. ✅ 服务器防火墙开放 80 和 443 端口
3. ✅ 应用已正常运行

### 配置步骤

#### 1. 修改 SSL 脚本邮箱

编辑 `setup-ssl.sh`，修改邮箱地址：

```bash
vi setup-ssl.sh

# 找到这一行:
EMAIL="your-email@example.com"

# 修改为你的真实邮箱:
EMAIL="your-email@qq.com"
```

#### 2. 运行 SSL 配置脚本

```bash
# 赋予执行权限
chmod +x setup-ssl.sh

# 运行脚本（需要 root 权限）
sudo ./setup-ssl.sh
```

脚本会自动：
- 安装 certbot
- 获取 Let's Encrypt SSL 证书
- 配置 Nginx 支持 HTTPS
- 设置证书自动续期
- 重启服务

#### 3. 验证 HTTPS

在浏览器中访问：

```
https://mynotes.dekun.vip
```

应该看到：
- ✅ 地址栏显示锁图标
- ✅ 证书有效
- ✅ 应用正常加载
- ✅ HTTP 自动重定向到 HTTPS（域名访问）

---

## 🛠️ 端口说明

| 端口 | 协议 | 映射 | 说明 |
|------|------|------|------|
| 3000 | HTTP | 宿主机 3000 → 容器 80 | HTTP 访问，支持 IP 和域名 |
| 443 | HTTPS | 宿主机 443 → 容器 443 | HTTPS 访问，仅域名 |
| 3001 | HTTP | 宿主机 3001 → 容器 3001 | 后端 API (内部使用) |

**访问建议:**
- **开发/测试**: 使用 `http://175.24.163.40:3000`
- **生产环境**: 使用 `https://mynotes.dekun.vip`

---

## 🔍 故障排查

### 问题 1: 域名无法访问

**症状**: 浏览器显示 "无法访问此网站" 或 "DNS_PROBE_FINISHED_NXDOMAIN"

**原因**:
- DNS 记录未配置或未生效
- DNS 记录配置错误

**解决方法**:

```bash
# 1. 检查 DNS 解析
nslookup mynotes.dekun.vip

# 2. 如果返回 "can't find mynotes.dekun.vip"，说明 DNS 未生效
# 等待更长时间或检查 DNS 配置

# 3. 使用在线工具检查
# https://tool.chinaz.com/dns/
```

### 问题 2: 端口无法访问

**症状**: `http://175.24.163.40:3000` 无法访问

**原因**:
- 服务未启动
- 防火墙未开放端口
- 端口映射错误

**解决方法**:

```bash
# 1. 检查服务状态
docker compose ps

# 2. 检查端口
sudo netstat -tlnp | grep 3000

# 3. 检查防火墙
sudo ufw status
sudo ufw allow 3000

# 4. 查看日志
docker compose logs frontend
```

### 问题 3: HTTPS 无法访问

**症状**: `https://mynotes.dekun.vip` 显示证书错误

**原因**:
- SSL 证书未配置
- 证书路径错误
- 443 端口未开放

**解决方法**:

```bash
# 1. 检查 SSL 证书
ls -la /home/dk/projects/MyNotes/ssl/

# 应该看到:
# fullchain.pem
# privkey.pem

# 2. 如果证书不存在，运行 SSL 脚本
sudo ./setup-ssl.sh

# 3. 检查 443 端口
sudo ufw allow 443

# 4. 重启服务
docker compose restart frontend
```

### 问题 4: API 请求失败

**症状**: 前端加载正常，但 API 请求失败

**原因**:
- CORS 配置问题
- 后端服务未启动

**解决方法**:

```bash
# 1. 检查后端服务
docker compose ps backend

# 2. 测试 API
curl http://175.24.163.40:3000/api/health

# 3. 查看后端日志
docker compose logs backend

# 4. 重启后端
docker compose restart backend
```

---

## 📊 DNS 记录检查清单

配置完成后，使用此清单验证：

- [ ] DNS A 记录已添加：`mynotes.dekun.vip` → `175.24.163.40`
- [ ] DNS 解析已生效：`nslookup mynotes.dekun.vip` 返回正确 IP
- [ ] 服务器端口已开放：80, 443, 3000
- [ ] Docker 容器运行正常：`docker compose ps` 显示 healthy
- [ ] HTTP 访问正常：`http://175.24.163.40:3000` 可访问
- [ ] 域名 HTTP 访问正常：`http://mynotes.dekun.vip:3000` 可访问
- [ ] （可选）HTTPS 访问正常：`https://mynotes.dekun.vip` 可访问

---

## 📞 需要帮助？

如果遇到问题：

1. **查看日志**:
   ```bash
   docker compose logs -f
   ```

2. **运行诊断脚本**:
   ```bash
   ./check-services.sh
   ```

3. **检查服务状态**:
   ```bash
   docker compose ps
   sudo systemctl status docker
   sudo systemctl status mysql
   ```

---

## 📚 相关文档

- [云端部署指南](./CLOUD_DEPLOY_GUIDE.md) - 完整的云端部署步骤
- [SSL 配置详细指南](./SSL_SETUP_DETAIL.md) - HTTPS 配置详细说明
- [服务器重启指南](./SERVER_RESTART_GUIDE.md) - 服务器重启后的恢复步骤

---

**配置完成!** 🎉

现在你可以通过以下地址访问 MyNotes：

- IP 访问: http://175.24.163.40:3000
- 域名访问: http://mynotes.dekun.vip:3000
- HTTPS 访问: https://mynotes.dekun.vip (配置 SSL 后)
