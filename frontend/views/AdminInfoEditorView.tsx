
import React, { useState } from 'react';
import { SiteInfo, View } from '../types';
import { siteInfoAPI, systemConfigAPI, usersAPI } from '../services/api';

interface AdminInfoEditorViewProps {
  siteInfo: SiteInfo;
  onUpdate: (info: SiteInfo) => void;
  onNavigate: (view: View) => void;
}

const AdminInfoEditorView: React.FC<AdminInfoEditorViewProps> = ({ siteInfo, onUpdate, onNavigate }) => {
  const [localInfo, setLocalInfo] = useState<SiteInfo>(JSON.parse(JSON.stringify(siteInfo)));
  const [activeTab, setActiveTab] = useState<'about' | 'contact'>('about');
  const [isSaved, setIsSaved] = useState(false);

  const handleSave = async () => {
    try {
      // Save complete siteInfo to system_config table
      await systemConfigAPI.setConfig({
        configKey: 'siteInfo',
        configValue: JSON.stringify(localInfo),
        description: 'Site information including about and contact sections',
        type: 'json'
      });

      onUpdate(localInfo);
      setIsSaved(true);
      setTimeout(() => setIsSaved(false), 3000);
      alert('站点信息已保存！');
    } catch (error) {
      console.error('Update site info failed:', error);
      alert('保存失败：' + (error instanceof Error ? error.message : '未知错误'));
    }
  };

  return (
    <div className="h-full flex flex-col bg-background-light dark:bg-background-dark font-display overflow-hidden">
      <header className="py-8 px-8 md:px-12 w-full max-w-[1000px] mx-auto flex items-center justify-between shrink-0">
        <div className="flex flex-col gap-1">
          <h1 className="text-3xl font-black text-text-main dark:text-white tracking-tight">信息管理</h1>
          <p className="text-text-muted text-sm">编辑您的个人介绍与联系方式</p>
        </div>
        <div className="flex items-center gap-4">
          {isSaved && (
            <span className="text-xs text-emerald-500 font-bold flex items-center gap-1 animate-fade-in">
              <span className="material-symbols-outlined text-[16px]">check_circle</span>
              已保存
            </span>
          )}
          <button 
            onClick={handleSave}
            className="px-6 py-2.5 bg-primary hover:bg-primary-hover text-white text-sm font-bold rounded-xl shadow-lg shadow-primary/20 transition-all"
          >
            保存更改
          </button>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto px-8 md:px-12 pb-20 w-full max-w-[1000px] mx-auto">
        <div className="flex gap-1 p-1 bg-gray-100 dark:bg-white/5 rounded-2xl mb-8 w-fit">
          <button 
            onClick={() => setActiveTab('about')}
            className={`px-6 py-2 rounded-xl text-sm font-bold transition-all ${activeTab === 'about' ? 'bg-white dark:bg-surface-dark text-primary shadow-sm' : 'text-text-muted hover:text-text-main'}`}
          >
            我的介绍 About
          </button>
          <button 
            onClick={() => setActiveTab('contact')}
            className={`px-6 py-2 rounded-xl text-sm font-bold transition-all ${activeTab === 'contact' ? 'bg-white dark:bg-surface-dark text-primary shadow-sm' : 'text-text-muted hover:text-text-main'}`}
          >
            联系方式 Contact
          </button>
        </div>

        {activeTab === 'about' ? (
          <div className="space-y-8 animate-fade-in">
            {/* Avatar Section */}
            <div className="flex justify-center">
              <div className="relative group">
                <div className="w-32 h-32 rounded-full overflow-hidden ring-4 ring-primary/10 shadow-lg">
                  <img
                    src={localInfo.about.avatar || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&q=80&w=150&h=150'}
                    alt="Avatar"
                    className="w-full h-full object-cover"
                  />
                </div>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  id="about-avatar-upload"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      try {
                        const result = await usersAPI.uploadAvatar(file);
                        setLocalInfo({...localInfo, about: {...localInfo.about, avatar: result.avatar}});
                      } catch (error) {
                        alert('头像上传失败：' + (error instanceof Error ? error.message : '未知错误'));
                      }
                    }
                  }}
                />
                <label
                  htmlFor="about-avatar-upload"
                  className="absolute inset-0 bg-black/40 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                >
                  <span className="material-symbols-outlined text-white text-3xl">camera_alt</span>
                </label>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="text-xs font-bold text-text-muted uppercase tracking-wider ml-1">主标题 Title</label>
                <input 
                  type="text" 
                  value={localInfo.about.title}
                  onChange={e => setLocalInfo({...localInfo, about: {...localInfo.about, title: e.target.value}})}
                  className="w-full p-4 bg-white dark:bg-surface-dark border-none rounded-2xl shadow-soft focus:ring-2 focus:ring-primary outline-none transition-all text-text-main dark:text-white font-bold"
                />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-bold text-text-muted uppercase tracking-wider ml-1">副标题 Subtitle</label>
                <input 
                  type="text" 
                  value={localInfo.about.subtitle}
                  onChange={e => setLocalInfo({...localInfo, about: {...localInfo.about, subtitle: e.target.value}})}
                  className="w-full p-4 bg-white dark:bg-surface-dark border-none rounded-2xl shadow-soft focus:ring-2 focus:ring-primary outline-none transition-all text-text-muted dark:text-gray-300"
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-bold text-text-muted uppercase tracking-wider ml-1">个人简介 Content (Markdown)</label>
              <textarea 
                value={localInfo.about.content}
                onChange={e => setLocalInfo({...localInfo, about: {...localInfo.about, content: e.target.value}})}
                rows={8}
                className="w-full p-6 bg-white dark:bg-surface-dark border-none rounded-2xl shadow-soft focus:ring-2 focus:ring-primary outline-none transition-all text-text-main dark:text-white font-body leading-relaxed resize-none"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div className="p-6 bg-white dark:bg-surface-dark rounded-2xl shadow-soft">
                <h3 className="text-sm font-bold text-primary mb-4 flex items-center justify-between">
                  <span>技能 Skills</span>
                  <button
                    onClick={() => {
                      const newSkills = [...localInfo.about.skills, ''];
                      setLocalInfo({...localInfo, about: {...localInfo.about, skills: newSkills}});
                    }}
                    className="text-xs bg-primary/10 px-2 py-1 rounded hover:bg-primary/20 transition-colors"
                  >
                    Add
                  </button>
                </h3>
                <div className="flex flex-wrap gap-2">
                  {localInfo.about.skills.map((skill, i) => (
                    <div key={i} className="group relative flex items-center gap-1">
                      <input
                        type="text"
                        value={skill}
                        onChange={e => {
                          const newSkills = [...localInfo.about.skills];
                          newSkills[i] = e.target.value;
                          setLocalInfo({...localInfo, about: {...localInfo.about, skills: newSkills}});
                        }}
                        className="w-24 px-2 py-1 bg-gray-50 dark:bg-white/5 border-none rounded text-xs text-text-muted focus:ring-1 focus:ring-primary"
                      />
                      <button
                        onClick={() => {
                          const newSkills = localInfo.about.skills.filter((_, index) => index !== i);
                          setLocalInfo({...localInfo, about: {...localInfo.about, skills: newSkills}});
                        }}
                        className="opacity-0 group-hover:opacity-100 transition-opacity text-red-500 hover:text-red-600"
                      >
                        <span className="material-symbols-outlined text-[14px]">close</span>
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div className="p-6 bg-white dark:bg-surface-dark rounded-2xl shadow-soft">
                <h3 className="text-sm font-bold text-secondary mb-4 flex items-center justify-between">
                  <span>兴趣爱好 Hobbies</span>
                  <button
                    onClick={() => {
                      const newHobbies = [...localInfo.about.hobbies, ''];
                      setLocalInfo({...localInfo, about: {...localInfo.about, hobbies: newHobbies}});
                    }}
                    className="text-xs bg-secondary/10 px-2 py-1 rounded hover:bg-secondary/20 transition-colors"
                  >
                    Add
                  </button>
                </h3>
                <div className="space-y-2">
                  {localInfo.about.hobbies.map((hobby, i) => (
                    <div key={i} className="group flex items-center gap-2">
                      <input
                        type="text"
                        value={hobby}
                        onChange={e => {
                          const newHobbies = [...localInfo.about.hobbies];
                          newHobbies[i] = e.target.value;
                          setLocalInfo({...localInfo, about: {...localInfo.about, hobbies: newHobbies}});
                        }}
                        className="flex-1 px-2 py-1.5 bg-gray-50 dark:bg-white/5 border-none rounded text-xs text-text-muted focus:ring-1 focus:ring-secondary"
                      />
                      <button
                        onClick={() => {
                          const newHobbies = localInfo.about.hobbies.filter((_, index) => index !== i);
                          setLocalInfo({...localInfo, about: {...localInfo.about, hobbies: newHobbies}});
                        }}
                        className="opacity-0 group-hover:opacity-100 transition-opacity text-red-500 hover:text-red-600"
                      >
                        <span className="material-symbols-outlined text-[14px]">close</span>
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-8 animate-fade-in">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="text-xs font-bold text-text-muted uppercase tracking-wider ml-1">标题 Title</label>
                <input 
                  type="text" 
                  value={localInfo.contact.title}
                  onChange={e => setLocalInfo({...localInfo, contact: {...localInfo.contact, title: e.target.value}})}
                  className="w-full p-4 bg-white dark:bg-surface-dark border-none rounded-2xl shadow-soft focus:ring-2 focus:ring-primary outline-none transition-all text-text-main dark:text-white font-bold"
                />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-bold text-text-muted uppercase tracking-wider ml-1">GitHub 账号</label>
                <input 
                  type="text" 
                  value={localInfo.contact.github}
                  onChange={e => setLocalInfo({...localInfo, contact: {...localInfo.contact, github: e.target.value}})}
                  className="w-full p-4 bg-white dark:bg-surface-dark border-none rounded-2xl shadow-soft focus:ring-2 focus:ring-primary outline-none transition-all text-text-muted dark:text-gray-300"
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-bold text-text-muted uppercase tracking-wider ml-1">副标题 Subtitle</label>
              <textarea 
                value={localInfo.contact.subtitle}
                onChange={e => setLocalInfo({...localInfo, contact: {...localInfo.contact, subtitle: e.target.value}})}
                rows={3}
                className="w-full p-4 bg-white dark:bg-surface-dark border-none rounded-2xl shadow-soft focus:ring-2 focus:ring-primary outline-none transition-all text-text-main dark:text-white resize-none"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="text-xs font-bold text-text-muted uppercase tracking-wider ml-1">联系邮箱 Email</label>
                <input 
                  type="email" 
                  value={localInfo.contact.email}
                  onChange={e => setLocalInfo({...localInfo, contact: {...localInfo.contact, email: e.target.value}})}
                  className="w-full p-4 bg-white dark:bg-surface-dark border-none rounded-2xl shadow-soft focus:ring-2 focus:ring-primary outline-none transition-all text-text-main dark:text-white"
                />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-bold text-text-muted uppercase tracking-wider ml-1">社交媒体展示 Social Text</label>
                <input 
                  type="text" 
                  value={localInfo.contact.social}
                  onChange={e => setLocalInfo({...localInfo, contact: {...localInfo.contact, social: e.target.value}})}
                  className="w-full p-4 bg-white dark:bg-surface-dark border-none rounded-2xl shadow-soft focus:ring-2 focus:ring-primary outline-none transition-all text-text-main dark:text-white"
                />
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminInfoEditorView;
