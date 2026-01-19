
import React, { useState } from 'react';
import { SiteInfo } from '../types';

interface ContactViewProps {
  siteInfo: SiteInfo['contact'];
  onSendMessage?: (msg: { name: string, email: string, content: string }) => void;
}

const ContactView: React.FC<ContactViewProps> = ({ siteInfo, onSendMessage }) => {
  const [formData, setFormData] = useState({ name: '', email: '', content: '' });
  const [isSent, setIsSent] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (onSendMessage && formData.name && formData.email && formData.content) {
      onSendMessage(formData);
      setIsSent(true);
      setFormData({ name: '', email: '', content: '' });
      setTimeout(() => setIsSent(false), 5000);
    } else {
      alert('请完整填写所有字段后再发送。');
    }
  };

  return (
    <div className="h-full overflow-y-auto bg-background-light dark:bg-background-dark font-display">
      <div className="max-w-[800px] mx-auto p-6 md:p-12 lg:p-20">
        <div className="mb-16 animate-fade-in text-center md:text-left">
          <h1 className="text-4xl font-black text-text-main dark:text-white mb-6 tracking-tight font-display">
            {siteInfo.title}
          </h1>
          <p className="text-xl text-text-muted leading-relaxed max-w-2xl">
            {siteInfo.subtitle}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-16">
          <a href={`mailto:${siteInfo.email}`} className="group p-8 bg-white dark:bg-surface-dark rounded-2xl shadow-soft border border-gray-100 dark:border-gray-800 flex flex-col items-center text-center transition-all hover:-translate-y-1 hover:border-primary/30">
            <span className="material-symbols-outlined text-4xl text-primary dark:text-emerald-400 mb-4 group-hover:scale-110 transition-transform">mail</span>
            <span className="text-sm font-bold text-text-main dark:text-white mb-1">电子邮件</span>
            <span className="text-xs text-text-muted">{siteInfo.email}</span>
          </a>

          <a href="https://github.com" target="_blank" rel="noopener noreferrer" className="group p-8 bg-white dark:bg-surface-dark rounded-2xl shadow-soft border border-gray-100 dark:border-gray-800 flex flex-col items-center text-center transition-all hover:-translate-y-1 hover:border-primary/30">
            <span className="material-symbols-outlined text-4xl text-primary dark:text-emerald-400 mb-4 group-hover:scale-110 transition-transform">terminal</span>
            <span className="text-sm font-bold text-text-main dark:text-white mb-1">GitHub</span>
            <span className="text-xs text-text-muted">{siteInfo.github}</span>
          </a>

          <div className="group p-8 bg-white dark:bg-surface-dark rounded-2xl shadow-soft border border-gray-100 dark:border-gray-800 flex flex-col items-center text-center transition-all hover:-translate-y-1 hover:border-primary/30">
            <span className="material-symbols-outlined text-4xl text-primary dark:text-emerald-400 mb-4 group-hover:scale-110 transition-transform">chat</span>
            <span className="text-sm font-bold text-text-main dark:text-white mb-1">Stay Connected</span>
            <span className="text-xs text-text-muted">{siteInfo.social}</span>
          </div>
        </div>

        <div className="bg-white dark:bg-surface-dark rounded-3xl p-8 md:p-12 shadow-soft border border-gray-100 dark:border-gray-800">
          <div className="flex items-center justify-between mb-8">
            <h2 className="text-2xl font-bold text-text-main dark:text-white tracking-tight">给我留言</h2>
            {isSent && (
              <span className="flex items-center gap-1.5 text-xs font-black text-emerald-500 bg-emerald-50 dark:bg-emerald-500/10 px-3 py-1 rounded-full animate-bounce">
                <span className="material-symbols-outlined text-[16px]">check_circle</span>
                发送成功！博主将尽快查阅
              </span>
            )}
          </div>
          <form className="space-y-6" onSubmit={handleSubmit}>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="text-sm font-bold text-text-muted ml-1">姓名</label>
                <input 
                  type="text" 
                  required
                  value={formData.name}
                  onChange={e => setFormData({...formData, name: e.target.value})}
                  className="w-full bg-gray-50 dark:bg-white/5 border-none rounded-xl p-4 focus:ring-2 focus:ring-primary outline-none transition-all text-text-main dark:text-white" 
                  placeholder="您的姓名" 
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-bold text-text-muted ml-1">邮箱</label>
                <input 
                  type="email" 
                  required
                  value={formData.email}
                  onChange={e => setFormData({...formData, email: e.target.value})}
                  className="w-full bg-gray-50 dark:bg-white/5 border-none rounded-xl p-4 focus:ring-2 focus:ring-primary outline-none transition-all text-text-main dark:text-white" 
                  placeholder="email@example.com" 
                />
              </div>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-bold text-text-muted ml-1">留言内容</label>
              <textarea 
                required
                value={formData.content}
                onChange={e => setFormData({...formData, content: e.target.value})}
                className="w-full bg-gray-50 dark:bg-white/5 border-none rounded-xl p-4 h-40 focus:ring-2 focus:ring-primary outline-none transition-all resize-none text-text-main dark:text-white" 
                placeholder="想对我说点什么？"
              ></textarea>
            </div>
            <button 
              type="submit"
              className="w-full py-4 bg-primary hover:bg-primary-hover text-white font-black rounded-xl shadow-lg shadow-primary/20 transition-all active:scale-[0.98] disabled:opacity-50"
            >
              发送消息
            </button>
          </form>
        </div>

        <footer className="mt-20 py-10 text-center">
          <p className="text-sm text-text-muted">
            Looking forward to hearing from you!
          </p>
        </footer>
      </div>
    </div>
  );
};

export default ContactView;
