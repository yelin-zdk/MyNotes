# 安全清理说明

## 已移除的敏感文件

本次提交从 Git 仓库中移除了以下包含敏感信息的文件:

### 1. 环境配置文件
- `.env.production` - 包含数据库密码、JWT密钥、COS凭证等敏感信息

### 2. 部署脚本
- `deploy-cloud.sh` - 云部署脚本
- `deploy-tencent-cloud.sh` - 腾讯云部署脚本
- `redeploy.sh` - 重新部署脚本
- `start.sh` - 启动脚本
- `check-services.sh` - 服务检查脚本
- `diagnose.sh` - 诊断脚本
- `diagnose-backend.sh` - 后端诊断脚本

### 3. 自动生成的配置文件
- `frontend/guestConfig.ts` - 访客配置(由后端自动生成)
- `frontend/.env` - 前端环境变量

### 4. 其他敏感文件
- `summary.md` - 项目总结文档(可能包含敏感信息)

## 更新的 .gitignore

新增了以下规则以防止未来提交敏感文件:

```gitignore
# 所有 .env 文件(除了 .env.example)
.env
.env.*
!.env.example
*.env
!*.env.example

# 敏感文件
summary.md
*.secret
*.key
*.pem
*.p12
*.pfx

# 自动生成的配置文件
frontend/guestConfig.ts

# 部署脚本
deploy-*.sh
redeploy.sh
check-services.sh
diagnose*.sh
start.sh

# Claude AI 项目文件
.claude/
```

## 重要提醒

⚠️ **这些文件仍然存在于 Git 历史记录中!**

如果需要完全清除 Git 历史中的敏感信息,需要执行以下操作:

### 方法一: 使用 git filter-branch (不推荐,会重写历史)

```bash
# 备份仓库
git clone --mirror <repo-url> backup.git

# 从历史中移除敏感文件
git filter-branch --force --index-filter \
  "git rm --cached --ignore-unmatch .env.production" \
  --prune-empty --tag-name-filter cat -- --all

# 强制推送(危险操作!)
git push origin --force --all
```

### 方法二: 使用 BFG Repo-Cleaner (推荐)

```bash
# 安装 BFG
brew install bfg  # macOS
# 或从 https://rtyley.github.io/bfg-repo-cleaner/ 下载

# 克隆镜像仓库
git clone --mirror <repo-url> repo-mirror.git

# 删除敏感文件
bfg --delete-files .env.production repo-mirror.git

# 清理并推送
cd repo-mirror.git
git reflog expire --expire=now --all
git gc --prune=now --aggressive
git push --force
```

### 方法三: 创建新仓库 (最简单)

如果这是一个新项目且历史记录不重要:

1. 在 GitHub 上删除旧仓库
2. 创建新仓库
3. 推送当前清理后的代码

```bash
git remote remove origin
git remote add origin <new-repo-url>
git push -u origin main
```

## 后续操作建议

1. **立即更改所有暴露的密码和密钥**
   - 数据库密码
   - JWT 密钥
   - 腾讯云 COS 密钥

2. **在服务器上保留这些文件**
   - 这些文件在服务器上仍然需要
   - 确保服务器上的文件权限正确 (600 或 400)

3. **使用环境变量管理工具**
   - 考虑使用 Docker Secrets
   - 或使用密钥管理服务(如 AWS Secrets Manager, HashiCorp Vault)

4. **定期审查 .gitignore**
   - 确保新的敏感文件被正确忽略
   - 使用 `git status` 检查是否有意外的文件被跟踪

## 验证清理结果

```bash
# 检查当前工作区没有敏感文件被跟踪
git status

# 检查 .gitignore 是否生效
git check-ignore -v .env.production

# 列出所有被跟踪的文件
git ls-files | grep -E "\.(env|sh)$"
```

## 联系方式

如果发现任何遗漏的敏感信息,请立即联系项目维护者。
