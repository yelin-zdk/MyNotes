
import React, { useState } from 'react';
import { Message, View } from '../types';
import { messagesAPI } from '../services/api';

interface AdminMessagesViewProps {
  messages: Message[];
  onUpdateMessages: (messages: Message[]) => void;
  onNavigate: (view: View) => void;
}

const AdminMessagesView: React.FC<AdminMessagesViewProps> = ({ messages, onUpdateMessages, onNavigate }) => {
  const [selectedMessage, setSelectedMessage] = useState<Message | null>(null);

  const toggleReadStatus = async (id: string) => {
    try {
      await messagesAPI.markContactMessageAsRead(id);

      const updated = messages.map(m => m.id === id ? { ...m, isRead: !m.isRead } : m);
      onUpdateMessages(updated);
      if (selectedMessage?.id === id) {
        setSelectedMessage({ ...selectedMessage, isRead: !selectedMessage.isRead });
      }
    } catch (error) {
      console.error('Failed to update message status:', error);
      alert('更新失败：' + (error instanceof Error ? error.message : '未知错误'));
    }
  };

  const deleteMessage = async (id: string) => {
    if (window.confirm('确定要删除这条留言吗？')) {
      try {
        await messagesAPI.deleteContactMessage(id);

        onUpdateMessages(messages.filter(m => m.id !== id));
        if (selectedMessage?.id === id) setSelectedMessage(null);
      } catch (error) {
        console.error('Failed to delete message:', error);
        alert('删除失败：' + (error instanceof Error ? error.message : '未知错误'));
      }
    }
  };

  const unreadCount = messages.filter(m => !m.isRead).length;

  return (
    <div className="flex flex-col h-full bg-background-light dark:bg-background-dark font-display overflow-hidden">
      <header className="py-8 px-8 md:px-12 w-full max-w-[1200px] mx-auto flex items-center justify-between shrink-0">
        <div className="flex flex-col gap-1">
          <h1 className="text-3xl font-black text-text-main dark:text-white tracking-tight flex items-center gap-3">
            反馈留言
            {unreadCount > 0 && (
              <span className="px-2 py-0.5 bg-red-500 text-white text-[10px] font-black rounded-full animate-bounce">
                {unreadCount} NEW
              </span>
            )}
          </h1>
          <p className="text-text-muted text-sm font-medium">查看并管理访客通过联系页面发送给您的留言</p>
        </div>
      </header>

      <div className="flex-1 overflow-hidden px-8 md:px-12 pb-10 w-full max-w-[1200px] mx-auto flex gap-6">
        {/* Messages List */}
        <div className="w-full md:w-1/2 flex flex-col gap-4 overflow-y-auto pr-4 custom-scrollbar">
          {messages.length > 0 ? messages.sort((a,b) => new Date(b.date).getTime() - new Date(a.date).getTime()).map((msg) => (
            <div 
              key={msg.id} 
              onClick={() => setSelectedMessage(msg)}
              className={`p-5 rounded-3xl border cursor-pointer transition-all relative overflow-hidden group ${
                selectedMessage?.id === msg.id 
                  ? 'bg-primary/5 border-primary ring-1 ring-primary/20 shadow-md' 
                  : 'bg-white dark:bg-surface-dark border-gray-100 dark:border-gray-800 hover:border-primary/40'
              }`}
            >
              {!msg.isRead && (
                <div className="absolute top-0 left-0 w-1 h-full bg-red-500" />
              )}
              <div className="flex justify-between items-start mb-2">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-gray-50 dark:bg-white/5 flex items-center justify-center text-primary font-black uppercase text-xs">
                    {msg.name.charAt(0)}
                  </div>
                  <div>
                    <h3 className={`text-sm font-black ${msg.isRead ? 'text-text-muted' : 'text-text-main dark:text-white'}`}>{msg.name}</h3>
                    <p className="text-[10px] text-text-muted">{msg.date}</p>
                  </div>
                </div>
                <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button 
                    onClick={(e) => { e.stopPropagation(); toggleReadStatus(msg.id); }}
                    className="p-1.5 text-text-muted hover:text-primary transition-colors"
                    title={msg.isRead ? '标记为未读' : '标记为已读'}
                  >
                    <span className="material-symbols-outlined text-[18px]">
                      {msg.isRead ? 'mark_as_unread' : 'mark_chat_read'}
                    </span>
                  </button>
                  <button 
                    onClick={(e) => { e.stopPropagation(); deleteMessage(msg.id); }}
                    className="p-1.5 text-text-muted hover:text-red-500 transition-colors"
                  >
                    <span className="material-symbols-outlined text-[18px]">delete</span>
                  </button>
                </div>
              </div>
              <p className={`text-xs line-clamp-2 leading-relaxed ${msg.isRead ? 'text-text-muted/70' : 'text-text-main dark:text-gray-300'}`}>
                {msg.content}
              </p>
            </div>
          )) : (
            <div className="flex flex-col items-center justify-center py-20 bg-white dark:bg-surface-dark rounded-3xl border border-dashed border-gray-200 dark:border-gray-800 text-center">
              <span className="material-symbols-outlined text-6xl text-gray-200 dark:text-gray-800 mb-4">mail_outline</span>
              <p className="text-text-muted font-bold">暂无留言记录</p>
            </div>
          )}
        </div>

        {/* Message Content Detail */}
        <div className="hidden md:flex flex-1 bg-white dark:bg-surface-dark rounded-[2.5rem] shadow-soft border border-gray-100 dark:border-gray-800 overflow-hidden flex-col animate-fade-in">
          {selectedMessage ? (
            <div className="flex flex-col h-full">
              <header className="p-8 border-b border-gray-100 dark:border-gray-800 flex justify-between items-center shrink-0">
                <div className="flex items-center gap-4">
                  <div className="w-14 h-14 bg-primary/5 rounded-2xl flex items-center justify-center text-primary text-xl font-black uppercase">
                    {selectedMessage.name.charAt(0)}
                  </div>
                  <div>
                    <h2 className="text-xl font-black text-text-main dark:text-white tracking-tight">{selectedMessage.name}</h2>
                    <p className="text-xs text-text-muted font-medium">{selectedMessage.email}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">{selectedMessage.date}</span>
                </div>
              </header>
              <div className="flex-1 p-8 overflow-y-auto custom-scrollbar">
                <div className="bg-gray-50/50 dark:bg-white/[0.02] p-8 rounded-3xl border border-gray-100 dark:border-gray-800 leading-loose text-text-main dark:text-gray-200 font-body text-base">
                  {selectedMessage.content}
                </div>
              </div>
              <footer className="p-8 border-t border-gray-100 dark:border-gray-800 flex justify-between items-center shrink-0">
                <div className="flex gap-2">
                  <button 
                    onClick={() => toggleReadStatus(selectedMessage.id)}
                    className="px-5 py-2.5 bg-gray-100 dark:bg-white/5 text-text-muted hover:text-primary rounded-xl text-xs font-bold transition-all"
                  >
                    {selectedMessage.isRead ? '标记为未读' : '设为已读'}
                  </button>
                  <button
                    onClick={() => {
                      const subject = encodeURIComponent(`回复：${selectedMessage.name}的留言`);
                      const body = encodeURIComponent(`\n\n---\n原始留言：\n${selectedMessage.content}\n\n发件人：${selectedMessage.name}\n邮箱：${selectedMessage.email}`);
                      window.open(`https://mail.google.com/mail/?view=cm&fs=1&to=${selectedMessage.email}&su=${subject}&body=${body}`, '_blank');
                    }}
                    className="px-5 py-2.5 bg-primary text-white rounded-xl text-xs font-bold shadow-lg shadow-primary/20 hover:-translate-y-0.5 transition-all"
                  >
                    邮件回复
                  </button>
                </div>
                <button 
                  onClick={() => deleteMessage(selectedMessage.id)}
                  className="p-2.5 text-text-muted hover:text-red-500 transition-colors"
                >
                  <span className="material-symbols-outlined">delete</span>
                </button>
              </footer>
            </div>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-center p-12">
               <div className="w-24 h-24 bg-gray-50 dark:bg-white/5 rounded-full flex items-center justify-center text-gray-200 dark:text-gray-800 mb-6">
                 <span className="material-symbols-outlined text-5xl">mark_email_unread</span>
               </div>
               <h3 className="text-xl font-black text-text-main dark:text-white mb-2">选择一条留言</h3>
               <p className="text-sm text-text-muted max-w-xs leading-relaxed">点击左侧列表中的留言项，即可在此处查看完整的留言内容及其详情。</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AdminMessagesView;
