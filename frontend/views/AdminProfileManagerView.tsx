
import React, { useState } from 'react';
import { UserProfile } from '../types';
import { usersAPI } from '../services/api';

interface AdminProfileManagerViewProps {
  adminProfile: UserProfile;
  publicProfile: UserProfile;
  onUpdateAdmin: (profile: UserProfile) => void;
  onUpdatePublic: (profile: UserProfile) => void;
}

const AdminProfileManagerView: React.FC<AdminProfileManagerViewProps> = ({
  adminProfile,
  publicProfile,
  onUpdateAdmin,
  onUpdatePublic
}) => {
  const [activeTab, setActiveTab] = useState<'admin' | 'public'>('admin');
  const [isSaved, setIsSaved] = useState(false);

  // Local state for editing
  const [localAdmin, setLocalAdmin] = useState(adminProfile);
  const [localPublic, setLocalPublic] = useState(publicProfile);

  const handleSave = async () => {
    try {
      if (activeTab === 'admin') {
        // Update admin profile via API
        await usersAPI.updateProfile({
          username: localAdmin.nickname,
          bio: localAdmin.bio,
          avatar: localAdmin.avatar,
        });
        onUpdateAdmin(localAdmin);
      } else {
        // Public profile - currently only updates local state
        // TODO: Need backend API to store public profile in site_info
        onUpdatePublic(localPublic);
      }
      setIsSaved(true);
      setTimeout(() => setIsSaved(false), 2000);
    } catch (error) {
      console.error('Update profile failed:', error);
      alert('更新失败：' + (error instanceof Error ? error.message : '未知错误'));
    }
  };

  const activeProfile = activeTab === 'admin' ? localAdmin : localPublic;
  const setProfile = activeTab === 'admin' ? setLocalAdmin : setLocalPublic;

  return (
    <div className="h-full flex flex-col bg-background-light dark:bg-background-dark font-display overflow-hidden">
      <header className="py-8 px-8 md:px-12 w-full max-w-[800px] mx-auto flex items-center justify-between shrink-0">
        <div className="flex flex-col gap-1">
          <h1 className="text-3xl font-black text-text-main dark:text-white tracking-tight">个人资料管理</h1>
          <p className="text-text-muted text-sm">编辑头像、昵称及基本账户信息</p>
        </div>
        <div className="flex items-center gap-4">
          {isSaved && (
            <span className="text-xs text-emerald-500 font-bold flex items-center gap-1 animate-fade-in">
              <span className="material-symbols-outlined text-[16px]">check_circle</span>
              已更新
            </span>
          )}
          <button 
            onClick={handleSave}
            className="px-6 py-2.5 bg-primary hover:bg-primary-hover text-white text-sm font-bold rounded-xl shadow-lg shadow-primary/20 transition-all active:scale-95"
          >
            保存更改
          </button>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto px-8 md:px-12 pb-20 w-full max-w-[800px] mx-auto">
        <div className="flex gap-1 p-1 bg-gray-100 dark:bg-white/5 rounded-2xl mb-10 w-fit">
          <button 
            onClick={() => setActiveTab('admin')}
            className={`px-8 py-2.5 rounded-xl text-sm font-bold transition-all ${activeTab === 'admin' ? 'bg-white dark:bg-surface-dark text-primary shadow-sm' : 'text-text-muted hover:text-text-main'}`}
          >
            管理员资料 Admin
          </button>
          <button 
            onClick={() => setActiveTab('public')}
            className={`px-8 py-2.5 rounded-xl text-sm font-bold transition-all ${activeTab === 'public' ? 'bg-white dark:bg-surface-dark text-primary shadow-sm' : 'text-text-muted hover:text-text-main'}`}
          >
            公开资料 Public
          </button>
        </div>

        <div className="bg-white dark:bg-surface-dark rounded-3xl p-8 shadow-soft border border-gray-100 dark:border-gray-800 animate-fade-in">
          <div className="flex flex-col md:flex-row gap-10 items-start">
            {/* Avatar Section */}
            <div className="flex flex-col items-center gap-4 shrink-0 w-full md:w-auto">
              <div className="relative group">
                <div className="w-32 h-32 rounded-3xl overflow-hidden ring-4 ring-primary/5 shadow-inner bg-gray-50">
                   <img 
                    src={activeProfile.avatar} 
                    alt="avatar" 
                    className="w-full h-full object-cover transition-transform group-hover:scale-105" 
                   />
                </div>
                <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity bg-black/20 rounded-3xl cursor-pointer">
                  <span className="material-symbols-outlined text-white text-2xl">add_a_photo</span>
                </div>
              </div>
              <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Profile Picture</p>
            </div>

            {/* Form Section */}
            <div className="flex-1 space-y-6 w-full">
              <div className="grid grid-cols-1 gap-6">
                <div className="space-y-2">
                  <label className="text-xs font-black text-text-muted uppercase tracking-widest ml-1">昵称 Nickname</label>
                  <input 
                    type="text" 
                    value={activeProfile.nickname}
                    onChange={e => setProfile({...activeProfile, nickname: e.target.value})}
                    className="w-full p-4 bg-gray-50 dark:bg-white/5 border-none rounded-2xl focus:ring-2 focus:ring-primary outline-none transition-all text-text-main dark:text-white font-bold"
                    placeholder="输入展示名称..."
                  />
                </div>
                
                <div className="space-y-2">
                  <label className="text-xs font-black text-text-muted uppercase tracking-widest ml-1">头像链接 Avatar URL</label>
                  <input 
                    type="text" 
                    value={activeProfile.avatar}
                    onChange={e => setProfile({...activeProfile, avatar: e.target.value})}
                    className="w-full p-4 bg-gray-50 dark:bg-white/5 border-none rounded-2xl focus:ring-2 focus:ring-primary outline-none transition-all text-text-muted dark:text-gray-300 font-mono text-xs"
                    placeholder="https://..."
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-black text-text-muted uppercase tracking-widest ml-1">电子邮箱 Email</label>
                  <input 
                    type="email" 
                    value={activeProfile.email}
                    onChange={e => setProfile({...activeProfile, email: e.target.value})}
                    className="w-full p-4 bg-gray-50 dark:bg-white/5 border-none rounded-2xl focus:ring-2 focus:ring-primary outline-none transition-all text-text-main dark:text-white"
                    placeholder="you@example.com"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-black text-text-muted uppercase tracking-widest ml-1">简介 / 状态 Bio</label>
                  <textarea 
                    value={activeProfile.bio}
                    onChange={e => setProfile({...activeProfile, bio: e.target.value})}
                    rows={3}
                    className="w-full p-4 bg-gray-50 dark:bg-white/5 border-none rounded-2xl focus:ring-2 focus:ring-primary outline-none transition-all text-text-main dark:text-white resize-none"
                    placeholder="简单介绍一下自己..."
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-10 p-6 bg-primary/5 dark:bg-white/5 rounded-2xl border border-primary/10 border-dashed">
          <div className="flex items-start gap-4">
            <span className="material-symbols-outlined text-primary">tips_and_updates</span>
            <div className="space-y-1">
              <h4 className="text-sm font-bold text-text-main dark:text-white">小提示</h4>
              <p className="text-xs text-text-muted leading-relaxed">
                管理员资料将显示在侧边栏顶部，用于管理控制台的身份标识；公开资料将展示在「关于我」和博客页脚等公共区域。
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminProfileManagerView;
