# MyNotes Frontend

React + TypeScript + Vite 前端应用

## 技术栈

- **React 19** - UI 框架
- **TypeScript** - 类型安全
- **Vite** - 构建工具
- **TailwindCSS** - 样式框架
- **TipTap** - 富文本编辑器
- **React Router** - 路由管理

## 快速开始

### 前置要求

- Node.js 16.x 或更高版本
- npm 或 yarn

### 安装依赖

```bash
npm install
```

### 配置环境变量

创建 `.env` 文件：

```env
VITE_API_BASE_URL=http://localhost:3000/api
```

### 开发模式

```bash
npm run dev
```

应用将在 `http://localhost:5173` 启动

### 生产构建

```bash
npm run build
```

构建产物将输出到 `dist` 目录

### 预览生产构建

```bash
npm run preview
```

## 项目结构

```
frontend/
├── components/          # 可复用组件
│   ├── editor/         # 富文本编辑器组件
│   │   ├── TipTapEditor.tsx      # 主编辑器组件
│   │   ├── EditorToolbar.tsx     # 编辑器工具栏
│   │   ├── UploadButton.tsx      # 文件上传按钮
│   │   ├── SlashCommands.tsx     # 斜杠命令扩展
│   │   ├── CommandsList.tsx      # 命令菜单列表
│   │   └── editor.css            # 编辑器样式
│   └── common/         # 通用组件
├── views/              # 页面视图
│   ├── LoginView.tsx          # 登录页面
│   ├── RegisterView.tsx       # 注册页面
│   ├── NoteListView.tsx       # 笔记列表
│   ├── NoteDetailView.tsx     # 笔记详情
│   ├── NoteEditorView.tsx     # 笔记编辑
│   ├── CategoryView.tsx       # 分类浏览
│   ├── CollectionView.tsx     # 收藏夹
│   ├── ProfileView.tsx        # 个人资料
│   ├── AdminCategoriesView.tsx # 分类管理
│   └── AdminUsersView.tsx     # 用户管理
├── services/           # API 服务层
│   └── api.ts         # API 接口定义
├── utils/              # 工具函数
│   └── editorHelpers.ts # 编辑器辅助函数
├── public/             # 静态资源
├── types.ts            # TypeScript 类型定义
├── App.tsx             # 根组件
├── Sidebar.tsx         # 侧边栏组件
├── index.tsx           # 应用入口
├── vite.config.ts      # Vite 配置
├── tsconfig.json       # TypeScript 配置
└── package.json        # 项目依赖
```

## 主要功能

### 富文本编辑器

基于 TipTap 的功能强大的富文本编辑器：

**核心特性**：
- 所见即所得编辑
- Markdown 快捷输入
- 斜杠命令（/）菜单
- 拖拽/粘贴上传
- 图片和附件支持
- 代码高亮

**快捷键**：
- `Ctrl/Cmd + B` - 粗体
- `Ctrl/Cmd + I` - 斜体
- `Ctrl/Cmd + U` - 下划线
- `Ctrl/Cmd + Shift + S` - 删除线
- `Ctrl/Cmd + E` - 行内代码
- `Ctrl/Cmd + Z` - 撤销
- `Ctrl/Cmd + Shift + Z` - 重做

**Markdown 语法**：
- `#` + 空格 → H1 标题
- `##` + 空格 → H2 标题
- `**文本**` → 粗体
- `*文本*` → 斜体
- `-` + 空格 → 无序列表
- `1.` + 空格 → 有序列表
- `[ ]` → 待办事项
- ` ``` ` → 代码块
- `>` + 空格 → 引用

**斜杠命令**：
输入 `/` 弹出菜单，可快速插入：
- 标题（h1-h6）
- 列表（有序、无序、待办）
- 引用块
- 代码块
- 表格
- 分隔线
- 图片
- 附件

### 页面路由

- `/` - 首页/笔记列表
- `/login` - 登录
- `/register` - 注册
- `/notes/:id` - 笔记详情
- `/notes/new` - 创建笔记
- `/notes/:id/edit` - 编辑笔记
- `/categories/:id` - 分类浏览
- `/collections` - 我的收藏
- `/profile` - 个人资料
- `/admin/categories` - 分类管理（管理员）
- `/admin/users` - 用户管理（管理员）

### 状态管理

使用 React Context API 管理全局状态：

- **AuthContext** - 用户认证状态
- **ThemeContext** - 主题配置（如需要）
- **NotificationContext** - 通知消息

### API 调用

所有 API 调用统一在 `services/api.ts` 中定义：

```typescript
// 示例：获取笔记列表
const notes = await api.getNotes();

// 示例：创建笔记
const newNote = await api.createNote({
  title: '标题',
  content: '内容',
  categoryId: 1
});
```

## 开发指南

### 添加新页面

1. 在 `views/` 目录创建新组件
2. 在 `App.tsx` 中添加路由
3. 在 `Sidebar.tsx` 中添加导航链接（如需要）

### 添加新组件

1. 在 `components/` 目录创建组件
2. 使用 TypeScript 定义 Props 类型
3. 导出组件供其他地方使用

### 样式开发

使用 TailwindCSS 工具类：

```tsx
<div className="flex items-center justify-between p-4 bg-white rounded-lg shadow">
  <h1 className="text-2xl font-bold text-gray-900">标题</h1>
  <button className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600">
    按钮
  </button>
</div>
```

### TypeScript 类型

在 `types.ts` 中定义共享类型：

```typescript
export interface Note {
  id: number;
  title: string;
  content: string;
  categoryId: number;
  authorId: number;
  status: 'draft' | 'published' | 'archived';
  visibility: 'Public' | 'User' | 'Admin' | 'SuperAdmin';
  createdAt: string;
  updatedAt: string;
}
```

## 环境变量

| 变量名 | 说明 | 默认值 |
|--------|------|--------|
| `VITE_API_BASE_URL` | 后端 API 地址 | `http://localhost:3000/api` |

## 构建与部署

### 开发环境

```bash
npm run dev
```

### 生产构建

```bash
npm run build
```

### 部署到静态服务器

1. 构建项目：`npm run build`
2. 将 `dist` 目录上传到服务器
3. 配置服务器（Nginx 示例）：

```nginx
server {
  listen 80;
  server_name your-domain.com;

  root /path/to/dist;
  index index.html;

  location / {
    try_files $uri $uri/ /index.html;
  }

  # API 代理（可选）
  location /api {
    proxy_pass http://localhost:3000/api;
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
  }
}
```

### 环境变量配置

生产环境需要修改 `.env`：

```env
VITE_API_BASE_URL=https://api.your-domain.com/api
```

## 调试

### React DevTools

安装浏览器扩展以调试 React 组件：
- [Chrome](https://chrome.google.com/webstore/detail/react-developer-tools/fmkadmapgofadopljbjfkapdkoienihi)
- [Firefox](https://addons.mozilla.org/en-US/firefox/addon/react-devtools/)

### 查看网络请求

1. 打开浏览器开发者工具
2. 切换到 Network 面板
3. 查看 API 请求和响应

### Console 调试

```typescript
console.log('调试信息:', data);
console.table(array); // 表格形式显示数组
console.error('错误:', error);
```

## 常见问题

### Q: Vite 启动失败

A: 尝试以下步骤：
1. 删除 `node_modules` 和 `package-lock.json`
2. 重新运行 `npm install`
3. 检查 Node.js 版本是否 >= 16

### Q: API 请求 CORS 错误

A: 确保后端 `.env` 中的 `CORS_ORIGIN` 包含前端地址（如 `http://localhost:5173`）

### Q: 样式不生效

A:
1. 检查 TailwindCSS 配置
2. 确保类名拼写正确
3. 清除浏览器缓存

### Q: TypeScript 类型错误

A: 运行 `npm run type-check` 检查类型错误

## 性能优化

### 代码分割

```typescript
import { lazy } from 'react';

const NoteDetail = lazy(() => import('./views/NoteDetailView'));
```

### 图片优化

- 使用 WebP 格式
- 懒加载图片
- 压缩图片

### 打包优化

Vite 已内置优化，包括：
- Tree shaking
- 代码压缩
- CSS 提取
- 缓存优化

## 贡献

欢迎提交 Pull Request！

请遵循以下规范：
- 使用 TypeScript
- 遵循 ESLint 规则
- 添加必要的注释
- 更新相关文档

## 许可证

MIT

## 相关链接

- [React 文档](https://reactjs.org/)
- [Vite 文档](https://vitejs.dev/)
- [TipTap 文档](https://tiptap.dev/)
- [TailwindCSS 文档](https://tailwindcss.com/)
