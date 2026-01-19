# MyNotes Backend API

Node.js + Express + MySQL + Sequelize 后端 API 服务

## 目录

- [技术栈](#技术栈)
- [快速开始](#快速开始)
- [项目结构](#项目结构)
- [数据库设计](#数据库设计)
- [API 文档](#api-文档)
- [认证与授权](#认证与授权)
- [错误处理](#错误处理)
- [部署指南](#部署指南)
- [开发指南](#开发指南)

---

## 技术栈

### 核心框架
- **Node.js** (v16+) - JavaScript 运行时
- **Express** (v4.18+) - Web 框架
- **Sequelize** (v6.35+) - ORM（对象关系映射）
- **MySQL** (v8.0+) - 关系型数据库

### 认证与安全
- **jsonwebtoken** - JWT Token 生成和验证
- **bcryptjs** - 密码加密
- **cors** - 跨域资源共享
- **helmet** - 安全 HTTP 头

### 文件存储
- **multer** - 文件上传处理
- **腾讯云 COS SDK** - 对象存储服务

### 开发工具
- **nodemon** - 开发时自动重启
- **dotenv** - 环境变量管理

---

## 快速开始

### 1. 环境准备

确保已安装：
- Node.js v16 或更高版本
- MySQL 8.0 或更高版本
- npm 或 yarn

### 2. 安装依赖

```bash
cd backend
npm install
```

### 3. 数据库配置

创建 MySQL 数据库：

```sql
CREATE DATABASE mynotes CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

### 4. 环境变量配置

复制配置文件模板：

```bash
cp .env.example .env
```

编辑 `.env` 文件：

```env
# 服务器配置
PORT=3000
NODE_ENV=development

# 数据库配置
DB_HOST=localhost
DB_PORT=3306
DB_NAME=mynotes
DB_USER=root
DB_PASSWORD=your_password

# JWT 配置
JWT_SECRET=your_32_character_random_secret_key
JWT_EXPIRES_IN=7d

# 腾讯云 COS 配置
COS_SECRET_ID=your_secret_id
COS_SECRET_KEY=your_secret_key
COS_BUCKET=your_bucket_name
COS_REGION=ap-guangzhou
COS_BASE_URL=https://your-bucket.cos.ap-guangzhou.myqcloud.com

# CORS 配置
CORS_ORIGIN=http://localhost:5173
```

### 5. 初始化数据库

```bash
npm run init-db
```

这将：
- 创建所有数据表
- 创建默认管理员账号（admin@mynotes.com / admin123）
- 创建默认分类
- 初始化系统配置

### 6. 启动服务

**开发模式**（带热重载）：
```bash
npm run dev
```

**生产模式**：
```bash
npm start
```

服务将在 `http://localhost:3000` 启动

---

## 文件上传配置

### 上传大小限制（2026-01-19 更新）

本项目支持多种类型的文件上传，不同类型有不同的大小限制：

| 上传类型 | 限制大小 | 配置文件位置 | API 端点 |
|---------|---------|-------------|---------|
| 收藏附件 | **1000MB (1GB)** | `controllers/collectionAttachmentController.js:9` | `POST /api/collection-attachments` |
| 笔记附件 | **1000MB (1GB)** | `controllers/attachmentController.js:9` | `POST /api/attachments` |
| 用户头像 | **5MB** | `routes/userRoutes.js:12` | `POST /api/users/avatar` |

### 多层限制配置

文件上传经过以下三层限制检查：

#### 1. Nginx 层（前端反向代理）
```nginx
# frontend/nginx.conf
client_max_body_size 1100M;
```
- 作用：反向代理层的请求体大小限制
- 建议：设置为略大于后端限制（留有余地）

#### 2. Express 应用层
```javascript
// src/app.js:29-30
app.use(express.json({ limit: '1100mb' }));
app.use(express.urlencoded({ extended: true, limit: '1100mb' }));
```
- 作用：Express 解析请求体的最大大小
- 建议：与 Nginx 保持一致或略大

#### 3. Multer 中间件层
```javascript
// 收藏附件和笔记附件
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 1000 * 1024 * 1024 // 1000MB (1GB)
  }
});

// 用户头像
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024 // 5MB
  }
});
```
- 作用：实际控制文件大小的最终限制
- 这是**真正生效**的限制值

### 修改上传限制

如需修改上传大小限制，需要同时修改以下文件：

**1. 修改 Nginx 配置**
```nginx
# frontend/nginx.conf
client_max_body_size <新限制>M;
```

**2. 修改 Express 配置**
```javascript
// backend/src/app.js
app.use(express.json({ limit: '<新限制>mb' }));
app.use(express.urlencoded({ extended: true, limit: '<新限制>mb' }));
```

**3. 修改 Multer 配置**
```javascript
// backend/src/controllers/collectionAttachmentController.js
// backend/src/controllers/attachmentController.js
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: <新限制> * 1024 * 1024 // MB 转 Bytes
  }
});
```

**4. 重新部署**
```bash
# 重新构建并启动服务
docker compose down
docker compose build --no-cache
docker compose up -d
```

### 注意事项

1. **内存使用**
   - 当前使用 `multer.memoryStorage()`，文件会暂存在内存中
   - 上传 1GB 文件时，确保服务器有足够的可用内存
   - 建议：至少预留 2GB 以上的内存空间

2. **上传超时**
   - 大文件上传需要较长时间
   - Nginx 默认超时：60秒
   - 如需上传超大文件，可能需要调整 Nginx 超时设置：
     ```nginx
     proxy_connect_timeout 300s;
     proxy_send_timeout 300s;
     proxy_read_timeout 300s;
     ```

3. **存储空间**
   - 文件最终存储在腾讯云 COS
   - 确保 COS 有足够的存储空间和流量配额

4. **网络带宽**
   - 上传速度取决于网络带宽
   - 1GB 文件在 10Mbps 上传速度下约需 13 分钟

### 常见错误

| 错误代码 | 错误信息 | 原因 | 解决方案 |
|---------|---------|------|---------|
| 413 | Request Entity Too Large | Nginx 限制过小 | 增加 `client_max_body_size` |
| 413 | Payload Too Large | Express 限制过小 | 增加 `express.json` 的 `limit` |
| 400 | File too large | Multer 限制过小 | 增加 `multer` 的 `fileSize` |
| 500 | Out of memory | 服务器内存不足 | 增加服务器内存或减小上传限制 |

---

## 项目结构

```
backend/
├── src/
│   ├── config/              # 配置文件
│   │   ├── database.js      # 数据库连接配置
│   │   └── cos.js           # 腾讯云 COS 配置
│   │
│   ├── models/              # Sequelize 数据模型
│   │   ├── User.js          # 用户模型
│   │   ├── Note.js          # 笔记模型
│   │   ├── Category.js      # 分类模型
│   │   ├── Collection.js    # 收藏夹模型
│   │   ├── CollectionItem.js # 收藏项模型
│   │   ├── Attachment.js    # 附件模型
│   │   ├── Message.js       # 消息模型
│   │   ├── Permission.js    # 权限模型
│   │   ├── UserRole.js      # 用户角色模型
│   │   ├── SiteInfo.js      # 站点信息模型
│   │   ├── SystemConfig.js  # 系统配置模型
│   │   └── index.js         # 模型关联定义
│   │
│   ├── controllers/         # 控制器（业务逻辑）
│   │   ├── authController.js         # 认证控制器
│   │   ├── userController.js         # 用户控制器
│   │   ├── noteController.js         # 笔记控制器
│   │   ├── categoryController.js     # 分类控制器
│   │   ├── collectionController.js   # 收藏夹控制器
│   │   ├── messageController.js      # 消息控制器
│   │   ├── attachmentController.js   # 附件控制器
│   │   ├── siteInfoController.js     # 站点信息控制器
│   │   └── systemConfigController.js # 系统配置控制器
│   │
│   ├── routes/              # 路由定义
│   │   ├── authRoutes.js
│   │   ├── userRoutes.js
│   │   ├── noteRoutes.js
│   │   ├── categoryRoutes.js
│   │   ├── collectionRoutes.js
│   │   ├── messageRoutes.js
│   │   ├── attachmentRoutes.js
│   │   ├── siteInfoRoutes.js
│   │   ├── systemConfigRoutes.js
│   │   └── index.js         # 路由聚合
│   │
│   ├── middleware/          # 中间件
│   │   ├── auth.js          # JWT 认证中间件
│   │   ├── permission.js    # 权限验证中间件
│   │   └── upload.js        # 文件上传中间件
│   │
│   ├── services/            # 服务层（第三方服务集成）
│   │   └── uploadService.js # 文件上传服务
│   │
│   ├── utils/               # 工具函数
│   │   └── helpers.js
│   │
│   └── app.js               # Express 应用入口
│
├── scripts/                 # 脚本
│   └── initDb.js           # 数据库初始化脚本
│
├── .env.example            # 环境变量模板
├── .gitignore
├── package.json
└── README.md
```

---

## 数据库设计

### ER 图概览

```
┌─────────────┐         ┌─────────────┐         ┌─────────────┐
│   Users     │─────────│   Notes     │─────────│ Categories  │
│             │ 1    N  │             │ N    1  │             │
│  - id       │◄────────│  - id       │────────►│  - id       │
│  - username │         │  - title    │         │  - name     │
│  - email    │         │  - content  │         │  - parentId │
│  - role     │         │  - authorId │         │  - level    │
└─────────────┘         └─────────────┘         └─────────────┘
      │                       │                        │
      │                       │                        │
      │ 1                     │ 1                      │ 1
      │                       │                        │
      │ N                     │ N                      │ N
┌─────────────┐         ┌─────────────┐         ┌─────────────┐
│ Collections │         │ Attachments │         │   子分类     │
│             │         │             │         │             │
│  - id       │         │  - id       │         │  (自关联)    │
│  - name     │         │  - filename │         │             │
│  - userId   │         │  - url      │         │             │
└─────────────┘         └─────────────┘         └─────────────┘
      │
      │ 1
      │
      │ N
┌─────────────┐
│CollectionItems│
│             │
│  - collectionId│
│  - noteId   │
└─────────────┘
```

### 数据表详细设计

#### 1. users - 用户表

存储用户基本信息和认证数据。

| 字段名 | 类型 | 长度 | 约束 | 默认值 | 说明 |
|--------|------|------|------|--------|------|
| id | INT | - | PK, AUTO_INCREMENT | - | 用户ID |
| username | VARCHAR | 50 | UNIQUE, NOT NULL | - | 用户名 |
| email | VARCHAR | 100 | UNIQUE, NOT NULL | - | 邮箱（用于登录） |
| password | VARCHAR | 255 | NOT NULL | - | 加密后的密码 |
| role | ENUM | - | NOT NULL | 'User' | 角色：SuperAdmin, Admin, User, Guest |
| avatar | VARCHAR | 500 | NULL | NULL | 头像 URL |
| bio | TEXT | - | NULL | NULL | 个人简介 |
| status | ENUM | - | NOT NULL | 'active' | 状态：active, inactive, banned |
| lastLoginAt | DATETIME | - | NULL | NULL | 最后登录时间 |
| createdAt | DATETIME | - | NOT NULL | CURRENT_TIMESTAMP | 创建时间 |
| updatedAt | DATETIME | - | NOT NULL | CURRENT_TIMESTAMP | 更新时间 |

**索引**：
- PRIMARY KEY (id)
- UNIQUE INDEX (username)
- UNIQUE INDEX (email)
- INDEX (role)
- INDEX (status)

**钩子**：
- `beforeCreate` / `beforeUpdate`: 自动加密密码（bcrypt）

#### 2. notes - 笔记表

存储笔记内容和元数据。

| 字段名 | 类型 | 长度 | 约束 | 默认值 | 说明 |
|--------|------|------|------|--------|------|
| id | INT | - | PK, AUTO_INCREMENT | - | 笔记ID |
| title | VARCHAR | 200 | NOT NULL | - | 标题 |
| content | LONGTEXT | - | NOT NULL | - | 富文本内容 |
| excerpt | VARCHAR | 500 | NULL | NULL | 摘要 |
| categoryId | INT | - | FK, NOT NULL | - | 分类ID |
| authorId | INT | - | FK, NOT NULL | - | 作者ID |
| status | ENUM | - | NOT NULL | 'draft' | 状态：draft, published, archived |
| visibility | ENUM | - | NOT NULL | 'Public' | 可见性：Public, User, Admin, SuperAdmin |
| tags | JSON | - | NULL | NULL | 标签数组 |
| coverImage | MEDIUMTEXT | - | NULL | NULL | 封面图片 |
| viewCount | INT | - | NOT NULL | 0 | 浏览次数 |
| likeCount | INT | - | NOT NULL | 0 | 点赞次数 |
| publishedAt | DATETIME | - | NULL | NULL | 发布时间 |
| createdAt | DATETIME | - | NOT NULL | CURRENT_TIMESTAMP | 创建时间 |
| updatedAt | DATETIME | - | NOT NULL | CURRENT_TIMESTAMP | 更新时间 |

**索引**：
- PRIMARY KEY (id)
- FOREIGN KEY (categoryId) REFERENCES categories(id)
- FOREIGN KEY (authorId) REFERENCES users(id)
- INDEX (status, visibility)
- INDEX (publishedAt)
- FULLTEXT INDEX (title, content) - 全文搜索

**关联**：
- `belongsTo` User (as 'author')
- `belongsTo` Category
- `hasMany` Attachment

#### 3. categories - 分类表

三级分类层次结构。

| 字段名 | 类型 | 长度 | 约束 | 默认值 | 说明 |
|--------|------|------|------|--------|------|
| id | INT | - | PK, AUTO_INCREMENT | - | 分类ID |
| name | VARCHAR | 100 | NOT NULL | - | 分类名称 |
| slug | VARCHAR | 100 | NOT NULL | - | URL 别名 |
| description | TEXT | - | NULL | NULL | 描述 |
| parentId | INT | - | FK, NULL | NULL | 父分类ID（NULL表示一级分类） |
| level | INT | - | NOT NULL | 1 | 层级：1-3 |
| visibility | ENUM | - | NOT NULL | 'Public' | 可见性 |
| sortOrder | INT | - | NOT NULL | 0 | 排序序号 |
| icon | VARCHAR | 100 | NULL | NULL | 图标 |
| color | VARCHAR | 20 | NULL | NULL | 颜色代码 |
| type | ENUM | - | NOT NULL | 'note' | 类型：note, collection |
| createdAt | DATETIME | - | NOT NULL | CURRENT_TIMESTAMP | 创建时间 |
| updatedAt | DATETIME | - | NOT NULL | CURRENT_TIMESTAMP | 更新时间 |

**索引**：
- PRIMARY KEY (id)
- FOREIGN KEY (parentId) REFERENCES categories(id) ON DELETE CASCADE
- INDEX (parentId, level)
- INDEX (visibility)

**约束**：
- level 必须在 1-3 之间
- 如果 level=1，parentId 必须为 NULL
- 如果 level>1，parentId 必须不为 NULL

**关联**：
- `hasMany` Category (as 'children')
- `belongsTo` Category (as 'parent')
- `hasMany` Note

#### 4. collections - 收藏夹表

用户的个人收藏夹。

| 字段名 | 类型 | 长度 | 约束 | 默认值 | 说明 |
|--------|------|------|------|--------|------|
| id | INT | - | PK, AUTO_INCREMENT | - | 收藏夹ID |
| name | VARCHAR | 100 | NOT NULL | - | 名称 |
| description | TEXT | - | NULL | NULL | 描述 |
| userId | INT | - | FK, NOT NULL | - | 所有者ID |
| isPublic | BOOLEAN | - | NOT NULL | false | 是否公开 |
| coverImage | VARCHAR | 500 | NULL | NULL | 封面图片 |
| sortOrder | INT | - | NOT NULL | 0 | 排序 |
| createdAt | DATETIME | - | NOT NULL | CURRENT_TIMESTAMP | 创建时间 |
| updatedAt | DATETIME | - | NOT NULL | CURRENT_TIMESTAMP | 更新时间 |

**索引**：
- PRIMARY KEY (id)
- FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE
- INDEX (userId, isPublic)

**关联**：
- `belongsTo` User
- `belongsToMany` Note (through: CollectionItem)

#### 5. collection_items - 收藏项表

收藏夹与笔记的多对多关联表。

| 字段名 | 类型 | 约束 | 说明 |
|--------|------|------|------|
| id | INT | PK, AUTO_INCREMENT | ID |
| collectionId | INT | FK, NOT NULL | 收藏夹ID |
| noteId | INT | FK, NOT NULL | 笔记ID |
| sortOrder | INT | NOT NULL, DEFAULT 0 | 排序 |
| createdAt | DATETIME | NOT NULL | 添加时间 |
| updatedAt | DATETIME | NOT NULL | 更新时间 |

**索引**：
- PRIMARY KEY (id)
- FOREIGN KEY (collectionId) REFERENCES collections(id) ON DELETE CASCADE
- FOREIGN KEY (noteId) REFERENCES notes(id) ON DELETE CASCADE
- UNIQUE INDEX (collectionId, noteId)

#### 6. attachments - 附件表

存储上传到 COS 的文件信息。

| 字段名 | 类型 | 长度 | 约束 | 说明 |
|--------|------|------|------|------|
| id | INT | - | PK, AUTO_INCREMENT | 附件ID |
| filename | VARCHAR | 255 | NOT NULL | 存储文件名 |
| originalName | VARCHAR | 255 | NOT NULL | 原始文件名 |
| mimeType | VARCHAR | 100 | NOT NULL | MIME 类型 |
| size | INT | - | NOT NULL | 文件大小（字节） |
| url | VARCHAR | 500 | NOT NULL | COS 访问 URL |
| noteId | INT | - | FK, NULL | 关联笔记ID |
| uploaderId | INT | - | FK, NOT NULL | 上传者ID |
| createdAt | DATETIME | - | NOT NULL | 上传时间 |
| updatedAt | DATETIME | - | NOT NULL | 更新时间 |

**索引**：
- PRIMARY KEY (id)
- FOREIGN KEY (noteId) REFERENCES notes(id) ON DELETE SET NULL
- FOREIGN KEY (uploaderId) REFERENCES users(id)
- INDEX (noteId)

#### 7. messages - 消息表

用户间消息。

| 字段名 | 类型 | 约束 | 说明 |
|--------|------|------|------|
| id | INT | PK, AUTO_INCREMENT | 消息ID |
| senderId | INT | FK, NOT NULL | 发送者ID |
| receiverId | INT | FK, NOT NULL | 接收者ID |
| content | TEXT | NOT NULL | 消息内容 |
| isRead | BOOLEAN | NOT NULL, DEFAULT false | 是否已读 |
| readAt | DATETIME | NULL | 阅读时间 |
| createdAt | DATETIME | NOT NULL | 发送时间 |
| updatedAt | DATETIME | NOT NULL | 更新时间 |

**索引**：
- PRIMARY KEY (id)
- FOREIGN KEY (senderId) REFERENCES users(id)
- FOREIGN KEY (receiverId) REFERENCES users(id)
- INDEX (receiverId, isRead)

#### 8. permissions - 权限表

系统权限定义。

| 字段名 | 类型 | 长度 | 约束 | 说明 |
|--------|------|------|------|------|
| id | INT | - | PK, AUTO_INCREMENT | 权限ID |
| name | VARCHAR | 100 | NOT NULL | 权限名称 |
| code | VARCHAR | 100 | UNIQUE, NOT NULL | 权限代码 |
| description | TEXT | - | NULL | 描述 |
| createdAt | DATETIME | - | NOT NULL | 创建时间 |
| updatedAt | DATETIME | - | NOT NULL | 更新时间 |

#### 9. user_roles - 用户角色表

用户与权限的关联。

| 字段名 | 类型 | 约束 | 说明 |
|--------|------|------|------|
| id | INT | PK, AUTO_INCREMENT | ID |
| userId | INT | FK, NOT NULL | 用户ID |
| permissionId | INT | FK, NOT NULL | 权限ID |
| createdAt | DATETIME | NOT NULL | 创建时间 |
| updatedAt | DATETIME | NOT NULL | 更新时间 |

#### 10. site_info - 站点信息表

站点全局配置。

| 字段名 | 类型 | 长度 | 约束 | 说明 |
|--------|------|------|------|------|
| id | INT | - | PK, AUTO_INCREMENT | ID |
| siteName | VARCHAR | 100 | NOT NULL | 站点名称 |
| siteDescription | TEXT | - | NULL | 站点描述 |
| siteKeywords | VARCHAR | 255 | NULL | SEO 关键词 |
| logo | VARCHAR | 500 | NULL | Logo URL |
| footer | TEXT | - | NULL | 页脚信息 |
| createdAt | DATETIME | - | NOT NULL | 创建时间 |
| updatedAt | DATETIME | - | NOT NULL | 更新时间 |

#### 11. system_config - 系统配置表

键值对配置存储。

| 字段名 | 类型 | 长度 | 约束 | 说明 |
|--------|------|------|------|------|
| id | INT | - | PK, AUTO_INCREMENT | ID |
| configKey | VARCHAR | 100 | UNIQUE, NOT NULL | 配置键 |
| configValue | TEXT | - | NULL | 配置值 |
| description | VARCHAR | 255 | NULL | 描述 |
| createdAt | DATETIME | - | NOT NULL | 创建时间 |
| updatedAt | DATETIME | - | NOT NULL | 更新时间 |

### 数据库关系总结

```
Users 1──N Notes
Users 1──N Collections
Users 1──N Attachments
Users 1──N Messages (as sender)
Users 1──N Messages (as receiver)

Categories 1──N Categories (self-reference)
Categories 1──N Notes

Notes 1──N Attachments
Notes N──N Collections (through CollectionItems)

Collections 1──N CollectionItems
Notes 1──N CollectionItems

Users N──N Permissions (through UserRoles)
```

---

## API 文档

### 通用说明

#### 基础 URL
```
开发环境: http://localhost:3000/api
生产环境: https://your-domain.com/api
```

#### 响应格式

所有 API 响应遵循统一格式：

**成功响应**（HTTP 200/201）：
```json
{
  "success": true,
  "data": { /* 响应数据 */ },
  "message": "操作成功"
}
```

**错误响应**（HTTP 4xx/5xx）：
```json
{
  "success": false,
  "error": "错误描述信息",
  "code": "ERROR_CODE"
}
```

#### 认证

需要认证的接口在 Header 中添加：
```
Authorization: Bearer <JWT_TOKEN>
```

#### 分页

支持分页的接口接受以下查询参数：
- `page` - 页码（从 1 开始）
- `limit` - 每页数量（默认 20，最大 100）

分页响应格式：
```json
{
  "success": true,
  "data": {
    "rows": [ /* 数据列表 */ ],
    "count": 总数,
    "page": 当前页,
    "totalPages": 总页数
  }
}
```

---

### 认证 API (Authentication)

#### POST /api/auth/register
注册新用户

**请求体**：
```json
{
  "username": "johndoe",
  "email": "john@example.com",
  "password": "password123"
}
```

**字段验证**：
- `username`: 3-50 字符，字母数字下划线
- `email`: 有效的邮箱格式
- `password`: 最少 6 个字符

**成功响应**（201）：
```json
{
  "success": true,
  "data": {
    "user": {
      "id": 1,
      "username": "johndoe",
      "email": "john@example.com",
      "role": "User",
      "createdAt": "2026-01-16T10:00:00.000Z"
    },
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  },
  "message": "注册成功"
}
```

**错误响应**（400）：
```json
{
  "success": false,
  "error": "邮箱已被注册",
  "code": "EMAIL_EXISTS"
}
```

---

#### POST /api/auth/login
用户登录

**请求体**：
```json
{
  "email": "john@example.com",
  "password": "password123"
}
```

**成功响应**（200）：
```json
{
  "success": true,
  "data": {
    "user": {
      "id": 1,
      "username": "johndoe",
      "email": "john@example.com",
      "role": "User",
      "avatar": null
    },
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  },
  "message": "登录成功"
}
```

**错误响应**（401）：
```json
{
  "success": false,
  "error": "邮箱或密码错误",
  "code": "INVALID_CREDENTIALS"
}
```

---

#### GET /api/auth/me
获取当前登录用户信息

**需要认证**: ✅

**成功响应**（200）：
```json
{
  "success": true,
  "data": {
    "id": 1,
    "username": "johndoe",
    "email": "john@example.com",
    "role": "User",
    "avatar": "https://...",
    "bio": "软件工程师",
    "createdAt": "2026-01-01T00:00:00.000Z"
  }
}
```

---

#### POST /api/auth/logout
用户登出

**需要认证**: ✅

**成功响应**（200）：
```json
{
  "success": true,
  "message": "登出成功"
}
```

---

### 用户 API (Users)

#### GET /api/users/profile/:id?
获取用户资料

**需要认证**: ✅

**URL 参数**：
- `id` (可选) - 用户ID，不传则返回当前用户

**成功响应**（200）：
```json
{
  "success": true,
  "data": {
    "id": 1,
    "username": "johndoe",
    "email": "john@example.com",
    "role": "User",
    "avatar": "https://...",
    "bio": "个人简介",
    "createdAt": "2026-01-01T00:00:00.000Z",
    "stats": {
      "notesCount": 25,
      "collectionsCount": 3
    }
  }
}
```

---

#### PUT /api/users/profile
更新个人资料

**需要认证**: ✅

**请求体**：
```json
{
  "username": "newusername",
  "avatar": "https://...",
  "bio": "新的个人简介"
}
```

**成功响应**（200）：
```json
{
  "success": true,
  "data": {
    "id": 1,
    "username": "newusername",
    "avatar": "https://...",
    "bio": "新的个人简介"
  },
  "message": "资料更新成功"
}
```

---

#### PUT /api/users/password
修改密码

**需要认证**: ✅

**请求体**：
```json
{
  "currentPassword": "oldpassword",
  "newPassword": "newpassword123"
}
```

**成功响应**（200）：
```json
{
  "success": true,
  "message": "密码修改成功"
}
```

**错误响应**（400）：
```json
{
  "success": false,
  "error": "当前密码错误",
  "code": "INVALID_PASSWORD"
}
```

---

#### GET /api/users
获取所有用户列表（管理员）

**需要认证**: ✅ (Admin+)

**查询参数**：
- `page` - 页码
- `limit` - 每页数量
- `role` - 筛选角色
- `status` - 筛选状态

**成功响应**（200）：
```json
{
  "success": true,
  "data": {
    "rows": [
      {
        "id": 1,
        "username": "user1",
        "email": "user1@example.com",
        "role": "User",
        "status": "active",
        "createdAt": "2026-01-01T00:00:00.000Z"
      }
    ],
    "count": 100,
    "page": 1,
    "totalPages": 5
  }
}
```

---

#### PUT /api/users/:id/role
更新用户角色（管理员）

**需要认证**: ✅ (Admin+)

**URL 参数**：
- `id` - 用户ID

**请求体**：
```json
{
  "role": "Admin"
}
```

**可选值**：SuperAdmin, Admin, User, Guest

**成功响应**（200）：
```json
{
  "success": true,
  "data": {
    "id": 2,
    "role": "Admin"
  },
  "message": "角色更新成功"
}
```

---

#### DELETE /api/users/:id
删除用户（管理员）

**需要认证**: ✅ (Admin+)

**URL 参数**：
- `id` - 用户ID

**成功响应**（200）：
```json
{
  "success": true,
  "message": "用户删除成功"
}
```

---

### 笔记 API (Notes)

#### GET /api/notes
获取笔记列表

**需要认证**: ❌（但认证后可看到更多内容）

**查询参数**：
- `page` - 页码（默认 1）
- `limit` - 每页数量（默认 20）
- `categoryId` - 分类ID筛选
- `status` - 状态筛选（draft, published, archived）
- `authorId` - 作者ID筛选
- `search` - 搜索关键词（标题和内容）
- `tags` - 标签筛选（逗号分隔）

**示例请求**：
```
GET /api/notes?page=1&limit=10&categoryId=2&status=published
```

**成功响应**（200）：
```json
{
  "success": true,
  "data": {
    "rows": [
      {
        "id": 1,
        "title": "我的第一篇笔记",
        "excerpt": "这是摘要...",
        "coverImage": "https://...",
        "status": "published",
        "visibility": "Public",
        "viewCount": 100,
        "likeCount": 15,
        "publishedAt": "2026-01-15T10:00:00.000Z",
        "author": {
          "id": 1,
          "username": "johndoe",
          "avatar": "https://..."
        },
        "category": {
          "id": 2,
          "name": "技术"
        },
        "tags": ["JavaScript", "Node.js"],
        "createdAt": "2026-01-15T09:00:00.000Z"
      }
    ],
    "count": 50,
    "page": 1,
    "totalPages": 5
  }
}
```

---

#### GET /api/notes/:id
获取笔记详情

**需要认证**: ❌（根据可见性）

**URL 参数**：
- `id` - 笔记ID

**成功响应**（200）：
```json
{
  "success": true,
  "data": {
    "id": 1,
    "title": "我的第一篇笔记",
    "content": "<p>完整的富文本内容...</p>",
    "excerpt": "摘要",
    "coverImage": "https://...",
    "categoryId": 2,
    "authorId": 1,
    "status": "published",
    "visibility": "Public",
    "tags": ["JavaScript", "Node.js"],
    "viewCount": 101,
    "likeCount": 15,
    "publishedAt": "2026-01-15T10:00:00.000Z",
    "author": {
      "id": 1,
      "username": "johndoe",
      "avatar": "https://...",
      "bio": "软件工程师"
    },
    "category": {
      "id": 2,
      "name": "技术",
      "slug": "tech"
    },
    "attachments": [
      {
        "id": 1,
        "filename": "image.jpg",
        "url": "https://...",
        "size": 102400
      }
    ],
    "createdAt": "2026-01-15T09:00:00.000Z",
    "updatedAt": "2026-01-15T10:00:00.000Z"
  }
}
```

**错误响应**（404）：
```json
{
  "success": false,
  "error": "笔记不存在",
  "code": "NOTE_NOT_FOUND"
}
```

**错误响应**（403）：
```json
{
  "success": false,
  "error": "没有权限查看此笔记",
  "code": "PERMISSION_DENIED"
}
```

---

#### POST /api/notes
创建笔记

**需要认证**: ✅ (User+)

**请求体**：
```json
{
  "title": "新笔记标题",
  "content": "<p>富文本内容...</p>",
  "excerpt": "摘要（可选）",
  "categoryId": 2,
  "status": "draft",
  "visibility": "Public",
  "tags": ["JavaScript", "Tutorial"],
  "coverImage": "https://..."
}
```

**字段说明**：
- `title` *（必需）：标题，最多 200 字符
- `content` *（必需）：富文本内容
- `excerpt`：摘要，最多 500 字符
- `categoryId` *（必需）：分类ID
- `status`：draft（草稿）, published（已发布）, archived（已归档）
- `visibility`：Public, User, Admin, SuperAdmin
- `tags`：标签数组
- `coverImage`：封面图片 URL

**成功响应**（201）：
```json
{
  "success": true,
  "data": {
    "id": 5,
    "title": "新笔记标题",
    "content": "<p>富文本内容...</p>",
    "categoryId": 2,
    "authorId": 1,
    "status": "draft",
    "visibility": "Public",
    "createdAt": "2026-01-16T10:00:00.000Z"
  },
  "message": "笔记创建成功"
}
```

---

#### PUT /api/notes/:id
更新笔记

**需要认证**: ✅ (作者或 Admin+)

**URL 参数**：
- `id` - 笔记ID

**请求体**：
```json
{
  "title": "更新后的标题",
  "content": "<p>更新后的内容...</p>",
  "status": "published",
  "publishedAt": "2026-01-16T10:00:00.000Z"
}
```

**成功响应**（200）：
```json
{
  "success": true,
  "data": {
    "id": 5,
    "title": "更新后的标题",
    "updatedAt": "2026-01-16T11:00:00.000Z"
  },
  "message": "笔记更新成功"
}
```

---

#### DELETE /api/notes/:id
删除笔记

**需要认证**: ✅ (作者或 Admin+)

**URL 参数**：
- `id` - 笔记ID

**成功响应**（200）：
```json
{
  "success": true,
  "message": "笔记删除成功"
}
```

---

#### POST /api/notes/:id/like
点赞笔记

**需要认证**: ✅

**URL 参数**：
- `id` - 笔记ID

**成功响应**（200）：
```json
{
  "success": true,
  "data": {
    "likeCount": 16
  },
  "message": "点赞成功"
}
```

---

### 分类 API (Categories)

#### GET /api/categories
获取分类树

**需要认证**: ❌

**查询参数**：
- `type` - 类型筛选（note, collection）

**成功响应**（200）：
```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "name": "技术",
      "slug": "tech",
      "level": 1,
      "icon": "💻",
      "color": "#3B82F6",
      "visibility": "Public",
      "children": [
        {
          "id": 2,
          "name": "前端开发",
          "slug": "frontend",
          "level": 2,
          "parentId": 1,
          "children": [
            {
              "id": 3,
              "name": "React",
              "slug": "react",
              "level": 3,
              "parentId": 2,
              "children": []
            }
          ]
        }
      ]
    }
  ]
}
```

---

#### GET /api/categories/:id
获取分类详情

**需要认证**: ❌

**URL 参数**：
- `id` - 分类ID

**成功响应**（200）：
```json
{
  "success": true,
  "data": {
    "id": 2,
    "name": "前端开发",
    "slug": "frontend",
    "description": "前端开发相关技术",
    "parentId": 1,
    "level": 2,
    "visibility": "Public",
    "icon": "⚛️",
    "color": "#61DAFB",
    "parent": {
      "id": 1,
      "name": "技术"
    },
    "notesCount": 15
  }
}
```

---

#### POST /api/categories
创建分类（管理员）

**需要认证**: ✅ (Admin+)

**请求体**：
```json
{
  "name": "Vue.js",
  "slug": "vuejs",
  "description": "Vue.js 相关内容",
  "parentId": 2,
  "level": 3,
  "visibility": "Public",
  "icon": "🟢",
  "color": "#42B883",
  "type": "note"
}
```

**字段验证**：
- `level` 必须在 1-3 之间
- level=1 时，parentId 必须为 null
- level>1 时，parentId 必须存在且父分类的 level = 当前 level - 1

**成功响应**（201）：
```json
{
  "success": true,
  "data": {
    "id": 10,
    "name": "Vue.js",
    "slug": "vuejs",
    "level": 3,
    "parentId": 2
  },
  "message": "分类创建成功"
}
```

---

#### PUT /api/categories/:id
更新分类（管理员）

**需要认证**: ✅ (Admin+)

**URL 参数**：
- `id` - 分类ID

**请求体**：
```json
{
  "name": "Vue.js 3.x",
  "description": "Vue 3 相关内容",
  "icon": "🟩"
}
```

**成功响应**（200）：
```json
{
  "success": true,
  "data": {
    "id": 10,
    "name": "Vue.js 3.x"
  },
  "message": "分类更新成功"
}
```

---

#### DELETE /api/categories/:id
删除分类（管理员）

**需要认证**: ✅ (Admin+)

**URL 参数**：
- `id` - 分类ID

**注意事项**：
- 删除分类会级联删除所有子分类
- 该分类下的笔记需要重新分配分类

**成功响应**（200）：
```json
{
  "success": true,
  "message": "分类删除成功"
}
```

**错误响应**（400）：
```json
{
  "success": false,
  "error": "该分类下还有笔记，无法删除",
  "code": "CATEGORY_HAS_NOTES"
}
```

---

### 收藏夹 API (Collections)

#### GET /api/collections
获取收藏夹列表

**需要认证**: ✅

**查询参数**：
- `userId` - 用户ID（默认当前用户）
- `isPublic` - 是否公开

**成功响应**（200）：
```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "name": "我的收藏",
      "description": "收藏的文章",
      "isPublic": true,
      "coverImage": "https://...",
      "userId": 1,
      "notesCount": 12,
      "createdAt": "2026-01-01T00:00:00.000Z"
    }
  ]
}
```

---

#### GET /api/collections/:id
获取收藏夹详情

**需要认证**: ✅

**URL 参数**：
- `id` - 收藏夹ID

**成功响应**（200）：
```json
{
  "success": true,
  "data": {
    "id": 1,
    "name": "我的收藏",
    "description": "收藏的文章",
    "isPublic": true,
    "user": {
      "id": 1,
      "username": "johndoe"
    },
    "notes": [
      {
        "id": 5,
        "title": "笔记标题",
        "excerpt": "摘要",
        "addedAt": "2026-01-10T00:00:00.000Z"
      }
    ]
  }
}
```

---

#### POST /api/collections
创建收藏夹

**需要认证**: ✅

**请求体**：
```json
{
  "name": "前端学习",
  "description": "前端开发相关文章",
  "isPublic": false,
  "coverImage": "https://..."
}
```

**成功响应**（201）：
```json
{
  "success": true,
  "data": {
    "id": 5,
    "name": "前端学习",
    "userId": 1
  },
  "message": "收藏夹创建成功"
}
```

---

#### PUT /api/collections/:id
更新收藏夹

**需要认证**: ✅ (作者)

**URL 参数**：
- `id` - 收藏夹ID

**请求体**：
```json
{
  "name": "前端进阶",
  "isPublic": true
}
```

**成功响应**（200）：
```json
{
  "success": true,
  "data": {
    "id": 5,
    "name": "前端进阶"
  },
  "message": "收藏夹更新成功"
}
```

---

#### DELETE /api/collections/:id
删除收藏夹

**需要认证**: ✅ (作者)

**URL 参数**：
- `id` - 收藏夹ID

**成功响应**（200）：
```json
{
  "success": true,
  "message": "收藏夹删除成功"
}
```

---

#### POST /api/collections/:id/notes
添加笔记到收藏夹

**需要认证**: ✅ (作者)

**URL 参数**：
- `id` - 收藏夹ID

**请求体**：
```json
{
  "noteId": 10
}
```

**成功响应**（200）：
```json
{
  "success": true,
  "message": "笔记已添加到收藏夹"
}
```

**错误响应**（400）：
```json
{
  "success": false,
  "error": "笔记已在收藏夹中",
  "code": "NOTE_ALREADY_IN_COLLECTION"
}
```

---

#### DELETE /api/collections/:id/notes/:noteId
从收藏夹移除笔记

**需要认证**: ✅ (作者)

**URL 参数**：
- `id` - 收藏夹ID
- `noteId` - 笔记ID

**成功响应**（200）：
```json
{
  "success": true,
  "message": "笔记已从收藏夹移除"
}
```

---

### 消息 API (Messages)

#### GET /api/messages
获取消息列表

**需要认证**: ✅

**查询参数**：
- `type` - 类型（sent, received）
- `isRead` - 是否已读
- `page`, `limit` - 分页

**成功响应**（200）：
```json
{
  "success": true,
  "data": {
    "rows": [
      {
        "id": 1,
        "content": "消息内容",
        "isRead": false,
        "sender": {
          "id": 2,
          "username": "sender"
        },
        "receiver": {
          "id": 1,
          "username": "me"
        },
        "createdAt": "2026-01-16T10:00:00.000Z"
      }
    ],
    "count": 10
  }
}
```

---

#### GET /api/messages/unread-count
获取未读消息数

**需要认证**: ✅

**成功响应**（200）：
```json
{
  "success": true,
  "data": {
    "unreadCount": 5
  }
}
```

---

#### POST /api/messages
发送消息

**需要认证**: ✅

**请求体**：
```json
{
  "receiverId": 2,
  "content": "Hello!"
}
```

**成功响应**（201）：
```json
{
  "success": true,
  "data": {
    "id": 10,
    "content": "Hello!",
    "senderId": 1,
    "receiverId": 2
  },
  "message": "消息发送成功"
}
```

---

#### PUT /api/messages/:id/read
标记消息为已读

**需要认证**: ✅ (接收者)

**URL 参数**：
- `id` - 消息ID

**成功响应**（200）：
```json
{
  "success": true,
  "message": "消息已标记为已读"
}
```

---

#### DELETE /api/messages/:id
删除消息

**需要认证**: ✅ (发送者或接收者)

**URL 参数**：
- `id` - 消息ID

**成功响应**（200）：
```json
{
  "success": true,
  "message": "消息删除成功"
}
```

---

### 附件 API (Attachments)

#### POST /api/attachments
上传附件

**需要认证**: ✅

**请求类型**: `multipart/form-data`

**表单字段**：
- `file` *（必需）：文件对象
- `noteId`（可选）：关联笔记ID

**文件限制**：
- 最大大小：10MB
- 支持类型：图片（jpg, png, gif, webp）、文档（pdf, doc, docx）、压缩包（zip）

**成功响应**（201）：
```json
{
  "success": true,
  "data": {
    "id": 1,
    "filename": "abc123.jpg",
    "originalName": "photo.jpg",
    "mimeType": "image/jpeg",
    "size": 102400,
    "url": "https://your-bucket.cos.ap-guangzhou.myqcloud.com/uploads/abc123.jpg",
    "noteId": null,
    "uploaderId": 1,
    "createdAt": "2026-01-16T10:00:00.000Z"
  },
  "message": "文件上传成功"
}
```

**错误响应**（400）：
```json
{
  "success": false,
  "error": "文件大小超过限制",
  "code": "FILE_TOO_LARGE"
}
```

---

#### GET /api/attachments/note/:noteId
获取笔记的所有附件

**需要认证**: ❌（根据笔记可见性）

**URL 参数**：
- `noteId` - 笔记ID

**成功响应**（200）：
```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "filename": "abc123.jpg",
      "originalName": "photo.jpg",
      "mimeType": "image/jpeg",
      "size": 102400,
      "url": "https://...",
      "createdAt": "2026-01-16T10:00:00.000Z"
    }
  ]
}
```

---

#### DELETE /api/attachments/:id
删除附件

**需要认证**: ✅ (上传者或 Admin+)

**URL 参数**：
- `id` - 附件ID

**成功响应**（200）：
```json
{
  "success": true,
  "message": "附件删除成功"
}
```

---

### 站点信息 API (Site Info)

#### GET /api/site-info
获取站点信息

**需要认证**: ❌

**成功响应**（200）：
```json
{
  "success": true,
  "data": {
    "id": 1,
    "siteName": "MyNotes",
    "siteDescription": "知识管理平台",
    "siteKeywords": "笔记,知识管理",
    "logo": "https://...",
    "footer": "© 2026 MyNotes"
  }
}
```

---

#### PUT /api/site-info
更新站点信息（管理员）

**需要认证**: ✅ (Admin+)

**请求体**：
```json
{
  "siteName": "MyNotes Pro",
  "siteDescription": "专业的知识管理平台",
  "logo": "https://..."
}
```

**成功响应**（200）：
```json
{
  "success": true,
  "data": {
    "siteName": "MyNotes Pro"
  },
  "message": "站点信息更新成功"
}
```

---

### 系统配置 API (System Config)

#### GET /api/system-config
获取所有配置（管理员）

**需要认证**: ✅ (Admin+)

**成功响应**（200）：
```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "configKey": "max_upload_size",
      "configValue": "10485760",
      "description": "最大上传文件大小（字节）"
    }
  ]
}
```

---

#### GET /api/system-config/:key
获取指定配置（管理员）

**需要认证**: ✅ (Admin+)

**URL 参数**：
- `key` - 配置键

**成功响应**（200）：
```json
{
  "success": true,
  "data": {
    "configKey": "max_upload_size",
    "configValue": "10485760"
  }
}
```

---

#### POST /api/system-config
设置配置（管理员）

**需要认证**: ✅ (Admin+)

**请求体**：
```json
{
  "configKey": "enable_registration",
  "configValue": "true",
  "description": "是否开放注册"
}
```

**成功响应**（201）：
```json
{
  "success": true,
  "data": {
    "configKey": "enable_registration",
    "configValue": "true"
  },
  "message": "配置设置成功"
}
```

---

#### DELETE /api/system-config/:key
删除配置（管理员）

**需要认证**: ✅ (Admin+)

**URL 参数**：
- `key` - 配置键

**成功响应**（200）：
```json
{
  "success": true,
  "message": "配置删除成功"
}
```

---

## 认证与授权

### JWT Token 机制

#### Token 生成

用户登录或注册成功后，服务器生成 JWT Token：

```javascript
const jwt = require('jsonwebtoken');

const token = jwt.sign(
  {
    id: user.id,
    email: user.email,
    role: user.role
  },
  process.env.JWT_SECRET,
  {
    expiresIn: process.env.JWT_EXPIRES_IN // 默认 7d
  }
);
```

#### Token 验证

受保护的路由通过 `auth` 中间件验证 Token：

```javascript
// middleware/auth.js
const jwt = require('jsonwebtoken');

exports.auth = async (req, res, next) => {
  try {
    // 从 Header 获取 Token
    const token = req.headers.authorization?.replace('Bearer ', '');

    if (!token) {
      return res.status(401).json({
        success: false,
        error: '未提供认证令牌',
        code: 'NO_TOKEN'
      });
    }

    // 验证 Token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // 查询用户
    const user = await User.findByPk(decoded.id);

    if (!user || user.status !== 'active') {
      return res.status(401).json({
        success: false,
        error: '认证失败',
        code: 'AUTH_FAILED'
      });
    }

    // 将用户信息附加到请求对象
    req.user = user;
    next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      error: '令牌无效或已过期',
      code: 'INVALID_TOKEN'
    });
  }
};
```

### 角色与权限

#### 角色层级

系统采用基于角色的访问控制（RBAC）：

| 角色 | 级别 | 权限 |
|------|------|------|
| **SuperAdmin** | 4 | 所有权限 + 系统管理 |
| **Admin** | 3 | 用户管理、分类管理、内容审核 |
| **User** | 2 | 创建和管理自己的内容 |
| **Guest** | 1 | 仅查看公开内容 |

#### 权限检查中间件

```javascript
// middleware/permission.js

// 检查最小角色要求
exports.requireRole = (minRole) => {
  const roleLevel = {
    'Guest': 1,
    'User': 2,
    'Admin': 3,
    'SuperAdmin': 4
  };

  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        error: '需要登录',
        code: 'AUTH_REQUIRED'
      });
    }

    if (roleLevel[req.user.role] < roleLevel[minRole]) {
      return res.status(403).json({
        success: false,
        error: '权限不足',
        code: 'PERMISSION_DENIED'
      });
    }

    next();
  };
};

// 检查资源所有权
exports.checkOwnership = (modelName, idParam = 'id') => {
  return async (req, res, next) => {
    try {
      const Model = require(`../models/${modelName}`);
      const resource = await Model.findByPk(req.params[idParam]);

      if (!resource) {
        return res.status(404).json({
          success: false,
          error: '资源不存在',
          code: 'NOT_FOUND'
        });
      }

      // SuperAdmin 和 Admin 可以访问任何资源
      if (['SuperAdmin', 'Admin'].includes(req.user.role)) {
        req.resource = resource;
        return next();
      }

      // 检查是否为资源所有者
      const ownerField = modelName === 'Note' ? 'authorId' : 'userId';
      if (resource[ownerField] !== req.user.id) {
        return res.status(403).json({
          success: false,
          error: '无权访问此资源',
          code: 'PERMISSION_DENIED'
        });
      }

      req.resource = resource;
      next();
    } catch (error) {
      next(error);
    }
  };
};
```

#### 使用示例

```javascript
// routes/noteRoutes.js
const { auth } = require('../middleware/auth');
const { requireRole, checkOwnership } = require('../middleware/permission');

// 创建笔记 - 需要 User 及以上角色
router.post('/', auth, requireRole('User'), noteController.create);

// 更新笔记 - 需要是作者或 Admin
router.put('/:id', auth, checkOwnership('Note'), noteController.update);

// 删除笔记 - 需要 Admin 角色
router.delete('/:id', auth, requireRole('Admin'), noteController.delete);
```

### 可见性控制

笔记和分类支持四级可见性：

```javascript
// 可见性检查函数
const canAccess = (visibility, userRole) => {
  const visibilityLevel = {
    'Public': 0,        // 所有人
    'User': 1,          // 登录用户
    'Admin': 2,         // 管理员
    'SuperAdmin': 3     // 超级管理员
  };

  const roleLevel = {
    'Guest': 0,
    'User': 1,
    'Admin': 2,
    'SuperAdmin': 3
  };

  return roleLevel[userRole || 'Guest'] >= visibilityLevel[visibility];
};
```

---

## 错误处理

### 错误码规范

所有错误响应包含标准错误码：

| 错误码 | HTTP 状态 | 说明 |
|--------|-----------|------|
| `VALIDATION_ERROR` | 400 | 请求参数验证失败 |
| `AUTH_REQUIRED` | 401 | 需要认证 |
| `INVALID_CREDENTIALS` | 401 | 邮箱或密码错误 |
| `INVALID_TOKEN` | 401 | Token 无效或过期 |
| `PERMISSION_DENIED` | 403 | 权限不足 |
| `NOT_FOUND` | 404 | 资源不存在 |
| `EMAIL_EXISTS` | 400 | 邮箱已注册 |
| `USERNAME_EXISTS` | 400 | 用户名已存在 |
| `INVALID_PASSWORD` | 400 | 当前密码错误 |
| `FILE_TOO_LARGE` | 400 | 文件超过大小限制 |
| `UNSUPPORTED_FILE_TYPE` | 400 | 不支持的文件类型 |
| `CATEGORY_HAS_NOTES` | 400 | 分类下有笔记无法删除 |
| `NOTE_ALREADY_IN_COLLECTION` | 400 | 笔记已在收藏夹中 |
| `SERVER_ERROR` | 500 | 服务器内部错误 |
| `DATABASE_ERROR` | 500 | 数据库错误 |

### 全局错误处理中间件

```javascript
// app.js
app.use((err, req, res, next) => {
  console.error(err.stack);

  // Sequelize 验证错误
  if (err.name === 'SequelizeValidationError') {
    return res.status(400).json({
      success: false,
      error: err.errors.map(e => e.message).join(', '),
      code: 'VALIDATION_ERROR'
    });
  }

  // JWT 错误
  if (err.name === 'JsonWebTokenError') {
    return res.status(401).json({
      success: false,
      error: '认证令牌无效',
      code: 'INVALID_TOKEN'
    });
  }

  // 默认服务器错误
  res.status(500).json({
    success: false,
    error: process.env.NODE_ENV === 'production'
      ? '服务器内部错误'
      : err.message,
    code: 'SERVER_ERROR'
  });
});
```

---

## 部署指南

### 生产环境配置

#### 1. 环境变量

创建生产环境配置 `.env.production`：

```env
NODE_ENV=production
PORT=3000

# 数据库（使用生产数据库）
DB_HOST=your-production-db-host
DB_PORT=3306
DB_NAME=mynotes_prod
DB_USER=prod_user
DB_PASSWORD=strong_production_password

# JWT（使用强随机密钥）
JWT_SECRET=your_64_character_random_secret_key_here
JWT_EXPIRES_IN=7d

# COS（生产环境配置）
COS_SECRET_ID=production_secret_id
COS_SECRET_KEY=production_secret_key
COS_BUCKET=prod-bucket-name
COS_REGION=ap-guangzhou
COS_BASE_URL=https://prod-bucket.cos.ap-guangzhou.myqcloud.com

# CORS（生产域名）
CORS_ORIGIN=https://your-domain.com
```

#### 2. 使用 PM2 管理进程

安装 PM2：
```bash
npm install -g pm2
```

创建 `ecosystem.config.js`：
```javascript
module.exports = {
  apps: [{
    name: 'mynotes-api',
    script: './src/app.js',
    instances: 2,              // 启动 2 个实例
    exec_mode: 'cluster',      // 集群模式
    env_production: {
      NODE_ENV: 'production',
      PORT: 3000
    },
    error_file: './logs/err.log',
    out_file: './logs/out.log',
    log_date_format: 'YYYY-MM-DD HH:mm:ss',
    max_memory_restart: '500M'
  }]
};
```

启动服务：
```bash
pm2 start ecosystem.config.js --env production
pm2 save                    # 保存进程列表
pm2 startup                 # 开机自启动
```

PM2 常用命令：
```bash
pm2 list                    # 查看进程列表
pm2 logs mynotes-api       # 查看日志
pm2 restart mynotes-api    # 重启服务
pm2 stop mynotes-api       # 停止服务
pm2 delete mynotes-api     # 删除进程
pm2 monit                   # 监控
```

#### 3. Nginx 反向代理

创建 Nginx 配置 `/etc/nginx/sites-available/mynotes-api`：

```nginx
upstream mynotes_backend {
    server 127.0.0.1:3000;
    server 127.0.0.1:3001;  # 如果有多个实例
    keepalive 64;
}

server {
    listen 80;
    server_name api.your-domain.com;

    # 重定向到 HTTPS
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl http2;
    server_name api.your-domain.com;

    # SSL 证书
    ssl_certificate /path/to/fullchain.pem;
    ssl_certificate_key /path/to/privkey.pem;

    # SSL 配置
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_ciphers 'ECDHE-ECDSA-AES128-GCM-SHA256:ECDHE-RSA-AES128-GCM-SHA256';
    ssl_prefer_server_ciphers on;

    # 日志
    access_log /var/log/nginx/mynotes-api-access.log;
    error_log /var/log/nginx/mynotes-api-error.log;

    # Gzip 压缩
    gzip on;
    gzip_vary on;
    gzip_min_length 1000;
    gzip_types text/plain text/css application/json application/javascript;

    # 代理配置
    location / {
        proxy_pass http://mynotes_backend;
        proxy_http_version 1.1;

        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;

        proxy_cache_bypass $http_upgrade;

        # 超时设置
        proxy_connect_timeout 60s;
        proxy_send_timeout 60s;
        proxy_read_timeout 60s;
    }

    # 文件上传大小限制（已更新为 1100MB，2026-01-19）
    # 注意：这个值应该大于或等于后端的文件上传限制
    client_max_body_size 1100M;
}
```

启用配置：
```bash
sudo ln -s /etc/nginx/sites-available/mynotes-api /etc/nginx/sites-enabled/
sudo nginx -t           # 测试配置
sudo systemctl reload nginx
```

#### 4. SSL 证书（Let's Encrypt）

安装 Certbot：
```bash
sudo apt install certbot python3-certbot-nginx
```

获取证书：
```bash
sudo certbot --nginx -d api.your-domain.com
```

自动续期：
```bash
sudo certbot renew --dry-run  # 测试续期
```

#### 5. 数据库优化

MySQL 生产配置优化：

```ini
# /etc/mysql/mysql.conf.d/mysqld.cnf

[mysqld]
# 连接数
max_connections = 500

# 缓冲池大小（设为总内存的 70-80%）
innodb_buffer_pool_size = 2G

# 日志文件大小
innodb_log_file_size = 512M

# 查询缓存
query_cache_type = 1
query_cache_size = 256M

# 慢查询日志
slow_query_log = 1
long_query_time = 2
slow_query_log_file = /var/log/mysql/slow.log

# 字符集
character-set-server = utf8mb4
collation-server = utf8mb4_unicode_ci
```

#### 6. 监控与日志

**日志管理**：
```bash
# 创建日志目录
mkdir -p logs

# Logrotate 配置
# /etc/logrotate.d/mynotes
/path/to/mynotes/backend/logs/*.log {
    daily
    rotate 14
    compress
    delaycompress
    notifempty
    create 0640 www-data www-data
    sharedscripts
    postrotate
        pm2 reloadLogs
    endscript
}
```

**性能监控**：
- 使用 PM2 Plus: `pm2 link <secret> <public>`
- 使用 New Relic、DataDog 等 APM 工具

#### 7. 安全加固

**防火墙配置**：
```bash
# UFW
sudo ufw allow 22      # SSH
sudo ufw allow 80      # HTTP
sudo ufw allow 443     # HTTPS
sudo ufw enable
```

**应用安全**：
```javascript
// app.js
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');

// 安全 HTTP 头
app.use(helmet());

// 速率限制
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,  // 15 分钟
  max: 100                    // 限制 100 次请求
});
app.use('/api/', limiter);

// 更严格的认证端点限制
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  message: '请求过于频繁，请稍后再试'
});
app.use('/api/auth/login', authLimiter);
app.use('/api/auth/register', authLimiter);
```

#### 8. 数据库备份

创建备份脚本 `backup.sh`：
```bash
#!/bin/bash

# 配置
BACKUP_DIR="/var/backups/mynotes"
DB_NAME="mynotes_prod"
DB_USER="prod_user"
DB_PASS="password"
DATE=$(date +%Y%m%d_%H%M%S)

# 创建备份目录
mkdir -p $BACKUP_DIR

# 备份数据库
mysqldump -u $DB_USER -p$DB_PASS $DB_NAME | gzip > $BACKUP_DIR/mynotes_$DATE.sql.gz

# 删除 30 天前的备份
find $BACKUP_DIR -name "mynotes_*.sql.gz" -mtime +30 -delete

# 上传到对象存储（可选）
# aws s3 cp $BACKUP_DIR/mynotes_$DATE.sql.gz s3://your-bucket/backups/
```

添加到 Crontab：
```bash
# 每天凌晨 2 点备份
0 2 * * * /path/to/backup.sh
```

---

## 开发指南

### 本地开发

#### 开发环境设置

```bash
# 1. 克隆项目
git clone <repository-url>
cd mynotes/backend

# 2. 安装依赖
npm install

# 3. 配置环境变量
cp .env.example .env
# 编辑 .env

# 4. 初始化数据库
npm run init-db

# 5. 启动开发服务器
npm run dev
```

#### 热重载

使用 nodemon 实现热重载：

```json
// package.json
{
  "scripts": {
    "dev": "nodemon src/app.js",
    "start": "node src/app.js"
  }
}
```

### 添加新功能

#### 1. 创建数据模型

```javascript
// src/models/YourModel.js
const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const YourModel = sequelize.define('YourModel', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  name: {
    type: DataTypes.STRING(100),
    allowNull: false
  }
  // ... 其他字段
}, {
  tableName: 'your_table_name',
  timestamps: true
});

module.exports = YourModel;
```

#### 2. 定义关联关系

```javascript
// src/models/index.js
const YourModel = require('./YourModel');
const User = require('./User');

// 定义关联
YourModel.belongsTo(User, {
  foreignKey: 'userId',
  as: 'user'
});

User.hasMany(YourModel, {
  foreignKey: 'userId',
  as: 'yourModels'
});
```

#### 3. 创建控制器

```javascript
// src/controllers/yourController.js
const YourModel = require('../models/YourModel');

exports.getAll = async (req, res, next) => {
  try {
    const items = await YourModel.findAll({
      include: [{
        model: User,
        as: 'user',
        attributes: ['id', 'username']
      }]
    });

    res.json({
      success: true,
      data: items
    });
  } catch (error) {
    next(error);
  }
};

exports.create = async (req, res, next) => {
  try {
    const { name } = req.body;

    const item = await YourModel.create({
      name,
      userId: req.user.id
    });

    res.status(201).json({
      success: true,
      data: item,
      message: '创建成功'
    });
  } catch (error) {
    next(error);
  }
};

// ... 其他方法
```

#### 4. 定义路由

```javascript
// src/routes/yourRoutes.js
const express = require('express');
const router = express.Router();
const yourController = require('../controllers/yourController');
const { auth } = require('../middleware/auth');

router.get('/', yourController.getAll);
router.post('/', auth, yourController.create);
router.put('/:id', auth, yourController.update);
router.delete('/:id', auth, yourController.delete);

module.exports = router;
```

#### 5. 注册路由

```javascript
// src/routes/index.js
const yourRoutes = require('./yourRoutes');

module.exports = (app) => {
  // ... 其他路由
  app.use('/api/your-resource', yourRoutes);
};
```

### 测试

#### 单元测试（示例）

```javascript
// tests/auth.test.js
const request = require('supertest');
const app = require('../src/app');

describe('Auth API', () => {
  it('should register a new user', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({
        username: 'testuser',
        email: 'test@example.com',
        password: 'password123'
      });

    expect(res.statusCode).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data).toHaveProperty('token');
  });

  it('should login with valid credentials', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({
        email: 'admin@mynotes.com',
        password: 'admin123'
      });

    expect(res.statusCode).toBe(200);
    expect(res.body.data).toHaveProperty('token');
  });
});
```

运行测试：
```bash
npm test
```

### 代码规范

- 使用 ESLint 进行代码检查
- 遵循 async/await 异步处理
- 所有数据库操作使用 Sequelize ORM
- 统一错误处理格式
- 添加必要的注释

---

## 常见问题

### Q: 如何重置数据库？

A: 运行初始化脚本：
```bash
npm run init-db
```
**警告**：这会删除所有现有数据！

### Q: 如何添加新的权限角色？

A: 修改 User 模型中的 role ENUM 类型，并更新权限中间件的角色等级映射。

### Q: JWT Token 过期时间如何设置？

A: 在 `.env` 文件中修改 `JWT_EXPIRES_IN`，支持格式：
- `60` - 60 秒
- `2m` - 2 分钟
- `12h` - 12 小时
- `7d` - 7 天

### Q: 如何启用 HTTPS？

A: 参考[部署指南](#部署指南)中的 SSL 配置部分。

### Q: 数据库连接池如何配置？

A: 在 `src/config/database.js` 中调整 Sequelize 配置：
```javascript
const sequelize = new Sequelize(/* ... */, {
  pool: {
    max: 10,
    min: 0,
    acquire: 30000,
    idle: 10000
  }
});
```

---

## 许可证

MIT

---

## 贡献

欢迎提交 Pull Request！

请确保：
- 代码符合项目规范
- 添加必要的测试
- 更新相关文档

---

**最后更新**: 2026-01-16
