# MyNotes

一个现代化的全栈笔记分享和管理系统，帮助你把自己的笔记，你收藏的各种URL、视频、文档、工具等，统一的管理起来，并且可以灵活选择是否要公开分享的笔记或收藏。

## 技术栈

### 前端
- React 19
- TypeScript
- Vite
- TailwindCSS
- **TipTap** - 富文本编辑器
  - @tiptap/react - React 集成
  - @tiptap/starter-kit - 基础扩展包
  - @tiptap/extension-* - 各种功能扩展
  - tippy.js - 命令菜单提示

### 后端
- Node.js
- Express
- MySQL
- Sequelize ORM
- JWT 认证
- 腾讯云对象存储 (COS)

## 项目结构

```
MyNotes/
├── frontend/          # 前端应用
│   ├── components/    # React 组件
│   │   └── editor/    # 富文本编辑器组件
│   │       ├── TipTapEditor.tsx      # 主编辑器
│   │       ├── EditorToolbar.tsx     # 工具栏
│   │       ├── UploadButton.tsx      # 上传按钮
│   │       ├── SlashCommands.tsx     # 斜杠命令扩展
│   │       ├── CommandsList.tsx      # 命令菜单
│   │       └── editor.css            # 编辑器样式
│   ├── views/         # 页面视图
│   ├── services/      # API 服务
│   ├── utils/         # 工具函数
│   │   └── editorHelpers.ts  # 编辑器辅助函数
│   └── ...
├── backend/           # 后端 API
│   ├── src/
│   │   ├── config/    # 配置文件
│   │   ├── models/    # 数据模型
│   │   ├── controllers/ # 控制器
│   │   ├── middleware/  # 中间件
│   │   ├── routes/    # 路由
│   │   ├── services/  # 业务逻辑
│   │   └── utils/     # 工具函数
│   └── package.json
└── README.md
```

## 快速开始

### 1. 环境准备

确保已安装：
- Node.js (v16+)
- MySQL (v8.0+)
- 腾讯云 COS 账号（用于文件存储）

### 2. 数据库设置

创建 MySQL 数据库：
```sql
CREATE DATABASE mynotes CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

### 3. 后端设置

```bash
# 进入后端目录
cd backend

# 安装依赖
npm install

# 配置环境变量
cp .env.example .env
# 编辑 .env 文件，填入数据库、JWT、腾讯云 COS 等配置

# 初始化数据库（创建表和初始数据）
npm run init-db

# 启动后端服务
npm run dev
```

后端服务将在 `http://localhost:3000` 启动

#### 环境变量配置详解

编辑 `backend/.env` 文件，配置以下参数：

**服务器配置**
```env
PORT=3000                    # 后端服务端口
NODE_ENV=development         # 运行环境: development | production
```

**数据库配置**
```env
DB_HOST=localhost            # MySQL 服务器地址
DB_PORT=3306                 # MySQL 端口
DB_NAME=mynotes              # 数据库名称
DB_USER=root                 # 数据库用户名
DB_PASSWORD=your_password    # 数据库密码（必须修改）
```

**JWT 认证配置**
```env
JWT_SECRET=your_jwt_secret_key_here    # JWT 密钥（建议使用 32 位以上随机字符串）
JWT_EXPIRES_IN=7d                       # Token 有效期（7d = 7天）
```

**腾讯云对象存储 (COS) 配置**
```env
COS_SECRET_ID=your_secret_id            # 腾讯云 SecretId
COS_SECRET_KEY=your_secret_key          # 腾讯云 SecretKey
COS_BUCKET=your_bucket_name             # COS 存储桶名称
COS_REGION=ap-guangzhou                 # 存储桶所在地域
COS_BASE_URL=https://your-bucket.cos.ap-guangzhou.myqcloud.com  # COS 访问域名
```

获取腾讯云 COS 配置的步骤：
1. 登录 [腾讯云控制台](https://console.cloud.tencent.com/)
2. 进入 [对象存储 COS](https://console.cloud.tencent.com/cos)
3. 创建存储桶，获取存储桶名称和地域
4. 进入 [访问管理](https://console.cloud.tencent.com/cam/capi) 获取 SecretId 和 SecretKey

**CORS 跨域配置**
```env
CORS_ORIGIN=http://localhost:5173      # 前端地址（开发环境）
# 生产环境示例: https://mynotes.example.com
```

### 4. 前端设置

```bash
# 进入前端目录
cd frontend

# 安装依赖
npm install

# 创建环境变量文件
echo "VITE_API_BASE_URL=http://localhost:3000/api" > .env

# 启动前端开发服务器
npm run dev
```

前端应用将在 `http://localhost:5173` 启动

### 5. 默认账号

初始化数据库后，可使用以下账号登录：
- 邮箱：`admin@mynotes.com`
- 密码：`admin123`

⚠️ **请在首次登录后立即修改默认密码！**

## 功能特性

### 用户管理
- 用户注册、登录、登出
- JWT 令牌认证
- 角色权限控制（SuperAdmin、Admin、User、Guest）
- 用户资料管理

### 笔记管理
- 创建、编辑、删除笔记
- **富文本编辑器**（基于 TipTap）
  - 所见即所得的编辑体验
  - Markdown 快捷输入支持
  - 斜杠命令（/）快速插入元素
  - 拖拽/粘贴上传附件
  - 实时预览
- 笔记分类（三级分类）
- 笔记标签
- **笔记可见性控制**（Public、User、Admin、SuperAdmin）
  - 分层权限系统:高级别角色可查看低级别内容
  - 笔记分享权限验证:通过分享链接访问时自动验证用户权限
  - 权限不足时显示友好提示页面,引导用户登录或联系管理员
  - 前后端双重权限检查,确保数据安全
- 笔记状态（草稿、已发布、已归档）
- 笔记点赞和浏览统计

### 分类管理
- 三级分类层次结构
- 分类可见性继承
- 分类图标和颜色自定义

### 收藏夹
- 创建个人收藏夹
- 收藏笔记
- **收藏夹可见性控制**（Public、User、Admin、SuperAdmin）
  - 与笔记相同的分层权限系统
  - 访问收藏夹时自动验证用户权限
  - 前后端双重权限检查,防止未授权访问

### 消息系统
- 用户间消息发送
- 未读消息提醒
- 系统通知

### 附件管理
- 文件上传到腾讯云 COS
- 附件关联笔记
- 附件删除

### 富文本编辑器

基于 TipTap（ProseMirror）的现代化富文本编辑器，提供类似 Notion 的编辑体验。

#### 核心功能

**文本格式化**
- 粗体、斜体、下划线、删除线
- 行内代码
- 文本颜色和高亮

**标题和段落**
- H1-H6 六级标题
- 普通段落
- 引用块

**列表**
- 有序列表
- 无序列表
- 待办事项列表（可勾选）

**插入元素**
- 图片（支持 URL 和上传）
- 链接
- 代码块
- 表格
- 分隔线

**Markdown 快捷输入**
- `##` + 空格 → H2 标题
- `**文本**` → 粗体
- `*文本*` → 斜体
- `-` + 空格 → 无序列表
- `1.` + 空格 → 有序列表
- `[ ]` → 待办事项
- ` ``` ` → 代码块
- `>` + 空格 → 引用

**斜杠命令（/）**

输入 `/` 弹出命令菜单，支持以下命令：
- `/h1`, `/h2`, `/h3` - 插入标题
- `/ul` - 无序列表
- `/ol` - 有序列表
- `/todo` - 待办事项
- `/quote` - 引用块
- `/code` - 代码块
- `/table` - 表格
- `/hr` - 分隔线
- `/image` - 插入图片
- `/file` - 上传附件

**附件上传**
- 拖拽文件到编辑器
- 复制图片后粘贴
- 工具栏上传按钮
- 斜杠命令上传
- 图片自动显示，其他文件显示为下载链接

**其他特性**
- 实时预览
- 撤销/重做
- 全屏编辑模式
- 暗色模式支持
- 自动保存

### 站点管理
- 站点信息配置
- 系统配置管理

## API 文档

### 完整 API 端点列表

#### 认证相关 (Authentication)
| 方法 | 端点 | 描述 | 权限要求 |
|------|------|------|---------|
| POST | `/api/auth/register` | 注册新用户 | 公开 |
| POST | `/api/auth/login` | 用户登录 | 公开 |
| GET | `/api/auth/me` | 获取当前用户信息 | 需登录 |
| POST | `/api/auth/logout` | 用户登出 | 需登录 |

#### 用户管理 (Users)
| 方法 | 端点 | 描述 | 权限要求 |
|------|------|------|---------|
| GET | `/api/users/profile/:id?` | 获取用户资料 | 需登录 |
| PUT | `/api/users/profile` | 更新个人资料 | 需登录 |
| PUT | `/api/users/password` | 修改密码 | 需登录 |
| GET | `/api/users` | 获取所有用户列表 | Admin |
| PUT | `/api/users/:id/role` | 更新用户角色 | Admin |
| DELETE | `/api/users/:id` | 删除用户 | Admin |

#### 笔记管理 (Notes)
| 方法 | 端点 | 描述 | 权限要求 |
|------|------|------|---------|
| GET | `/api/notes` | 获取笔记列表 | 根据可见性 |
| GET | `/api/notes/:id` | 获取笔记详情 | 根据可见性 |
| POST | `/api/notes` | 创建笔记 | User+ |
| PUT | `/api/notes/:id` | 更新笔记 | 作者或Admin |
| DELETE | `/api/notes/:id` | 删除笔记 | 作者或Admin |
| POST | `/api/notes/:id/like` | 点赞笔记 | 需登录 |

#### 分类管理 (Categories)
| 方法 | 端点 | 描述 | 权限要求 |
|------|------|------|---------|
| GET | `/api/categories` | 获取分类树 | 根据可见性 |
| GET | `/api/categories/:id` | 获取分类详情 | 根据可见性 |
| POST | `/api/categories` | 创建分类 | Admin |
| PUT | `/api/categories/:id` | 更新分类 | Admin |
| DELETE | `/api/categories/:id` | 删除分类 | Admin |

#### 收藏夹 (Collections)
| 方法 | 端点 | 描述 | 权限要求 |
|------|------|------|---------|
| GET | `/api/collections` | 获取收藏夹列表 | 需登录 |
| GET | `/api/collections/:id` | 获取收藏夹详情 | 需登录 |
| POST | `/api/collections` | 创建收藏夹 | 需登录 |
| PUT | `/api/collections/:id` | 更新收藏夹 | 作者 |
| DELETE | `/api/collections/:id` | 删除收藏夹 | 作者 |
| POST | `/api/collections/:id/notes` | 添加笔记到收藏夹 | 作者 |
| DELETE | `/api/collections/:id/notes/:noteId` | 从收藏夹移除笔记 | 作者 |

#### 消息系统 (Messages)
| 方法 | 端点 | 描述 | 权限要求 |
|------|------|------|---------|
| GET | `/api/messages` | 获取消息列表 | 需登录 |
| GET | `/api/messages/unread-count` | 获取未读消息数 | 需登录 |
| POST | `/api/messages` | 发送消息 | 需登录 |
| PUT | `/api/messages/:id/read` | 标记为已读 | 需登录 |
| DELETE | `/api/messages/:id` | 删除消息 | 需登录 |

#### 附件管理 (Attachments)
| 方法 | 端点 | 描述 | 权限要求 |
|------|------|------|---------|
| POST | `/api/attachments` | 上传附件 | 需登录 |
| GET | `/api/attachments/note/:noteId` | 获取笔记附件 | 根据可见性 |
| DELETE | `/api/attachments/:id` | 删除附件 | 作者或Admin |

#### 站点信息 (Site Info)
| 方法 | 端点 | 描述 | 权限要求 |
|------|------|------|---------|
| GET | `/api/site-info` | 获取站点信息 | 公开 |
| PUT | `/api/site-info` | 更新站点信息 | Admin |

#### 系统配置 (System Config)
| 方法 | 端点 | 描述 | 权限要求 |
|------|------|------|---------|
| GET | `/api/system-config` | 获取所有配置 | Admin |
| GET | `/api/system-config/:key` | 获取指定配置 | Admin |
| POST | `/api/system-config` | 设置配置 | Admin |
| DELETE | `/api/system-config/:key` | 删除配置 | Admin |

### API 响应格式

所有 API 响应遵循统一格式：

**成功响应**
```json
{
  "success": true,
  "data": { ... },
  "message": "操作成功"
}
```

**错误响应**
```json
{
  "success": false,
  "error": "错误描述",
  "code": "ERROR_CODE"
}
```

### 认证方式

使用 JWT (JSON Web Token) 进行身份认证：

1. 登录成功后获取 token
2. 在后续请求的 Header 中添加：
   ```
   Authorization: Bearer <your_token>
   ```
3. Token 默认有效期：7 天

详细的 API 文档请查看 [backend/README.md](backend/README.md)

---

## 系统架构深度分析

### 整体架构

MyNotes 采用经典的前后端分离架构，通过 RESTful API 进行通信。

```
┌─────────────────────────────────────────────────────────────┐
│                        客户端层                              │
│  ┌──────────────────────────────────────────────────────┐  │
│  │  React 19 + TypeScript + Vite                        │  │
│  │  - 组件化开发 (Components)                            │  │
│  │  - 路由管理 (React Router)                           │  │
│  │  - 状态管理 (Context/Hooks)                          │  │
│  │  - TipTap 富文本编辑器                               │  │
│  └──────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────┘
                            ↕ HTTP/HTTPS (REST API)
┌─────────────────────────────────────────────────────────────┐
│                        服务端层                              │
│  ┌──────────────────────────────────────────────────────┐  │
│  │  Node.js + Express                                   │  │
│  │  ┌────────────┐  ┌────────────┐  ┌────────────┐    │  │
│  │  │  Routes    │→ │Controllers │→ │  Services  │    │  │
│  │  └────────────┘  └────────────┘  └────────────┘    │  │
│  │  ┌────────────┐  ┌────────────┐                    │  │
│  │  │ Middleware │  │   Models   │                    │  │
│  │  └────────────┘  └────────────┘                    │  │
│  └──────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────┘
                            ↕ Sequelize ORM
┌─────────────────────────────────────────────────────────────┐
│                        数据层                                │
│  ┌──────────────────────────────────────────────────────┐  │
│  │  MySQL 8.0+                                          │  │
│  │  - 用户表 (users)                                     │  │
│  │  - 笔记表 (notes)                                     │  │
│  │  - 分类表 (categories)                                │  │
│  │  - 收藏表 (collections)                               │  │
│  │  - 消息表 (messages)                                  │  │
│  │  - 附件表 (attachments)                               │  │
│  └──────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────┘
                            ↕
┌─────────────────────────────────────────────────────────────┐
│                      外部服务层                              │
│  ┌──────────────────────────────────────────────────────┐  │
│  │  腾讯云对象存储 (COS)                                 │  │
│  │  - 文件上传                                           │  │
│  │  - 图片存储                                           │  │
│  │  - 附件管理                                           │  │
│  └──────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────┘
```

### 后端架构详解

#### 1. 分层架构

**路由层 (Routes)**
- 定义 API 端点和 HTTP 方法
- 应用中间件（认证、权限、限流）
- 参数验证和路由分发
- 位置：`backend/src/routes/`

**控制器层 (Controllers)**
- 处理 HTTP 请求和响应
- 调用服务层业务逻辑
- 数据格式化和错误处理
- 位置：`backend/src/controllers/`

**服务层 (Services)**
- 核心业务逻辑实现
- 数据处理和转换
- 第三方服务集成（如腾讯云 COS）
- 位置：`backend/src/services/`

**模型层 (Models)**
- 数据库表结构定义
- 数据验证规则
- 模型关联关系
- 位置：`backend/src/models/`

**中间件层 (Middleware)**
- JWT 认证中间件 (`auth.js`)
- 权限控制中间件 (`permission.js`)
- 请求限流保护
- 位置：`backend/src/middleware/`

#### 2. 核心模块

**认证模块 (Auth)**
- JWT Token 生成和验证
- 密码加密（bcryptjs）
- 用户登录/注册/登出
- Token 刷新机制

**权限模块 (Permission)**
- 基于角色的访问控制 (RBAC)
- 四级权限：SuperAdmin > Admin > User > Guest
- 资源可见性控制
- 操作权限验证

**文件上传模块 (Upload)**
- Multer 文件处理
- 腾讯云 COS 集成
- 文件类型验证
- 大小限制控制

**富文本编辑器模块 (Editor)**
- TipTap 编辑器集成
- Markdown 支持
- 斜杠命令系统
- 附件拖拽上传

### 前端架构详解

#### 1. 目录结构

```
frontend/
├── components/          # 可复用组件
│   ├── editor/         # 富文本编辑器组件
│   │   ├── TipTapEditor.tsx
│   │   ├── EditorToolbar.tsx
│   │   ├── SlashCommands.tsx
│   │   └── CommandsList.tsx
│   └── ...
├── views/              # 页面视图
│   ├── NoteList.tsx
│   ├── NoteDetail.tsx
│   ├── CategoryManage.tsx
│   └── ...
├── services/           # API 服务封装
│   └── api.ts
├── utils/              # 工具函数
│   └── editorHelpers.ts
├── types.ts            # TypeScript 类型定义
├── App.tsx             # 根组件
└── index.tsx           # 入口文件
```

#### 2. 核心技术栈

**React 19**
- 函数式组件 + Hooks
- Context API 状态管理
- React Router 路由管理
- 性能优化（useMemo, useCallback）

**TypeScript**
- 类型安全
- 接口定义
- 类型推导
- 编译时错误检查

**TipTap 富文本编辑器**
- 基于 ProseMirror
- 模块化扩展系统
- 自定义命令和快捷键
- 实时协作支持（可扩展）

**TailwindCSS**
- 原子化 CSS
- 响应式设计
- 暗色模式支持
- 自定义主题配置

---

## 数据库架构

### 数据表结构

系统使用 MySQL 8.0+，包含以下 11 张核心数据表：

#### 1. 用户表 (users)

| 字段 | 类型 | 说明 | 约束 |
|------|------|------|------|
| id | INT | 用户ID | 主键、自增 |
| username | VARCHAR(50) | 用户名 | 唯一、非空 |
| email | VARCHAR(100) | 邮箱 | 唯一、非空 |
| password | VARCHAR(255) | 密码（加密） | 非空 |
| role | ENUM | 角色 | SuperAdmin/Admin/User/Guest |
| avatar | VARCHAR(500) | 头像URL | 可空 |
| bio | TEXT | 个人简介 | 可空 |
| status | ENUM | 状态 | active/inactive/banned |
| lastLoginAt | DATETIME | 最后登录时间 | 可空 |
| createdAt | DATETIME | 创建时间 | 自动 |
| updatedAt | DATETIME | 更新时间 | 自动 |

#### 2. 笔记表 (notes)

| 字段 | 类型 | 说明 | 约束 |
|------|------|------|------|
| id | INT | 笔记ID | 主键、自增 |
| title | VARCHAR(200) | 标题 | 非空 |
| content | LONGTEXT | 内容（富文本） | 非空 |
| excerpt | VARCHAR(500) | 摘要 | 可空 |
| categoryId | INT | 分类ID | 外键 → categories.id |
| authorId | INT | 作者ID | 外键 → users.id |
| status | ENUM | 状态 | draft/published/archived |
| visibility | ENUM | 可见性 | Public/User/Admin/SuperAdmin |
| tags | JSON | 标签数组 | 可空 |
| coverImage | MEDIUMTEXT | 封面图片 | 可空 |
| viewCount | INT | 浏览次数 | 默认 0 |
| likeCount | INT | 点赞次数 | 默认 0 |
| publishedAt | DATETIME | 发布时间 | 可空 |
| createdAt | DATETIME | 创建时间 | 自动 |
| updatedAt | DATETIME | 更新时间 | 自动 |

#### 3. 分类表 (categories)

| 字段 | 类型 | 说明 | 约束 |
|------|------|------|------|
| id | INT | 分类ID | 主键、自增 |
| name | VARCHAR(100) | 分类名称 | 非空 |
| slug | VARCHAR(100) | URL别名 | 非空 |
| description | TEXT | 描述 | 可空 |
| parentId | INT | 父分类ID | 外键 → categories.id |
| level | INT | 层级 (1-3) | 1-3 |
| visibility | ENUM | 可见性 | Public/User/Admin/SuperAdmin |
| sortOrder | INT | 排序 | 默认 0 |
| icon | VARCHAR(100) | 图标 | 可空 |
| color | VARCHAR(20) | 颜色 | 可空 |
| type | ENUM | 类型 | note/collection |
| createdAt | DATETIME | 创建时间 | 自动 |
| updatedAt | DATETIME | 更新时间 | 自动 |

#### 4. 收藏夹表 (collections)

| 字段 | 类型 | 说明 | 约束 |
|------|------|------|------|
| id | INT | 收藏夹ID | 主键、自增 |
| name | VARCHAR(100) | 名称 | 非空 |
| description | TEXT | 描述 | 可空 |
| userId | INT | 所有者ID | 外键 → users.id |
| isPublic | BOOLEAN | 是否公开 | 默认 false |
| coverImage | VARCHAR(500) | 封面图片 | 可空 |
| sortOrder | INT | 排序 | 默认 0 |
| createdAt | DATETIME | 创建时间 | 自动 |
| updatedAt | DATETIME | 更新时间 | 自动 |

#### 5. 收藏项表 (collection_items)

| 字段 | 类型 | 说明 | 约束 |
|------|------|------|------|
| id | INT | 收藏项ID | 主键、自增 |
| collectionId | INT | 收藏夹ID | 外键 → collections.id |
| noteId | INT | 笔记ID | 外键 → notes.id |
| sortOrder | INT | 排序 | 默认 0 |
| createdAt | DATETIME | 创建时间 | 自动 |
| updatedAt | DATETIME | 更新时间 | 自动 |

#### 6. 附件表 (attachments)

| 字段 | 类型 | 说明 | 约束 |
|------|------|------|------|
| id | INT | 附件ID | 主键、自增 |
| filename | VARCHAR(255) | 文件名 | 非空 |
| originalName | VARCHAR(255) | 原始文件名 | 非空 |
| mimeType | VARCHAR(100) | MIME类型 | 非空 |
| size | INT | 文件大小（字节） | 非空 |
| url | VARCHAR(500) | 访问URL | 非空 |
| noteId | INT | 关联笔记ID | 外键 → notes.id |
| uploaderId | INT | 上传者ID | 外键 → users.id |
| createdAt | DATETIME | 上传时间 | 自动 |
| updatedAt | DATETIME | 更新时间 | 自动 |

#### 7. 消息表 (messages)

| 字段 | 类型 | 说明 | 约束 |
|------|------|------|------|
| id | INT | 消息ID | 主键、自增 |
| senderId | INT | 发送者ID | 外键 → users.id |
| receiverId | INT | 接收者ID | 外键 → users.id |
| content | TEXT | 消息内容 | 非空 |
| isRead | BOOLEAN | 是否已读 | 默认 false |
| readAt | DATETIME | 阅读时间 | 可空 |
| createdAt | DATETIME | 发送时间 | 自动 |
| updatedAt | DATETIME | 更新时间 | 自动 |

#### 8. 权限表 (permissions)

| 字段 | 类型 | 说明 | 约束 |
|------|------|------|------|
| id | INT | 权限ID | 主键、自增 |
| name | VARCHAR(100) | 权限名称 | 非空 |
| code | VARCHAR(100) | 权限代码 | 唯一、非空 |
| description | TEXT | 描述 | 可空 |
| createdAt | DATETIME | 创建时间 | 自动 |
| updatedAt | DATETIME | 更新时间 | 自动 |

#### 9. 用户角色表 (user_roles)

| 字段 | 类型 | 说明 | 约束 |
|------|------|------|------|
| id | INT | ID | 主键、自增 |
| userId | INT | 用户ID | 外键 → users.id |
| permissionId | INT | 权限ID | 外键 → permissions.id |
| createdAt | DATETIME | 创建时间 | 自动 |
| updatedAt | DATETIME | 更新时间 | 自动 |

#### 10. 站点信息表 (site_info)

| 字段 | 类型 | 说明 | 约束 |
|------|------|------|------|
| id | INT | ID | 主键、自增 |
| siteName | VARCHAR(100) | 站点名称 | 非空 |
| siteDescription | TEXT | 站点描述 | 可空 |
| siteKeywords | VARCHAR(255) | SEO关键词 | 可空 |
| logo | VARCHAR(500) | Logo URL | 可空 |
| footer | TEXT | 页脚信息 | 可空 |
| createdAt | DATETIME | 创建时间 | 自动 |
| updatedAt | DATETIME | 更新时间 | 自动 |

#### 11. 系统配置表 (system_config)

| 字段 | 类型 | 说明 | 约束 |
|------|------|------|------|
| id | INT | ID | 主键、自增 |
| configKey | VARCHAR(100) | 配置键 | 唯一、非空 |
| configValue | TEXT | 配置值 | 可空 |
| description | VARCHAR(255) | 描述 | 可空 |
| createdAt | DATETIME | 创建时间 | 自动 |
| updatedAt | DATETIME | 更新时间 | 自动 |

### 数据库关系图

```
users (用户)
  ├─→ notes (1:N) - 用户创建的笔记
  ├─→ collections (1:N) - 用户的收藏夹
  ├─→ attachments (1:N) - 用户上传的附件
  ├─→ messages (1:N) - 发送的消息
  └─→ messages (1:N) - 接收的消息

categories (分类)
  ├─→ categories (1:N) - 子分类
  └─→ notes (1:N) - 分类下的笔记

notes (笔记)
  ├─→ attachments (1:N) - 笔记的附件
  └─→ collection_items (1:N) - 被收藏记录

collections (收藏夹)
  └─→ collection_items (1:N) - 收藏项

permissions (权限)
  └─→ user_roles (N:N) - 权限分配
```

### 权限级别说明

系统实现了基于角色的访问控制（RBAC）：

| 角色 | 级别 | 权限说明 |
|------|------|---------|
| **SuperAdmin** | 4 | 超级管理员，拥有所有权限 |
| **Admin** | 3 | 管理员，可管理用户、分类、系统配置 |
| **User** | 2 | 普通用户，可创建和管理自己的笔记 |
| **Guest** | 1 | 访客，只能查看公开内容 |

**可见性继承规则**：
- Public: 所有人可见
- User: 登录用户可见（User 及以上）
- Admin: 管理员可见（Admin 及以上）
- SuperAdmin: 仅超级管理员可见

**权限验证机制**：
- **前后端双重验证**：前端和后端都会检查用户权限,确保数据安全
- **分享链接保护**：通过分享链接访问笔记或收藏时,系统自动验证用户权限
- **友好的权限提示**：权限不足时显示清晰的提示页面,引导用户登录或联系管理员
- **实时权限检查**：每次访问资源时都会重新验证权限,防止权限变更后的未授权访问

---

## 开发说明

### 开发工作流

#### 1. 本地开发环境设置

**第一次克隆项目后**：
```bash
# 1. 安装后端依赖
cd backend
npm install

# 2. 配置后端环境变量
cp .env.example .env
# 编辑 .env 填入实际配置

# 3. 初始化数据库
npm run init-db

# 4. 安装前端依赖
cd ../frontend
npm install

# 5. 配置前端环境变量
echo "VITE_API_BASE_URL=http://localhost:3000/api" > .env
```

#### 2. 日常开发流程

**启动开发服务器**：
```bash
# 终端 1: 启动后端
cd backend && npm run dev

# 终端 2: 启动前端
cd frontend && npm run dev
```

**代码修改**：
1. 创建功能分支：`git checkout -b feature/your-feature-name`
2. 修改代码并实时查看效果
3. 后端修改会自动重启服务（nodemon）
4. 前端修改会自动热更新（Vite HMR）

**提交代码**：
```bash
git add .
git commit -m "feat: 添加新功能描述"
git push origin feature/your-feature-name
```

#### 3. 代码规范

**JavaScript/TypeScript**：
- 使用 ES6+ 语法
- 遵循 Airbnb JavaScript Style Guide
- 函数和变量使用驼峰命名
- 常量使用大写下划线命名
- 类名使用 PascalCase

**提交信息规范**（Conventional Commits）：
```
feat: 新功能
fix: 修复 bug
docs: 文档更新
style: 代码格式（不影响功能）
refactor: 重构
test: 测试
chore: 构建/工具链
```

**示例**：
```bash
git commit -m "feat: 添加笔记导出为 PDF 功能"
git commit -m "fix: 修复富文本编辑器图片上传失败问题"
git commit -m "docs: 更新 API 文档"
```

### 后端开发

#### 项目结构
```
backend/src/
├── config/          # 配置文件
│   ├── database.js  # 数据库连接
│   └── cos.js       # 腾讯云 COS
├── models/          # 数据模型
│   ├── User.js
│   ├── Note.js
│   └── ...
├── controllers/     # 控制器
│   ├── authController.js
│   ├── noteController.js
│   └── ...
├── services/        # 业务逻辑
│   ├── uploadService.js
│   └── ...
├── middleware/      # 中间件
│   ├── auth.js      # JWT 认证
│   └── permission.js
├── routes/          # 路由
│   ├── auth.js
│   ├── notes.js
│   └── ...
├── utils/           # 工具函数
└── app.js           # Express 应用入口
```

#### 添加新 API 端点

**1. 定义数据模型**（如果需要新表）
```javascript
// backend/src/models/YourModel.js
const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const YourModel = sequelize.define('YourModel', {
  // 字段定义
});

module.exports = YourModel;
```

**2. 创建控制器**
```javascript
// backend/src/controllers/yourController.js
exports.create = async (req, res) => {
  try {
    // 业务逻辑
    res.json({ success: true, data: result });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};
```

**3. 定义路由**
```javascript
// backend/src/routes/yourRoutes.js
const express = require('express');
const router = express.Router();
const { auth } = require('../middleware/auth');
const controller = require('../controllers/yourController');

router.post('/', auth, controller.create);

module.exports = router;
```

**4. 注册路由**
```javascript
// backend/src/app.js
app.use('/api/your-resource', require('./routes/yourRoutes'));
```

#### 数据库操作

使用 Sequelize ORM：

**查询**：
```javascript
// 查找所有
const notes = await Note.findAll();

// 条件查询
const note = await Note.findOne({ where: { id: 1 } });

// 关联查询
const note = await Note.findByPk(id, {
  include: [{ model: User, as: 'author' }]
});
```

**创建**：
```javascript
const note = await Note.create({
  title: '标题',
  content: '内容',
  authorId: userId
});
```

**更新**：
```javascript
await note.update({ title: '新标题' });
```

**删除**：
```javascript
await note.destroy();
```

### 前端开发

#### 项目结构
```
frontend/
├── components/      # 可复用组件
│   ├── editor/     # 富文本编辑器
│   ├── common/     # 通用组件
│   └── ...
├── views/          # 页面视图
│   ├── NoteList.tsx
│   ├── NoteDetail.tsx
│   └── ...
├── services/       # API 服务
│   └── api.ts
├── utils/          # 工具函数
├── types.ts        # TypeScript 类型
├── App.tsx         # 根组件
└── index.tsx       # 入口文件
```

#### 添加新页面

**1. 创建页面组件**
```typescript
// frontend/views/YourPage.tsx
import React from 'react';

const YourPage: React.FC = () => {
  return (
    <div>
      {/* 页面内容 */}
    </div>
  );
};

export default YourPage;
```

**2. 添加路由**
```typescript
// frontend/App.tsx
import YourPage from './views/YourPage';

// 在 Routes 中添加
<Route path="/your-page" element={<YourPage />} />
```

#### API 调用

**使用 API 服务**：
```typescript
// frontend/services/api.ts
export const api = {
  // GET 请求
  getNotes: () =>
    fetch(`${API_BASE_URL}/notes`).then(res => res.json()),

  // POST 请求
  createNote: (data: any) =>
    fetch(`${API_BASE_URL}/notes`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify(data)
    }).then(res => res.json())
};
```

**在组件中使用**：
```typescript
import { api } from '../services/api';

const MyComponent = () => {
  const [notes, setNotes] = useState([]);

  useEffect(() => {
    api.getNotes().then(data => {
      setNotes(data.data);
    });
  }, []);

  return (/* ... */);
};
```

#### 状态管理

使用 React Context 和 Hooks：

```typescript
// 创建 Context
const AuthContext = createContext(null);

// Provider
const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);

  return (
    <AuthContext.Provider value={{ user, setUser }}>
      {children}
    </AuthContext.Provider>
  );
};

// 使用
const MyComponent = () => {
  const { user } = useContext(AuthContext);
  return <div>{user?.username}</div>;
};
```

### 调试技巧

#### 后端调试

**1. 使用 console.log**
```javascript
console.log('Debug:', variable);
```

**2. 使用 VS Code 调试器**
- 在 `package.json` 添加调试脚本
- 设置断点
- F5 启动调试

**3. 查看数据库**
```bash
mysql -u root -p
USE mynotes;
SELECT * FROM notes;
```

#### 前端调试

**1. React DevTools**
- 安装 Chrome 扩展
- 查看组件树和状态

**2. Console 调试**
```typescript
console.log('State:', state);
console.table(array);
```

**3. Network 面板**
- 查看 API 请求和响应
- 检查请求头和状态码

### 性能优化

#### 后端优化

**1. 数据库查询优化**
```javascript
// 使用索引
// 避免 N+1 查询，使用 include
const notes = await Note.findAll({
  include: [{ model: User, as: 'author' }],
  limit: 20,
  offset: 0
});
```

**2. 缓存**
- 使用 Redis 缓存热点数据
- 缓存用户会话信息

**3. 分页**
```javascript
const { page = 1, limit = 20 } = req.query;
const notes = await Note.findAndCountAll({
  limit: parseInt(limit),
  offset: (parseInt(page) - 1) * parseInt(limit)
});
```

#### 前端优化

**1. 代码分割**
```typescript
// 懒加载路由
const NoteDetail = lazy(() => import('./views/NoteDetail'));
```

**2. 组件优化**
```typescript
// 使用 useMemo 缓存计算结果
const expensiveValue = useMemo(() => {
  return computeExpensiveValue(data);
}, [data]);

// 使用 useCallback 缓存函数
const handleClick = useCallback(() => {
  doSomething(id);
}, [id]);
```

**3. 图片优化**
- 使用 WebP 格式
- 懒加载图片
- 使用 CDN

### 测试

#### 后端测试

使用 Jest 或 Mocha：
```javascript
describe('Note API', () => {
  it('should create a note', async () => {
    const res = await request(app)
      .post('/api/notes')
      .send({ title: 'Test', content: 'Content' })
      .expect(200);

    expect(res.body.success).toBe(true);
  });
});
```

#### 前端测试

使用 Jest + React Testing Library：
```typescript
import { render, screen } from '@testing-library/react';
import MyComponent from './MyComponent';

test('renders component', () => {
  render(<MyComponent />);
  const element = screen.getByText(/hello/i);
  expect(element).toBeInTheDocument();
});
```

---

## 部署

### 后端部署
1. 设置生产环境变量（.env）
2. 确保 MySQL 数据库可访问
3. 运行 `npm start` 启动服务
4. 建议使用 PM2 进行进程管理

### 前端部署
1. 构建生产版本：`npm run build`
2. 将 `dist` 目录部署到静态服务器
3. 配置 Nginx 或其他 Web 服务器

## 安全建议

- 修改默认管理员密码
- 使用强随机 JWT_SECRET
- 启用 HTTPS
- 定期备份数据库
- 保护腾讯云 COS 凭证安全

## 故障排除

### 后端问题

**问题：数据库连接失败**
```
Error: connect ECONNREFUSED 127.0.0.1:3306
```
解决方案：
1. 检查 MySQL 服务是否运行：`mysql.server status` 或 `systemctl status mysql`
2. 验证 `.env` 中的数据库配置是否正确
3. 确认数据库 `mynotes` 已创建
4. 检查防火墙是否阻止了 3306 端口

**问题：文件上传失败**
```
Error: COS upload failed
```
解决方案：
1. 验证腾讯云 COS 凭证（SecretId、SecretKey）是否正确
2. 检查存储桶权限设置
3. 确认存储桶地域配置正确
4. 查看 COS 控制台的错误日志

**问题：CORS 跨域错误**
```
Access to fetch has been blocked by CORS policy
```
解决方案：
1. 检查 `backend/.env` 中的 `CORS_ORIGIN` 是否包含前端地址
2. 前端开发环境默认是 `http://localhost:5173`
3. 修改后需要重启后端服务
4. 生产环境需要配置实际域名

**问题：JWT Token 验证失败**
```
Error: jwt malformed / invalid token
```
解决方案：
1. 检查前端是否正确发送 `Authorization` header
2. Token 格式应为：`Bearer <token>`
3. Token 可能已过期，需要重新登录
4. 验证 `JWT_SECRET` 在前后端一致

### 前端问题

**问题：API 请求失败（404）**
```
GET http://localhost:3000/api/notes 404 (Not Found)
```
解决方案：
1. 确认后端服务已启动：`http://localhost:3000`
2. 检查 `frontend/.env` 中的 `VITE_API_BASE_URL` 配置
3. 查看后端控制台是否有错误信息
4. 使用 Postman 测试 API 是否可访问

**问题：登录失败**
```
Error: Invalid credentials
```
解决方案：
1. 确认后端数据库已初始化：`npm run init-db`
2. 使用默认账号：`admin@mynotes.com` / `admin123`
3. 检查 Network 面板查看实际错误信息
4. 查看后端日志确认错误原因

**问题：富文本编辑器图片上传失败**
解决方案：
1. 检查腾讯云 COS 配置是否正确
2. 查看浏览器 Console 错误信息
3. 确认用户已登录（需要 JWT Token）
4. 检查图片大小是否超过限制（默认 10MB）

**问题：样式显示异常**
解决方案：
1. 清除浏览器缓存
2. 重新运行 `npm install`
3. 删除 `node_modules` 和 `package-lock.json`，重新安装
4. 检查 TailwindCSS 配置

---

## 常见问题 (FAQ)

### 安装与配置

**Q: 支持哪些 Node.js 版本？**
A: 推荐使用 Node.js 16.x 或更高版本。项目使用了一些较新的 JavaScript 特性。

**Q: 可以使用其他数据库（如 PostgreSQL）吗？**
A: 理论上可以，但需要修改 Sequelize 配置。当前版本仅测试过 MySQL 8.0+。

**Q: 必须使用腾讯云 COS 吗？**
A: 不是必须的。可以修改上传服务以支持其他对象存储（如阿里云 OSS、AWS S3）或本地文件系统。

**Q: 如何生成安全的 JWT_SECRET？**
A: 使用以下命令生成随机字符串：
```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

### 功能使用

**Q: 如何修改默认管理员密码？**
A:
1. 登录后进入个人资料页面
2. 点击"修改密码"
3. 输入当前密码和新密码
4. 或直接在数据库中修改（密码会自动加密）

**Q: 如何添加新的笔记分类？**
A: 管理员账号登录后，进入"分类管理"页面，可以创建最多三级分类。

**Q: 笔记的可见性如何控制？**
A: 创建或编辑笔记时，可以设置可见性：
- **Public**: 所有人可见（包括未登录用户）
- **User**: 仅登录用户可见
- **Admin**: 仅管理员可见
- **SuperAdmin**: 仅超级管理员可见

**Q: 富文本编辑器支持哪些格式？**
A: TipTap 编辑器支持：
- 文本格式：粗体、斜体、下划线、删除线、代码
- 标题：H1-H6
- 列表：有序、无序、待办事项
- 插入：图片、链接、代码块、表格、分隔线
- Markdown 快捷输入和斜杠命令

**Q: 如何批量导入笔记？**
A: 当前版本不支持批量导入。可以通过以下方式实现：
1. 编写脚本调用 API 批量创建
2. 直接在数据库中插入数据（需要遵循表结构）

### 开发相关

**Q: 如何添加新的 API 端点？**
A: 请参考"开发说明"部分的"添加新 API 端点"章节。

**Q: 前端如何调用需要认证的 API？**
A: 在请求 Header 中添加：
```javascript
headers: {
  'Authorization': `Bearer ${localStorage.getItem('token')}`
}
```

**Q: 如何实现实时通知功能？**
A: 当前版本未实现 WebSocket。可以考虑：
1. 集成 Socket.io 实现实时通信
2. 使用轮询定期检查未读消息
3. 使用服务器推送事件（SSE）

**Q: 支持多语言吗？**
A: 当前版本仅支持中文。要添加国际化支持，可以使用：
- 后端：i18n 库
- 前端：react-i18next

**Q: 如何启用暗色模式？**
A: 前端使用 TailwindCSS 的暗色模式支持，需要在配置中启用并添加切换逻辑。

### 部署与性能

**Q: 推荐的服务器配置？**
A: 最低配置：
- CPU: 1 核
- 内存: 2GB
- 存储: 20GB
- 带宽: 1Mbps

推荐配置（500+ 用户）：
- CPU: 2 核
- 内存: 4GB
- 存储: 50GB SSD
- 带宽: 5Mbps

**Q: 如何提升数据库性能？**
A:
1. 为常用查询字段添加索引
2. 使用 Redis 缓存热点数据
3. 启用查询缓存
4. 定期优化数据库表
5. 实施读写分离（大规模部署）

**Q: 支持负载均衡吗？**
A: 后端是无状态的（使用 JWT），可以轻松实现负载均衡。需要：
1. 配置 Nginx 或其他负载均衡器
2. 共享会话存储（Redis）
3. 确保所有实例使用相同的 JWT_SECRET

**Q: 如何备份数据？**
A:
- **数据库备份**：
  ```bash
  mysqldump -u root -p mynotes > backup_$(date +%Y%m%d).sql
  ```
- **文件备份**：备份腾讯云 COS 存储桶
- **定期备份**：使用 cron 定时任务

**Q: 如何迁移到生产环境？**
A:
1. 修改 `NODE_ENV=production`
2. 使用 PM2 管理进程：`pm2 start npm --name "mynotes-api" -- start`
3. 配置 Nginx 反向代理
4. 启用 HTTPS（使用 Let's Encrypt）
5. 设置防火墙规则
6. 配置域名 DNS

### 安全相关

**Q: 如何防止 SQL 注入？**
A: Sequelize ORM 自动处理参数化查询，有效防止 SQL 注入。避免使用原始 SQL 查询。

**Q: 如何防止 XSS 攻击？**
A:
1. 前端使用 React，自动转义输出
2. 富文本内容使用 DOMPurify 清理
3. 设置 CSP（Content Security Policy）头

**Q: 密码是如何存储的？**
A: 使用 bcryptjs 进行哈希加密，带有盐值，无法逆向解密。

**Q: 如何限制 API 请求频率？**
A: 可以使用 `express-rate-limit` 中间件限制请求频率：
```javascript
const rateLimit = require('express-rate-limit');
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 分钟
  max: 100 // 限制 100 次请求
});
app.use('/api/', limiter);
```

**Q: 如何启用 HTTPS？**
A:
1. 获取 SSL 证书（Let's Encrypt 免费）
2. 配置 Nginx：
   ```nginx
   server {
     listen 443 ssl;
     ssl_certificate /path/to/cert.pem;
     ssl_certificate_key /path/to/key.pem;
     # ...其他配置
   }
   ```
3. 强制 HTTPS 重定向

### 故障恢复

**Q: 忘记管理员密码怎么办？**
A: 直接在数据库中重置：
```sql
-- 密码将被重置为 "newpassword123"
UPDATE users
SET password = '$2a$10$examplehash...'
WHERE email = 'admin@mynotes.com';
```
然后使用新密码登录，或运行 `npm run init-db` 重置为默认密码。

**Q: 数据库表损坏如何修复？**
A:
```sql
REPAIR TABLE notes;
CHECK TABLE notes;
```

**Q: 如何清空所有数据重新开始？**
A:
```bash
cd backend
npm run init-db  # 会删除所有表并重新创建
```
注意：这会清空所有数据！

---

## 贡献指南

欢迎为 MyNotes 项目做出贡献！

### 如何贡献

1. **Fork 项目**
2. **创建功能分支**：`git checkout -b feature/AmazingFeature`
3. **提交更改**：`git commit -m 'feat: Add some AmazingFeature'`
4. **推送分支**：`git push origin feature/AmazingFeature`
5. **创建 Pull Request**

### 贡献类型

- 报告 Bug
- 提出新功能建议
- 编写文档
- 提交代码修复
- 优化性能
- 翻译文档

### 代码审查

所有 Pull Request 都需要经过代码审查。请确保：
- 代码符合项目规范
- 添加必要的测试
- 更新相关文档
- 通过所有 CI 检查

---

## 许可证

MIT

---

## 致谢

- [React](https://reactjs.org/) - 前端框架
- [TipTap](https://tiptap.dev/) - 富文本编辑器
- [Express](https://expressjs.com/) - 后端框架
- [Sequelize](https://sequelize.org/) - ORM
- [TailwindCSS](https://tailwindcss.com/) - CSS 框架
- [腾讯云 COS](https://cloud.tencent.com/product/cos) - 对象存储

---

## 联系方式

- 项目主页：[GitHub Repository URL]
- 问题反馈：[Issues URL]
- 邮箱：[your-email@example.com]

---

**最后更新**: 2026-01-16
