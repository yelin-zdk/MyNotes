
import { Note, User, CollectionItem, Message } from './types';

export const MOCK_USERS: User[] = [
  {
    id: 'u1',
    username: 'root',
    password: 'admin123',
    nickname: '管理员 (Root)',
    email: 'admin@notespace.com',
    avatar: 'https://lh3.googleusercontent.com/aida-public/AB6AXuAxnr810y6X_umAbhkGo3lN7xZAXcFkxaIx1DAfdjyIK6_QJzTlP7gPZOF5LWzb8MoewMlZ4334KPATS2V5wJPuQEifszIebNSxHITAaZOvy3WHT6ATn86QDkuf6B5m8_MCvZLeRSYehO6oUWmCZDaijRrhv6eF7BqSjOhTxhTjvPcvrQJxU4UH2myiKn_RJ-0x75IUHyDZCRTdnVdEtAbiq6TAjosgbq9zFb99hfZfReEKMxNrTqpLrZpxJ8veNMvJmXEpoFekmLeI',
    role: 'SuperAdmin',
    status: 'Active',
    createdAt: '2023-01-01'
  },
  {
    id: 'u2',
    username: 'editor',
    password: 'editor123',
    nickname: '技术编辑',
    email: 'editor@notespace.com',
    avatar: 'https://images.unsplash.com/photo-1599566150163-29194dcaad36?auto=format&fit=crop&q=80&w=150&h=150',
    role: 'Admin',
    status: 'Active',
    createdAt: '2023-05-12'
  },
  {
    id: 'u3',
    username: 'reader',
    password: 'user123',
    nickname: '普通读者',
    email: 'reader@gmail.com',
    avatar: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?auto=format&fit=crop&q=80&w=150&h=150',
    role: 'User',
    status: 'Active',
    createdAt: '2023-11-20'
  }
];

export const currentUser: User = MOCK_USERS[0];

export const MOCK_MESSAGES: Message[] = [
  {
    id: 'm1',
    name: '张三',
    email: 'zhangsan@example.com',
    content: '博主你好，非常喜欢你关于 React Hooks 的分享，期待更多关于架构的文章！',
    date: '2023-12-01 14:20',
    isRead: false
  },
  {
    id: 'm2',
    name: '李四',
    email: 'lisi@test.com',
    content: '请问博客的源码可以分享吗？',
    date: '2023-11-28 09:15',
    isRead: true
  },
  {
    id: 'm3',
    name: 'TechSeeker',
    email: 'tech@seeker.io',
    content: '在 CSS Grid 教程中发现了一个小小的拼写错误，在第三段。',
    date: '2023-11-25 18:40',
    isRead: false
  }
];

export const MOCK_NOTES: Note[] = [
  {
    id: '1',
    title: '深入理解 React Hooks 的闭包陷阱',
    excerpt: '在 React 开发中，Hooks 的闭包陷阱是一个常见且容易被忽视的问题。特别是当我们在 useEffect 或 useCallback 中使用状态时，如果依赖项数组设置不当，往往会获取到旧的状态值。',
    content: `在 React 开发中，Hooks 的闭包陷阱是一个常见且容易被忽视的问题。特别是当我们在 useEffect 或 useCallback 中使用状态时，如果依赖项数组设置不当，往往会获取到旧的状态值。...`,
    date: '2023-10-24',
    readTime: '8 min read',
    status: 'Published',
    category: 'Hooks',
    featured: true,
    tags: ['React', 'Hooks', 'Closure'],
    visibility: 'Public'
  },
  {
    id: '2',
    title: '深入理解 React Fiber 架构',
    excerpt: 'React Fiber 是 React 16 中引入的新的协调引擎。它的主要目标是提高对动画、布局和手势等领域的适用性。',
    content: 'React Fiber 是 React 16 中引入的新的协调引擎...',
    date: '2023-10-24',
    readTime: '15 min read',
    status: 'Published',
    category: 'Fiber',
    tags: ['React', 'Fiber', 'Architecture'],
    visibility: 'Admin'
  },
  {
    id: '3',
    title: 'CSS Grid 布局完全指南：从入门到精通',
    excerpt: 'Grid 布局是 CSS 中最强大的布局系统。与 Flexbox 不同，Grid 是二维布局系统，可以同时处理行和列。',
    content: 'Grid 布局是 CSS 中最强大的布局系统...',
    date: '2023-10-20',
    readTime: '8 min read',
    status: 'Draft',
    category: 'Grid',
    tags: ['CSS', 'Grid', 'Layout'],
    visibility: 'Public'
  },
  {
    id: '4',
    title: 'Web Vitals 优化实战指南',
    excerpt: 'LCP, FID, CLS... 这些指标究竟意味着什么？如何在实际项目中进行测量和优化？',
    content: 'Web Vitals...',
    date: '2023-10-12',
    readTime: '10 min read',
    status: 'Published',
    category: 'Web Vitals',
    tags: ['Performance', 'Web Vitals', 'Optimization'],
    visibility: 'User'
  }
];

export const MOCK_COLLECTIONS: CollectionItem[] = [
  {
    id: 'c1',
    title: 'Tailwind CSS Components Library',
    description: 'A huge list of open-source Tailwind CSS components for faster development.',
    url: 'https://tailwindui.com',
    category: 'Tailwind',
    type: 'tool',
    dateAdded: '2023-11-01',
    icon: 'category',
    visibility: 'Public'
  },
  {
    id: 'c2',
    title: 'Modern JavaScript Deep Dive',
    description: 'A comprehensive video series covering modern ES6+ features and best practices.',
    url: 'https://youtube.com',
    category: 'JavaScript',
    type: 'video',
    dateAdded: '2023-10-28',
    icon: 'play_circle',
    visibility: 'User'
  }
];
