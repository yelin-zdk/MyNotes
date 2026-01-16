
import React from 'react';
import { View, User, GuestProfile } from '../types';

interface SidebarProps {
  currentView: View;
  onNavigate: (view: View) => void;
  isDarkMode: boolean;
  toggleDarkMode: () => void;
  user: User | null;
  guestConfig: GuestProfile;
  onOpenLogin: () => void;
  onLogout: () => void;
  // Added unreadMessagesCount to SidebarProps to resolve type mismatch in App.tsx
  unreadMessagesCount: number;
}

const Sidebar: React.FC<SidebarProps> = ({ 
  currentView, 
  onNavigate, 
  isDarkMode, 
  toggleDarkMode,
  user,
  guestConfig,
  onOpenLogin,
  onLogout,
  unreadMessagesCount
}) => {
  const NavItem: React.FC<{ 
    view: View; 
    icon: string; 
    label: string; 
    active: boolean;
    colorClass?: string;
    // Added badge prop for notification counts
    badge?: number;
  }> = ({ view, icon, label, active, colorClass = 'text-primary', badge }) => (
    <button
      onClick={() => onNavigate(view)}
      className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-xl transition-all group relative ${
        active 
          ? `bg-gray-100 dark:bg-white/10 ${colorClass} dark:${colorClass.replace('primary', 'emerald-400')} font-bold shadow-sm` 
          : 'text-text-muted hover:bg-gray-50 dark:hover:bg-white/5 hover:text-text-main'
      }`}
    >
      <span className={`material-symbols-outlined text-[20px] ${active ? 'fill' : ''} transition-transform group-hover:scale-110`}>
        {icon}
      </span>
      <span className="text-sm truncate">{label}</span>
      {/* Render a badge if count is greater than zero */}
      {badge !== undefined && badge > 0 && (
        <span className="absolute right-4 top-1/2 -translate-y-1/2 px-1.5 py-0.5 rounded-full bg-red-500 text-white text-[9px] font-black animate-pulse">
          {badge > 99 ? '99+' : badge}
        </span>
      )}
    </button>
  );

  const SectionHeader: React.FC<{ label: string }> = ({ label }) => (
    <div className="pt-6 pb-2 px-4">
      <p className="text-[10px] font-black text-gray-400 dark:text-gray-500 uppercase tracking-[0.2em] font-manrope">
        {label}
      </p>
    </div>
  );

  const getRoleBadgeColor = (role: string) => {
    switch(role) {
      case 'SuperAdmin': return 'bg-purple-100 text-purple-600 dark:bg-purple-500/20 dark:text-purple-400';
      case 'Admin': return 'bg-blue-100 text-blue-600 dark:bg-blue-500/20 dark:text-blue-400';
      case 'User': return 'bg-orange-100 text-orange-600 dark:bg-orange-500/20 dark:text-orange-400';
      case 'Guest': return 'bg-emerald-100 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-400';
      default: return 'bg-gray-100 text-gray-500 dark:bg-white/10 dark:text-gray-400';
    }
  };

  const displayName = user?.nickname || guestConfig.nickname;
  const displayAvatar = user?.avatar || guestConfig.avatar;
  const displayRole = user?.role || guestConfig.roleLabel;

  return (
    <aside className="w-[280px] shrink-0 border-r border-gray-200 dark:border-gray-800 bg-white dark:bg-background-dark hidden lg:flex flex-col h-full z-20 animate-fade-in text-display">
      <div className="p-6 border-b border-gray-100 dark:border-gray-800/50">
        <div className="flex justify-between items-start mb-4">
          <div className="flex gap-3 items-center min-w-0">
            <div 
              className="bg-center bg-no-repeat bg-cover rounded-2xl w-12 h-12 shadow-soft ring-2 ring-white dark:ring-white/5 shrink-0 bg-gray-50" 
              style={{ backgroundImage: `url(${displayAvatar})` }}
            />
            <div className="flex flex-col min-w-0">
              <h1 className="text-text-main dark:text-gray-100 text-sm font-black truncate">{displayName}</h1>
              <span className={`mt-0.5 inline-block w-fit px-1.5 py-0.5 rounded text-[9px] font-black uppercase tracking-wider ${getRoleBadgeColor(displayRole)}`}>
                {displayRole}
              </span>
            </div>
          </div>
          <button 
            onClick={user ? onLogout : onOpenLogin}
            className="p-2 text-text-muted hover:text-primary dark:hover:text-emerald-400 hover:bg-gray-100 dark:hover:bg-white/5 rounded-xl transition-all"
            title={user ? "退出登录" : "身份验证"}
          >
            <span className="material-symbols-outlined text-[20px]">
              {user ? 'logout' : 'login'}
            </span>
          </button>
        </div>
      </div>

      <nav className="flex-1 overflow-y-auto py-4 px-4 space-y-0.5 custom-scrollbar">
        {/* Public Navigation - Always visible */}
        <SectionHeader label="My Notes" />
        <NavItem view={View.HOME} icon="description" label="我的笔记 My Notes" active={currentView === View.HOME} />
        <NavItem view={View.RECENT} icon="update" label="最近更新 Latest" active={currentView === View.RECENT} />

        <SectionHeader label="My Collections" />
        <NavItem view={View.COLLECTION_HANDBOOK} icon="auto_stories" label="我的收藏 Collections" active={currentView === View.COLLECTION_HANDBOOK} />
        <NavItem view={View.COLLECTION_RECENT} icon="history" label="最近收藏 Recent" active={currentView === View.COLLECTION_RECENT} />
        
        <SectionHeader label="My Info" />
        <NavItem view={View.ABOUT} icon="person" label="关于我 About" active={currentView === View.ABOUT} />
        <NavItem view={View.CONTACT} icon="mail" label="联系我 Contact" active={currentView === View.CONTACT} />

        {/* Content Management - Admin and SuperAdmin */}
        {(user?.role === 'Admin' || user?.role === 'SuperAdmin') && (
          <div className="mt-6 border-t border-gray-100 dark:border-gray-800 pt-2 animate-slide-up">
            <SectionHeader label="Content Management" />
            <NavItem view={View.ADMIN_DASHBOARD} icon="dashboard" label="笔记管理 Manage Notes" active={currentView === View.ADMIN_DASHBOARD} colorClass="text-secondary" />
            <NavItem view={View.ADMIN_COLLECTIONS} icon="bookmarks" label="收藏管理 Collections" active={currentView === View.ADMIN_COLLECTIONS} colorClass="text-secondary" />
            <NavItem view={View.ADMIN_DRAFTS} icon="drafts" label="草稿箱 Drafts" active={currentView === View.ADMIN_DRAFTS} colorClass="text-secondary" />
          </div>
        )}

        {/* Structure Management - SuperAdmin Only */}
        {user?.role === 'SuperAdmin' && (
          <div className="mt-6 border-t border-gray-100 dark:border-gray-800 pt-2 animate-slide-up">
            <SectionHeader label="System Setting" />
            {/* Display message count with unread badge */}
            <NavItem view={View.ADMIN_MESSAGES} icon="forum" label="我的留言 Messages" active={currentView === View.ADMIN_MESSAGES} colorClass="text-purple-500" badge={unreadMessagesCount} />
            <NavItem view={View.ADMIN_CATEGORIES} icon="account_tree" label="目录架构 Categories" active={currentView === View.ADMIN_CATEGORIES} colorClass="text-purple-500" />
            <NavItem view={View.ADMIN_USERS} icon="group" label="用户管理 Users" active={currentView === View.ADMIN_USERS} colorClass="text-purple-500" />
            <NavItem view={View.ADMIN_INFO_EDITOR} icon="settings" label="信息管理 Info" active={currentView === View.ADMIN_INFO_EDITOR} colorClass="text-purple-500" />
          </div>
        )}
      </nav>

      <div className="p-4 border-t border-gray-200 dark:border-gray-800">
        <button 
          onClick={toggleDarkMode}
          className="flex items-center justify-between w-full gap-2 px-4 py-2.5 rounded-xl border border-gray-100 dark:border-gray-700 hover:border-primary/50 text-xs font-bold text-text-muted hover:text-primary transition-all bg-gray-50/50 dark:bg-transparent"
        >
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-[18px]">{isDarkMode ? 'dark_mode' : 'light_mode'}</span>
            <span>{isDarkMode ? '深色模式' : '浅色模式'}</span>
          </div>
          <div className={`w-8 h-4 rounded-full relative transition-colors ${isDarkMode ? 'bg-primary' : 'bg-gray-200'}`}>
            <div className={`absolute top-0.5 w-3 h-3 bg-white rounded-full transition-all ${isDarkMode ? 'left-4.5' : 'left-0.5'}`} />
          </div>
        </button>
      </div>
    </aside>
  );
};

export default Sidebar;
