
import React, { useState, useEffect } from 'react';

interface LoginModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLogin: (username: string, password: string) => Promise<boolean>;
}

const LoginModal: React.FC<LoginModalProps> = ({ isOpen, onClose, onLogin }) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      setUsername('');
      setPassword('');
      setError(false);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const success = await onLogin(username, password);
    if (success) {
      onClose();
    } else {
      setError(true);
      setPassword('');
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-black/40 backdrop-blur-md animate-fade-in" 
        onClick={onClose}
      />
      
      {/* Modal */}
      <div className="relative w-full max-w-sm bg-white dark:bg-surface-dark rounded-[2.5rem] shadow-2xl p-8 animate-scale-in border border-white/5">
        <button 
          onClick={onClose}
          className="absolute top-6 right-6 p-2 text-text-muted hover:text-text-main dark:hover:text-white transition-colors"
        >
          <span className="material-symbols-outlined">close</span>
        </button>

        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-primary/10 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <span className="material-symbols-outlined text-3xl text-primary">login</span>
          </div>
          <h2 className="text-2xl font-black text-text-main dark:text-white mb-2 tracking-tight">身份验证</h2>
          <p className="text-xs text-text-muted font-medium px-4">访客模式无需登录即可使用<br/>管理与高级权限需验证账号</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1">
            <div className="relative group">
              <span className="absolute inset-y-0 left-4 flex items-center text-gray-400 group-focus-within:text-primary transition-colors">
                <span className="material-symbols-outlined text-[20px]">person</span>
              </span>
              <input 
                type="text" 
                autoFocus
                autoComplete="username"
                className={`w-full bg-gray-50 dark:bg-white/5 border-2 rounded-2xl py-3.5 pl-12 pr-4 outline-none transition-all font-bold ${
                  error ? 'border-red-500 bg-red-50' : 'border-transparent focus:border-primary'
                }`}
                placeholder="用户名 / 账号"
                value={username}
                onChange={(e) => {
                  setUsername(e.target.value);
                  setError(false);
                }}
              />
            </div>
          </div>

          <div className="space-y-1">
            <div className="relative group">
              <span className="absolute inset-y-0 left-4 flex items-center text-gray-400 group-focus-within:text-primary transition-colors">
                <span className="material-symbols-outlined text-[20px]">key</span>
              </span>
              <input 
                type="password" 
                autoComplete="current-password"
                className={`w-full bg-gray-50 dark:bg-white/5 border-2 rounded-2xl py-3.5 pl-12 pr-4 outline-none transition-all font-bold ${
                  error ? 'border-red-500 bg-red-50' : 'border-transparent focus:border-primary'
                }`}
                placeholder="访问密码"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  setError(false);
                }}
              />
            </div>
            {error && (
              <p className="text-xs text-red-500 ml-1 flex items-center gap-1 animate-fade-in">
                <span className="material-symbols-outlined text-[14px]">error</span>
                登录凭据错误，请重试
              </p>
            )}
          </div>

          <button
            type="submit"
            className="w-full mt-2 py-4 bg-primary hover:bg-primary-hover text-white font-black rounded-2xl shadow-xl shadow-primary/20 transition-all active:scale-[0.98]"
          >
            立即登录
          </button>
        </form>
      </div>
    </div>
  );
};

export default LoginModal;
