
import React, { useState, useCallback, useMemo, useEffect } from 'react';
import { View, Note, SiteInfo, CollectionItem, CategoryLevel1, User, VisibilityLevel, SystemConfig, Message } from './types';
import { authAPI, notesAPI, categoriesAPI, collectionsAPI, messagesAPI, systemConfigAPI, usersAPI, getToken, removeToken } from './services/api';
import { guestProfile } from './guestConfig';
import Sidebar from './components/Sidebar';
import Footer from './components/Footer';
import HomeView from './views/HomeView';
import RecentUpdatesView from './views/RecentUpdatesView';
import PostDetailView from './views/PostDetailView';
import AdminDashboardView from './views/AdminDashboardView';
import AdminEditorView from './views/AdminEditorView';
import AboutView from './views/AboutView';
import ContactView from './views/ContactView';
import LoginModal from './components/LoginModal';
import AdminInfoEditorView from './views/AdminInfoEditorView';
import HandbookView from './views/HandbookView';
import RecentCollectionsView from './views/RecentCollectionsView';
import AdminCollectionsView from './views/AdminCollectionsView';
import AdminCollectionEditorView from './views/AdminCollectionEditorView';
import AdminCategoriesView from './views/AdminCategoriesView';
import AdminDraftsView from './views/AdminDraftsView';
import AdminProfileManagerView from './views/AdminProfileManagerView';
import AdminUserManagementView from './views/AdminUserManagementView';
import AdminMessagesView from './views/AdminMessagesView';

// Constants
const ROLE_WEIGHT: Record<string, number> = {
  'Public': 0,
  'Guest': 1,
  'User': 2,
  'Admin': 3,
  'SuperAdmin': 4
};

const VISIBILITY_LEVELS: VisibilityLevel[] = ['Public', 'Guest', 'User', 'Admin', 'SuperAdmin'];

const ADMIN_VIEWS = [
  View.ADMIN_DASHBOARD,
  View.ADMIN_EDITOR,
  View.ADMIN_COLLECTIONS,
  View.ADMIN_COLLECTION_EDITOR,
  View.ADMIN_DRAFTS
];

const SUPER_ADMIN_VIEWS = [
  View.ADMIN_CATEGORIES,
  View.ADMIN_INFO_EDITOR,
  View.ADMIN_PROFILE_MANAGER,
  View.ADMIN_USERS,
  View.ADMIN_MESSAGES
];

// Helper functions
function mapUserStatus(status: string): string {
  switch (status) {
    case 'active':
      return 'Active';
    case 'inactive':
      return 'Inactive';
    default:
      return 'Banned';
  }
}

function formatNoteFromAPI(note: any): Note {
  return {
    id: note.id.toString(),
    title: note.title,
    excerpt: note.excerpt || '',
    content: note.content || '', // 列表 API 不返回 content，使用空字符串作为默认值
    date: new Date(note.createdAt).toISOString().split('T')[0],
    readTime: '5 min read',
    status: note.status,
    category: note.category?.name || '',
    visibility: note.visibility || 'Public',
    coverImage: note.coverImage,
    attachments: note.attachments || []
  };
}

const App: React.FC = () => {
  const [currentView, setCurrentView] = useState<View>(View.HOME);
  const [previousView, setPreviousView] = useState<View>(View.HOME);
  const [selectedNoteId, setSelectedNoteId] = useState<string | null>(null);
  const [selectedCollectionId, setSelectedCollectionId] = useState<string | null>(null);

  // 使用空数组初始化，然后从 API 加载数据
  const [notes, setNotes] = useState<Note[]>([]);
  const [collections, setCollections] = useState<CollectionItem[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [messages, setMessages] = useState<Message[]>([]);
  const [noteCategories, setNoteCategories] = useState<CategoryLevel1[]>([]);
  const [collectionCategories, setCollectionCategories] = useState<CategoryLevel1[]>([]);

  // 笔记分页和缓存状态
  const [displayedNotes, setDisplayedNotes] = useState<Note[]>([]); // 当前显示的笔记
  const [cachedNotes, setCachedNotes] = useState<Note[]>([]); // 预缓存的笔记
  const [currentPage, setCurrentPage] = useState(1); // 当前页码
  const [hasMoreNotes, setHasMoreNotes] = useState(true); // 是否还有更多笔记
  const [isLoadingNotes, setIsLoadingNotes] = useState(false); // 是否正在加载
  const PAGE_SIZE = 10; // 每页显示10条

  const [isDarkMode, setIsDarkMode] = useState(false);
  const [loggedInUser, setLoggedInUser] = useState<User | null>(null);
  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);

  // 笔记详情和权限控制
  const [detailNote, setDetailNote] = useState<Note | null>(null);
  const [noteAccessError, setNoteAccessError] = useState<string | null>(null);

  // 使用静态导入的访客配置,无需从 API 加载
  const [systemConfig, setSystemConfig] = useState<SystemConfig>({
    guestProfile
  });

  const unreadMessagesCount = useMemo(() => messages.filter(m => !m.isRead).length, [messages]);

  // 刷新笔记数据 - 初始化加载
  const refreshNotes = useCallback(async () => {
    try {
      setIsLoadingNotes(true);
      // 首次加载：获取前10条显示 + 10条缓存 = 20条
      const notesResponse = await notesAPI.getAllNotes({ limit: 20, page: 1 });
      if (notesResponse.notes) {
        const formattedNotes = notesResponse.notes.map(formatNoteFromAPI);
        setDisplayedNotes(formattedNotes.slice(0, PAGE_SIZE)); // 前10条显示
        setCachedNotes(formattedNotes.slice(PAGE_SIZE, PAGE_SIZE * 2)); // 后10条缓存
        setNotes(formattedNotes); // 保留完整列表用于其他功能
        setCurrentPage(1);
        setHasMoreNotes(notesResponse.pagination.total > 20);
      }
    } catch (error) {
      console.error('Failed to refresh notes:', error);
    } finally {
      setIsLoadingNotes(false);
    }
  }, []);

  // 加载更多笔记 - 滚动加载
  const loadMoreNotes = useCallback(async () => {
    if (isLoadingNotes || !hasMoreNotes) return;

    try {
      setIsLoadingNotes(true);

      // 1. 将缓存的10条添加到显示列表
      setDisplayedNotes(prev => [...prev, ...cachedNotes]);

      // 2. 获取下一批10条作为新的缓存
      const nextPage = currentPage + 2; // 因为已经加载了当前页和缓存页
      const notesResponse = await notesAPI.getAllNotes({ limit: PAGE_SIZE, page: nextPage });

      if (notesResponse.notes && notesResponse.notes.length > 0) {
        const formattedNotes = notesResponse.notes.map(formatNoteFromAPI);
        setCachedNotes(formattedNotes);
        setNotes(prev => [...prev, ...formattedNotes]);
        setCurrentPage(prev => prev + 1);

        // 检查是否还有更多数据
        const totalLoaded = displayedNotes.length + cachedNotes.length + formattedNotes.length;
        setHasMoreNotes(totalLoaded < notesResponse.pagination.total);
      } else {
        // 没有更多数据了
        setCachedNotes([]);
        setHasMoreNotes(false);
      }
    } catch (error) {
      console.error('Failed to load more notes:', error);
    } finally {
      setIsLoadingNotes(false);
    }
  }, [cachedNotes, currentPage, displayedNotes.length, hasMoreNotes, isLoadingNotes]);

  // 获取单个笔记详情(用于分享链接访问)
  const fetchNoteById = useCallback(async (noteId: string) => {
    try {
      setNoteAccessError(null);
      setDetailNote(null);

      const response = await notesAPI.getNoteById(parseInt(noteId));
      if (response.note) {
        const formattedNote = formatNoteFromAPI(response.note);
        setDetailNote(formattedNote);
      }
    } catch (error: any) {
      console.error('Failed to fetch note:', error);
      if (error.message?.includes('permission') || error.message?.includes('403')) {
        setNoteAccessError('您的权限不足,无法查看此笔记。请登录或联系管理员获取访问权限。');
      } else if (error.message?.includes('404') || error.message?.includes('not found')) {
        setNoteAccessError('笔记不存在或已被删除。');
      } else {
        setNoteAccessError('加载笔记失败,请稍后重试。');
      }
    }
  }, []);

  // 刷新收藏数据
  const refreshCollections = useCallback(async () => {
    try {
      // 修改：添加合理的分页大小，与笔记保持一致
      const collectionsResponse = await collectionsAPI.getAllCollections({ limit: 100, page: 1 });
      if (collectionsResponse.collections) {
        const formattedCollections = collectionsResponse.collections.map((col: any) => ({
          id: col.id.toString(),
          title: col.title || col.name,
          description: col.description || '',
          url: col.url || '',
          category: col.category?.name || '',
          date: new Date(col.createdAt).toISOString().split('T')[0],
          status: col.status,
          visibility: col.visibility || 'Public',
          type: col.type || 'link',
          icon: col.icon,
          attachments: col.attachments || []
        }));
        setCollections(formattedCollections);
      }
    } catch (error) {
      console.error('Failed to refresh collections:', error);
    }
  }, []);

  // 删除笔记
  const handleDeleteNote = useCallback(async (id: string) => {
    if (!window.confirm('确定要删除这篇笔记吗？此操作无法撤销。')) {
      return;
    }
    try {
      await notesAPI.deleteNote(parseInt(id));
      await refreshNotes();
      alert('笔记删除成功！');
    } catch (error) {
      console.error('Failed to delete note:', error);
      alert('删除笔记失败，请重试。');
    }
  }, [refreshNotes]);

  // 删除收藏
  const handleDeleteCollection = useCallback(async (id: string) => {
    if (!window.confirm('确定要删除这个收藏吗？此操作无法撤销。')) {
      return;
    }
    try {
      await collectionsAPI.deleteCollection(parseInt(id));
      await refreshCollections();
      alert('收藏删除成功！');
    } catch (error) {
      console.error('Failed to delete collection:', error);
      alert('删除收藏失败，请重试。');
    }
  }, [refreshCollections]);

  // 检查并恢复登录状态（页面刷新时）
  useEffect(() => {
    const restoreLoginState = async () => {
      const token = getToken();
      console.log('[Auth] Checking for existing token:', token ? 'Token found' : 'No token');

      if (token) {
        try {
          console.log('[Auth] Attempting to restore login state...');
          // 如果有 token，尝试获取当前用户信息
          const response = await authAPI.getCurrentUser();
          console.log('[Auth] getCurrentUser response:', response);

          if (response.user) {
            // 安全处理 createdAt 字段
            let createdAt = new Date().toISOString().split('T')[0]; // 默认使用当前日期
            try {
              if (response.user.createdAt) {
                const date = new Date(response.user.createdAt);
                if (!isNaN(date.getTime())) {
                  createdAt = date.toISOString().split('T')[0];
                }
              }
            } catch (e) {
              console.warn('[Auth] Invalid createdAt, using current date');
            }

            const user = {
              id: response.user.id.toString(),
              username: response.user.username,
              email: response.user.email,
              role: response.user.role,
              avatar: response.user.avatar,
              nickname: response.user.username,
              status: 'Active',
              createdAt,
              password: ''
            };
            console.log('[Auth] Login state restored successfully:', user.username, user.role);
            setLoggedInUser(user);
          }
        } catch (error) {
          console.error('[Auth] Failed to restore login state:', error);
          // Token 无效，清除它
          console.log('[Auth] Removing invalid token');
          removeToken();
        }
      }
    };

    restoreLoginState();
  }, []); // 只在组件挂载时执行一次

  // 从后端 API 加载数据
  useEffect(() => {
    const loadData = async () => {
      try {
        // 加载笔记
        await refreshNotes();

        // 加载笔记分类
        const noteCategoriesResponse = await categoriesAPI.getAllCategories(false, 'note');
        if (noteCategoriesResponse.categories) {
          setNoteCategories(noteCategoriesResponse.categories);
        }

        // 加载收藏分类
        const collectionCategoriesResponse = await categoriesAPI.getAllCategories(false, 'collection');
        if (collectionCategoriesResponse.categories) {
          setCollectionCategories(collectionCategoriesResponse.categories);
        }

        // 加载收藏
        await refreshCollections();

        // 加载留言 (仅管理员)
        if (loggedInUser && (loggedInUser.role === 'Admin' || loggedInUser.role === 'SuperAdmin')) {
          try {
            const messagesResponse = await messagesAPI.getContactMessages();
            if (messagesResponse.messages) {
              const formattedMessages = messagesResponse.messages.map((msg: any) => ({
                id: msg.id.toString(),
                name: msg.name,
                email: msg.email,
                content: msg.content,
                date: new Date(msg.createdAt).toISOString().replace('T', ' ').substr(0, 16),
                isRead: msg.isRead || false
              }));
              setMessages(formattedMessages);
            }
          } catch (error) {
            console.log('Failed to load messages (admin only):', error);
          }
        }

        // 加载站点信息配置
        try {
          const siteInfoResponse = await systemConfigAPI.getConfigByKey('siteInfo');
          if (siteInfoResponse.config && siteInfoResponse.config.configValue) {
            const loadedSiteInfo = JSON.parse(siteInfoResponse.config.configValue);
            setSiteInfo(loadedSiteInfo);
          }
        } catch (error) {
          console.log('No site info config found, using default');
        }

        // 加载访客形象配置
        try {
          console.log('[GuestProfile] Loading guest profile configuration...');
          const guestProfileResponse = await systemConfigAPI.getConfigByKey('guestProfile');
          console.log('[GuestProfile] Response:', guestProfileResponse);

          if (guestProfileResponse.config && guestProfileResponse.config.configValue) {
            const loadedGuestProfile = JSON.parse(guestProfileResponse.config.configValue);
            console.log('[GuestProfile] Loaded profile:', loadedGuestProfile);
            setSystemConfig(prev => ({
              ...prev,
              guestProfile: loadedGuestProfile
            }));
            console.log('[GuestProfile] Guest profile updated successfully');
          } else {
            console.log('[GuestProfile] No config data in response, using default');
          }
        } catch (error) {
          console.error('[GuestProfile] Failed to load guest profile:', error);
          console.log('[GuestProfile] Using default guest profile from guestConfig.ts');
        }
      } catch (error) {
        console.error('Failed to load data:', error);
      }
    };

    loadData();
  }, [refreshNotes, refreshCollections]);

  // Load users only for SuperAdmin
  useEffect(() => {
    const loadUsers = async () => {
      if (loggedInUser?.role === 'SuperAdmin') {
        try {
          const usersResponse = await usersAPI.getAllUsers();
          if (usersResponse.users) {
            const formattedUsers = usersResponse.users.map((user: any) => ({
              id: user.id.toString(),
              username: user.username,
              email: user.email,
              role: user.role,
              avatar: user.avatar,
              nickname: user.username,
              status: mapUserStatus(user.status),
              createdAt: new Date(user.createdAt).toISOString().split('T')[0],
              password: ''
            }));
            setUsers(formattedUsers);
          }
        } catch (error) {
          console.error('Failed to load users:', error);
        }
      }
    };

    loadUsers();
  }, [loggedInUser]);

  const getEffectiveVisibility = useCallback((itemCategory: string, itemVisibility: VisibilityLevel, categories: CategoryLevel1[]): VisibilityLevel => {
    let maxWeight = ROLE_WEIGHT[itemVisibility];
    for (const l1 of categories) {
      if (l1.name === itemCategory) {
        maxWeight = Math.max(maxWeight, ROLE_WEIGHT[l1.visibility]);
        break;
      }
      for (const l2 of l1.children) {
        if (l2.name === itemCategory) {
          maxWeight = Math.max(maxWeight, ROLE_WEIGHT[l1.visibility], ROLE_WEIGHT[l2.visibility]);
          break;
        }
        for (const l3 of l2.children) {
          if (l3.name === itemCategory) {
            maxWeight = Math.max(maxWeight, ROLE_WEIGHT[l1.visibility], ROLE_WEIGHT[l2.visibility], ROLE_WEIGHT[l3.visibility]);
            break;
          }
        }
      }
    }
    const levels: VisibilityLevel[] = ['Public', 'Guest', 'User', 'Admin', 'SuperAdmin'];
    return levels[maxWeight] as VisibilityLevel;
  }, []);

  const canSee = useCallback((visibility: VisibilityLevel) => {
    const userRole = loggedInUser?.role || 'Guest';
    return ROLE_WEIGHT[userRole] >= ROLE_WEIGHT[visibility];
  }, [loggedInUser]);

  // Public Profile & Site Info
  const publicProfile = useMemo(() => ({
    nickname: 'Lin',
    avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&q=80&w=150&h=150',
    email: 'lin@notespace.com',
    bio: '一位专注于前端开发、设计系统 and 用户体验的工程师。'
  }), []);

  const [siteInfo, setSiteInfo] = useState<SiteInfo>({
    about: {
      title: "你好，我是 " + publicProfile.nickname,
      subtitle: publicProfile.bio || "",
      content: "我目前在一家领先的科技公司工作，致力于构建高性能、可扩展的 Web 应用程序。",
      avatar: publicProfile.avatar,
      skills: ['React', 'TypeScript', 'Next.js', 'Tailwind CSS'],
      hobbies: ['摄影', '开源', '数字游民']
    },
    contact: {
      title: "联系我",
      subtitle: "如果你有任何问题，欢迎通过以下方式与我联系。",
      email: publicProfile.email,
      github: "@username",
      social: "Stay Connected"
    }
  });

  const handleSendMessage = useCallback(async (msg: { name: string, email: string, content: string }) => {
    try {
      // Save to database
      await messagesAPI.sendContactMessage(msg.name, msg.email, msg.content);

      // Update local state
      const newMessage: Message = {
        id: Math.random().toString(36).substr(2, 9),
        name: msg.name,
        email: msg.email,
        content: msg.content,
        date: new Date().toISOString().replace('T', ' ').substr(0, 16),
        isRead: false
      };
      setMessages(prev => [newMessage, ...prev]);
    } catch (error) {
      console.error('Failed to send message:', error);
      alert('留言发送失败：' + (error instanceof Error ? error.message : '未知错误'));
    }
  }, []);

  // Filtering Notes and Collections based on user role and hierarchy
  const filteredNotes = useMemo(() => {
    return notes.filter(n => {
      // Only show published notes in public views
      // Drafts are only visible in admin draft view
      if (n.status !== 'published') return false;

      const effVis = getEffectiveVisibility(n.category, n.visibility, noteCategories);
      return canSee(effVis);
    });
  }, [notes, loggedInUser, noteCategories, getEffectiveVisibility, canSee]);

  const filteredCollections = useMemo(() => {
    return collections.filter(c => {
      // Only show published collections in public views
      // Drafts are only visible in admin draft view
      if (c.status !== 'published') return false;

      const effVis = getEffectiveVisibility(c.category, c.visibility, collectionCategories);
      return canSee(effVis);
    });
  }, [collections, loggedInUser, collectionCategories, getEffectiveVisibility, canSee]);

  const getVisibleCategories = useCallback((cats: CategoryLevel1[]) => {
    return cats
      .filter(l1 => canSee(l1.visibility))
      .map(l1 => ({
        ...l1,
        children: l1.children
          .filter(l2 => canSee(l2.visibility))
          .map(l2 => ({
            ...l2,
            children: l2.children.filter(l3 => canSee(l3.visibility))
          }))
      }));
  }, [canSee]);

  const visibleNoteCategories = useMemo(() => getVisibleCategories(noteCategories), [noteCategories, getVisibleCategories]);
  const visibleCollectionCategories = useMemo(() => getVisibleCategories(collectionCategories), [collectionCategories, getVisibleCategories]);

  // Navigation Logic with Protection
  const navigateTo = useCallback((view: View, id?: string) => {
    const userRole = loggedInUser?.role || 'Guest';

    if (ADMIN_VIEWS.includes(view) && ROLE_WEIGHT[userRole] < ROLE_WEIGHT['Admin']) {
      setIsLoginModalOpen(true);
      return;
    }
    if (SUPER_ADMIN_VIEWS.includes(view) && ROLE_WEIGHT[userRole] < ROLE_WEIGHT['SuperAdmin']) {
      setIsLoginModalOpen(true);
      return;
    }

    // Detail View - 获取笔记详情并检查权限
    // Fetch full note data when navigating to detail or editor view
    if ((view === View.DETAIL || view === View.ADMIN_EDITOR) && id) {
       fetchNoteById(id);
    } else if (view === View.ADMIN_EDITOR && !id) {
       // 新建笔记时，清除之前的 detailNote，确保打开空笔记
       setDetailNote(null);
    }

    // Record previous view when navigating to detail view or editor views
    if (view === View.DETAIL || view === View.ADMIN_EDITOR || view === View.ADMIN_COLLECTION_EDITOR) {
      setPreviousView(currentView);
    }

    setCurrentView(view);
    if (view === View.DETAIL || view === View.ADMIN_EDITOR) setSelectedNoteId(id || null);
    else if (view === View.ADMIN_COLLECTION_EDITOR) setSelectedCollectionId(id || null);
  }, [loggedInUser, currentView, fetchNoteById]);

  const handleLogin = async (username: string, password: string) => {
    try {
      console.log('[Auth] Attempting login for:', username);
      // 将 username 参数当作 email 使用（后端需要 email）
      const response = await authAPI.login(username, password);
      console.log('[Auth] Login response:', response);

      // 安全处理 createdAt 字段
      let createdAt = new Date().toISOString().split('T')[0]; // 默认使用当前日期
      try {
        if (response.user.createdAt) {
          const date = new Date(response.user.createdAt);
          if (!isNaN(date.getTime())) {
            createdAt = date.toISOString().split('T')[0];
          }
        }
      } catch (e) {
        console.warn('[Auth] Invalid createdAt, using current date');
      }

      // 设置登录用户信息
      const user = {
        id: response.user.id.toString(),
        username: response.user.username,
        email: response.user.email,
        role: response.user.role,
        avatar: response.user.avatar,
        nickname: response.user.username,
        status: 'Active',
        createdAt,
        password: '' // 不存储密码
      };

      console.log('[Auth] Setting logged in user:', user.username, user.role);
      console.log('[Auth] Token should be saved in localStorage');
      setLoggedInUser(user);

      setIsLoginModalOpen(false);
      return true;
    } catch (error) {
      console.error('[Auth] Login failed:', error);
      return false;
    }
  };

  const currentNote = useMemo(() => notes.find(n => n.id === selectedNoteId), [notes, selectedNoteId]);
  const currentCollection = useMemo(() => collections.find(c => c.id === selectedCollectionId), [collections, selectedCollectionId]);

  const renderView = () => {
    switch (currentView) {
      case View.HOME:
        return <HomeView
          notes={displayedNotes}
          categories={visibleNoteCategories}
          onNavigate={navigateTo}
          onLoadMore={loadMoreNotes}
          hasMore={hasMoreNotes}
          isLoading={isLoadingNotes}
          cacheCount={cachedNotes.length}
        />;
      case View.RECENT:
        return <RecentUpdatesView notes={filteredNotes} categories={visibleNoteCategories} onNavigate={navigateTo} />;
      case View.DETAIL:
        // 显示权限错误提示
        if (noteAccessError) {
          return (
            <div className="flex items-center justify-center min-h-screen bg-gradient-to-br from-red-50 to-orange-50 dark:from-gray-900 dark:to-gray-800">
              <div className="max-w-md w-full mx-4">
                <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl p-8 text-center">
                  <div className="w-16 h-16 bg-red-100 dark:bg-red-900/30 rounded-full flex items-center justify-center mx-auto mb-4">
                    <span className="material-symbols-outlined text-red-600 dark:text-red-400 text-4xl">lock</span>
                  </div>
                  <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-3">访问受限</h2>
                  <p className="text-gray-600 dark:text-gray-300 mb-6">{noteAccessError}</p>
                  <div className="flex gap-3 justify-center">
                    <button
                      onClick={() => navigateTo(previousView)}
                      className="px-6 py-2.5 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-xl hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
                    >
                      返回
                    </button>
                    {!loggedInUser && (
                      <button
                        onClick={() => setIsLoginModalOpen(true)}
                        className="px-6 py-2.5 bg-primary text-white rounded-xl hover:bg-primary-dark transition-colors"
                      >
                        登录
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          );
        }
        // 使用 detailNote 或 currentNote(兼容从列表点击进入的情况)
        const noteToDisplay = detailNote || currentNote;
        return noteToDisplay ? <PostDetailView note={noteToDisplay} onNavigate={navigateTo} allNotes={notes} categoryHierarchy={visibleNoteCategories} previousView={previousView} /> : null;
      case View.ADMIN_DASHBOARD:
        return <AdminDashboardView notes={notes} categoryHierarchy={noteCategories} onNavigate={navigateTo} onDeleteNote={handleDeleteNote} />;
      case View.ADMIN_EDITOR:
        // 如果是编辑现有笔记（有selectedNoteId），必须等待detailNote加载完成
        // 这样可以确保编辑器获得完整的content，而不是列表API返回的空content
        if (selectedNoteId && !detailNote) {
          // 正在加载现有笔记的完整内容，显示加载状态
          return (
            <div className="flex items-center justify-center min-h-screen">
              <div className="text-center">
                <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-primary mb-4"></div>
                <p className="text-text-muted">加载笔记内容中...</p>
              </div>
            </div>
          );
        }

        // 使用 detailNote（编辑现有笔记，包含完整 content）或默认空笔记（新建笔记）
        const noteToEdit = detailNote || { id: '', title: '', excerpt: '', content: '', date: new Date().toISOString().split('T')[0], readTime: '5 min read', status: 'draft', category: '', visibility: 'Public' } as Note;
        return <AdminEditorView
          note={noteToEdit}
          categoryHierarchy={visibleNoteCategories}
          onNavigate={navigateTo}
          onRefreshNotes={refreshNotes}
          previousView={previousView}
        />;
      case View.ADMIN_INFO_EDITOR:
        return <AdminInfoEditorView siteInfo={siteInfo} onUpdate={setSiteInfo} onNavigate={navigateTo} />;
      case View.ADMIN_COLLECTIONS:
        return <AdminCollectionsView collections={collections} categoryHierarchy={visibleCollectionCategories} onNavigate={navigateTo} onDeleteCollection={handleDeleteCollection} />;
      case View.ADMIN_COLLECTION_EDITOR:
        return <AdminCollectionEditorView collection={currentCollection || null} categoryHierarchy={visibleCollectionCategories} onNavigate={navigateTo} onRefreshCollections={refreshCollections} previousView={previousView} />;
      case View.ADMIN_CATEGORIES:
        return <AdminCategoriesView notes={notes} collections={collections} noteCategories={noteCategories} collectionCategories={collectionCategories} setNoteCategories={setNoteCategories} setCollectionCategories={setCollectionCategories} onNavigate={navigateTo} />;
      case View.ADMIN_DRAFTS:
        return <AdminDraftsView notes={notes} collections={collections} onNavigate={navigateTo} onDeleteNote={handleDeleteNote} onDeleteCollection={handleDeleteCollection} />;
      case View.ADMIN_PROFILE_MANAGER:
        return <AdminProfileManagerView adminProfile={loggedInUser as any} publicProfile={publicProfile as any} onUpdateAdmin={() => {}} onUpdatePublic={() => {}} />;
      case View.ADMIN_USERS:
        return <AdminUserManagementView users={users} onUpdateUsers={setUsers} systemConfig={systemConfig} onUpdateSystemConfig={setSystemConfig} />;
      case View.ADMIN_MESSAGES:
        return <AdminMessagesView messages={messages} onUpdateMessages={setMessages} onNavigate={navigateTo} />;
      case View.ABOUT:
        return <AboutView profile={publicProfile} siteInfo={siteInfo.about} />;
      case View.CONTACT:
        return <ContactView siteInfo={siteInfo.contact} onSendMessage={handleSendMessage} />;
      case View.COLLECTION_HANDBOOK:
        return <HandbookView collections={filteredCollections} categories={visibleCollectionCategories} onNavigate={navigateTo} />;
      case View.COLLECTION_RECENT:
        return <RecentCollectionsView collections={filteredCollections} categories={visibleCollectionCategories} onNavigate={navigateTo} />;
      default:
        return <HomeView notes={filteredNotes} categories={visibleNoteCategories} onNavigate={navigateTo} />;
    }
  };

  return (
    <div className="flex h-screen overflow-hidden bg-background-light dark:bg-background-dark text-text-main dark:text-gray-100 font-display transition-colors duration-300">
      <Sidebar
        currentView={currentView}
        onNavigate={navigateTo}
        isDarkMode={isDarkMode}
        toggleDarkMode={() => {
          setIsDarkMode(!isDarkMode);
          document.documentElement.classList.toggle('dark');
        }}
        user={loggedInUser}
        guestConfig={systemConfig.guestProfile}
        onOpenLogin={() => setIsLoginModalOpen(true)}
        onLogout={async () => {
          try {
            await authAPI.logout();
          } catch (error) {
            console.error('Logout failed:', error);
          }
          setLoggedInUser(null);
          setCurrentView(View.HOME);
        }}
        unreadMessagesCount={unreadMessagesCount}
      />
      <div className="flex-1 flex flex-col h-full overflow-hidden">
        <main className="flex-1 overflow-hidden relative">
          {renderView()}
        </main>
        <Footer />
      </div>
      <LoginModal isOpen={isLoginModalOpen} onClose={() => setIsLoginModalOpen(false)} onLogin={handleLogin} />
    </div>
  );
};

export default App;
