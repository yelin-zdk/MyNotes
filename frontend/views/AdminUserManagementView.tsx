
import React, { useState } from 'react';
import { User, UserRole, View, SystemConfig, GuestProfile } from '../types';
import { authAPI, usersAPI, systemConfigAPI } from '../services/api';

interface AdminUserManagementViewProps {
  users: User[];
  onUpdateUsers: (users: User[]) => void;
  systemConfig: SystemConfig;
  onUpdateSystemConfig: (config: SystemConfig) => void;
}

const AdminUserManagementView: React.FC<AdminUserManagementViewProps> = ({ 
  users, 
  onUpdateUsers, 
  systemConfig, 
  onUpdateSystemConfig 
}) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isGuestModalOpen, setIsGuestModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [searchTerm, setSearchTerm] = useState('');

  const [formData, setFormData] = useState<Partial<User>>({
    username: '',
    password: '',
    nickname: '',
    email: '',
    role: 'User',
    status: 'Active',
    avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&q=80&w=150&h=150'
  });

  const [guestFormData, setGuestFormData] = useState<GuestProfile>({ ...systemConfig.guestProfile });

  const openAddModal = () => {
    setEditingUser(null);
    setFormData({
      username: '',
      password: '',
      nickname: '',
      email: '',
      role: 'User',
      status: 'Active',
      avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&q=80&w=150&h=150'
    });
    setIsModalOpen(true);
  };

  const openEditModal = (user: User) => {
    setEditingUser(user);
    setFormData({ ...user });
    setIsModalOpen(true);
  };

  const refreshUserList = async () => {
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
          status: user.status === 'active' ? 'Active' : user.status === 'inactive' ? 'Inactive' : 'Banned',
          createdAt: new Date(user.createdAt).toISOString().split('T')[0],
          password: ''
        }));
        onUpdateUsers(formattedUsers);
      }
    } catch (error) {
      console.error('Failed to refresh user list:', error);
    }
  };

  const handleSave = async () => {
    if (!formData.nickname || !formData.username || !formData.password || !formData.email) {
      alert('请填写所有必填字段');
      return;
    }

    try {
      if (editingUser) {
        // Edit mode - update profile fields
        const userId = parseInt(editingUser.id, 10);

        // Convert status from frontend format to backend format
        const statusMap: { [key: string]: string } = {
          'Active': 'active',
          'Inactive': 'inactive',
          'Banned': 'banned'
        };
        const backendStatus = formData.status ? statusMap[formData.status] : undefined;

        // Update profile (username, email, avatar, status)
        await usersAPI.updateUserProfile(userId, {
          username: formData.nickname, // nickname maps to username in database
          avatar: formData.avatar,
          email: formData.email,
          status: backendStatus
        });

        // Update role if changed
        if (formData.role && formData.role !== editingUser.role) {
          await usersAPI.updateUserRole(userId, formData.role);
        }

        alert('用户信息已更新！');
      } else {
        // Add mode - save current admin token before registering
        const { getToken, setToken } = await import('../services/api');
        const adminToken = getToken();

        // Register new user
        const response = await authAPI.register(
          formData.username!,
          formData.email!,
          formData.password!
        );

        // Restore admin token immediately
        if (adminToken) {
          setToken(adminToken);
        }

        // Wait a bit to ensure token is properly set
        await new Promise(resolve => setTimeout(resolve, 100));

        // Update avatar if provided
        if (formData.avatar && formData.avatar !== 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&q=80&w=150&h=150') {
          await usersAPI.updateUserProfile(response.user.id, { avatar: formData.avatar });
        }

        // If role is not 'User', update it
        if (formData.role && formData.role !== 'User') {
          await usersAPI.updateUserRole(response.user.id, formData.role);
        }
        alert('用户创建成功！');
      }

      // Close modal first
      setIsModalOpen(false);

      // Reload users from backend
      await refreshUserList();
    } catch (error) {
      console.error('User operation failed:', error);
      alert('操作失败：' + (error instanceof Error ? error.message : '未知错误'));
    }
  };

  const handleCancel = async () => {
    setIsModalOpen(false);
    // Refresh user list when canceling to ensure data consistency
    await refreshUserList();
  };

  const handleGuestSave = async () => {
    try {
      // Save to database
      await systemConfigAPI.setConfig({
        configKey: 'guestProfile',
        configValue: JSON.stringify(guestFormData),
        description: 'Guest user profile configuration',
        type: 'json'
      });

      // Update local state
      onUpdateSystemConfig({
        ...systemConfig,
        guestProfile: { ...guestFormData }
      });

      setIsGuestModalOpen(false);
      alert('访客形象已保存！');
    } catch (error) {
      console.error('Failed to save guest profile:', error);
      alert('保存失败：' + (error instanceof Error ? error.message : '未知错误'));
    }
  };

  const handleDelete = async (id: string) => {
    if (window.confirm('确定要删除该用户吗？')) {
      try {
        await usersAPI.deleteUser(parseInt(id, 10));

        // Reload users from backend
        await refreshUserList();

        alert('用户删除成功！');
      } catch (error) {
        console.error('Delete user failed:', error);
        alert('删除失败：' + (error instanceof Error ? error.message : '未知错误'));
      }
    }
  };

  const filteredUsers = users.filter(u => 
    u.nickname.toLowerCase().includes(searchTerm.toLowerCase()) || 
    u.username.toLowerCase().includes(searchTerm.toLowerCase()) ||
    u.email.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const getRoleBadge = (role: string) => {
    switch (role) {
      case 'SuperAdmin': return 'bg-purple-100 text-purple-600 border-purple-200';
      case 'Admin': return 'bg-blue-100 text-blue-600 border-blue-200';
      case 'User': return 'bg-orange-100 text-orange-600 border-orange-200';
      case 'Guest': return 'bg-emerald-100 text-emerald-600 border-emerald-200';
      default: return 'bg-gray-100 text-gray-500 border-gray-200';
    }
  };

  return (
    <div className="flex flex-col h-full overflow-hidden bg-background-light dark:bg-background-dark font-display relative">
      <header className="py-8 px-8 md:px-12 w-full max-w-[1200px] mx-auto flex flex-col md:flex-row md:items-center justify-between gap-6 shrink-0">
        <div className="flex flex-col gap-1">
          <h1 className="text-3xl font-black text-text-main dark:text-white tracking-tight">用户管理</h1>
          <p className="text-text-muted text-sm font-medium">管理需身份验证的账户 (SuperAdmin, Admin, User)。</p>
        </div>
        <div className="flex gap-3">
          <button 
            onClick={() => setIsGuestModalOpen(true)}
            className="h-11 px-6 bg-white dark:bg-surface-dark text-text-main dark:text-white text-sm font-bold rounded-xl border border-gray-200 dark:border-gray-800 shadow-soft hover:bg-gray-50 transition-all flex items-center gap-2"
          >
            <span className="material-symbols-outlined text-[18px]">person_search</span>
            访客定制
          </button>
          <button 
            onClick={openAddModal}
            className="h-11 px-6 bg-primary text-white text-sm font-bold rounded-xl shadow-lg shadow-primary/20 hover:translate-y-[-1px] transition-all"
          >
            添加账号
          </button>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto px-8 md:px-12 pb-20 w-full max-w-[1200px] mx-auto">
        {/* Global Guest Profile Summary Panel */}
        <div className="mb-8 p-6 bg-emerald-50/50 dark:bg-emerald-500/5 rounded-3xl border border-emerald-100 dark:border-emerald-500/10 flex items-center justify-between animate-fade-in shadow-inner">
           <div className="flex items-center gap-6">
              <div className="w-16 h-16 rounded-2xl overflow-hidden shadow-soft ring-4 ring-white dark:ring-white/5 shrink-0 bg-white">
                 <img src={systemConfig.guestProfile.avatar} className="w-full h-full object-cover" alt="访客头像" />
              </div>
              <div>
                 <div className="flex items-center gap-2 mb-1">
                   <h2 className="text-lg font-black text-text-main dark:text-white">系统默认访客外观</h2>
                   <span className="px-1.5 py-0.5 rounded text-[9px] font-black uppercase tracking-wider bg-emerald-100 text-emerald-600 border border-emerald-200">System Guest</span>
                 </div>
                 <p className="text-xs text-text-muted font-bold">昵称: <span className="text-text-main dark:text-white ml-1">{systemConfig.guestProfile.nickname}</span> • 标签: <span className="text-text-main dark:text-white ml-1">{systemConfig.guestProfile.roleLabel}</span></p>
              </div>
           </div>
           <div className="flex flex-col items-end gap-1">
              <button 
                onClick={() => setIsGuestModalOpen(true)}
                className="text-xs font-black text-emerald-600 hover:text-emerald-700 uppercase tracking-widest flex items-center gap-1 group"
              >
                修改访客形象 <span className="material-symbols-outlined text-[16px] group-hover:translate-x-0.5 transition-transform">edit</span>
              </button>
              <p className="text-[9px] text-emerald-600/60 font-medium">应用于所有未登录用户</p>
           </div>
        </div>

        <div className="mb-6 flex flex-col md:flex-row gap-4 items-start md:items-center">
          <div className="relative w-full max-w-md">
            <span className="absolute inset-y-0 left-4 flex items-center text-gray-400">
              <span className="material-symbols-outlined text-[20px]">search</span>
            </span>
            <input 
              type="text" 
              placeholder="搜索昵称、账号或邮箱..."
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              className="w-full pl-12 pr-4 py-3 bg-white dark:bg-surface-dark border-none rounded-2xl shadow-soft focus:ring-2 focus:ring-primary outline-none text-sm transition-all"
            />
          </div>
          <div className="flex gap-2 p-1.5 bg-gray-100 dark:bg-white/5 rounded-2xl border border-gray-200 dark:border-gray-800">
            <span className="px-3 py-1 text-[10px] font-black uppercase text-text-muted">访客模式: 系统已基准化</span>
          </div>
        </div>

        <div className="bg-white dark:bg-surface-dark rounded-3xl shadow-soft border border-gray-100 dark:border-gray-800 overflow-hidden">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-gray-100 dark:border-gray-800 bg-gray-50/50 dark:bg-white/5">
                <th className="py-4 px-6 text-xs font-black text-text-muted uppercase tracking-widest">用户信息</th>
                <th className="py-4 px-6 text-xs font-black text-text-muted uppercase tracking-widest">登录账号</th>
                <th className="py-4 px-6 text-xs font-black text-text-muted uppercase tracking-widest">角色</th>
                <th className="py-4 px-6 text-xs font-black text-text-muted uppercase tracking-widest">状态</th>
                <th className="py-4 px-6 text-xs font-black text-text-muted uppercase tracking-widest text-right">操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50 dark:divide-gray-800">
              {filteredUsers.map(user => (
                <tr key={user.id} className="group hover:bg-primary/[0.01] transition-colors">
                  <td className="py-4 px-6">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl overflow-hidden shadow-sm shrink-0 bg-gray-50">
                        <img src={user.avatar} className="w-full h-full object-cover" alt={user.nickname} />
                      </div>
                      <div className="flex flex-col min-w-0">
                        <span className="font-bold text-text-main dark:text-white text-sm truncate">{user.nickname}</span>
                        <span className="text-xs text-text-muted truncate">{user.email}</span>
                      </div>
                    </div>
                  </td>
                  <td className="py-4 px-6">
                    <span className="text-xs font-mono font-bold text-text-muted bg-gray-50 dark:bg-white/5 px-2 py-1 rounded">
                      {user.username}
                    </span>
                  </td>
                  <td className="py-4 px-6">
                    <span className={`px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-widest border ${getRoleBadge(user.role)}`}>
                      {user.role}
                    </span>
                  </td>
                  <td className="py-4 px-6">
                    <span className={`flex items-center gap-1.5 text-xs font-bold ${user.status === 'Active' ? 'text-emerald-500' : 'text-gray-400'}`}>
                      <span className={`w-1.5 h-1.5 rounded-full ${user.status === 'Active' ? 'bg-emerald-500' : 'bg-gray-400'}`}></span>
                      {user.status === 'Active' ? '活跃' : '封禁'}
                    </span>
                  </td>
                  <td className="py-4 px-6 text-right">
                    <div className="flex items-center justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button 
                        onClick={() => openEditModal(user)}
                        className="p-2 text-text-muted hover:text-primary hover:bg-primary/5 rounded-xl"
                      >
                        <span className="material-symbols-outlined text-[18px]">edit</span>
                      </button>
                      <button 
                        onClick={() => handleDelete(user.id)}
                        className="p-2 text-text-muted hover:text-red-500 hover:bg-red-50 rounded-xl"
                      >
                        <span className="material-symbols-outlined text-[18px]">delete</span>
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Global Guest Edit Modal */}
      {isGuestModalOpen && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-md animate-fade-in" onClick={() => setIsGuestModalOpen(false)} />
          <div className="relative bg-white dark:bg-surface-dark rounded-[2.5rem] shadow-2xl p-10 w-full max-w-lg animate-scale-in border border-white/10">
            <h2 className="text-2xl font-black text-text-main dark:text-white mb-8">
              匿名访客形象定制
            </h2>
            <div className="space-y-6">
              <div className="flex flex-col items-center gap-4 mb-6">
                 <div className="w-24 h-24 rounded-3xl overflow-hidden ring-4 ring-emerald-500/20 shadow-xl shrink-0 relative group">
                    <img src={guestFormData.avatar} className="w-full h-full object-cover" alt="Preview" />
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      id="guest-avatar-upload"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          try {
                            const result = await usersAPI.uploadAvatar(file);
                            setGuestFormData({...guestFormData, avatar: result.avatar});
                          } catch (error) {
                            alert('头像上传失败：' + (error instanceof Error ? error.message : '未知错误'));
                          }
                        }
                      }}
                    />
                    <label htmlFor="guest-avatar-upload" className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer">
                       <span className="material-symbols-outlined text-white text-xl">camera_alt</span>
                    </label>
                 </div>
                 <p className="text-[10px] font-black text-emerald-600 uppercase tracking-[0.2em]">Appearance Preview</p>
              </div>

              <div className="space-y-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-black text-text-muted uppercase tracking-widest ml-1">访客显示昵称</label>
                  <input
                    type="text"
                    value={guestFormData.nickname}
                    onChange={e => setGuestFormData({...guestFormData, nickname: e.target.value})}
                    className="w-full p-4 bg-gray-50 dark:bg-white/5 border-none rounded-2xl focus:ring-2 focus:ring-emerald-500 outline-none font-bold"
                    placeholder="例如: 匿名访客, 游客X, 等"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-black text-text-muted uppercase tracking-widest ml-1">角色标签文本</label>
                  <input
                    type="text"
                    value={guestFormData.roleLabel}
                    onChange={e => setGuestFormData({...guestFormData, roleLabel: e.target.value})}
                    className="w-full p-4 bg-gray-50 dark:bg-white/5 border-none rounded-2xl focus:ring-2 focus:ring-emerald-500 outline-none font-bold"
                    placeholder="例如: Guest, Visitor, 等"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-black text-text-muted uppercase tracking-widest ml-1 flex items-center justify-between">
                    <span>头像图片链接</span>
                    <label htmlFor="guest-avatar-upload" className="text-emerald-600 hover:text-emerald-700 cursor-pointer flex items-center gap-1">
                      <span className="material-symbols-outlined text-[14px]">upload</span>
                      <span className="text-[9px]">或上传文件</span>
                    </label>
                  </label>
                  <input
                    type="text"
                    value={guestFormData.avatar}
                    onChange={e => setGuestFormData({...guestFormData, avatar: e.target.value})}
                    className="w-full p-4 bg-gray-50 dark:bg-white/5 border-none rounded-2xl focus:ring-2 focus:ring-emerald-500 outline-none font-mono text-xs"
                    placeholder="https://..."
                  />
                </div>
              </div>

              <div className="flex gap-4 pt-6">
                <button onClick={() => setIsGuestModalOpen(false)} className="flex-1 py-4 bg-gray-100 dark:bg-white/5 text-text-muted font-bold rounded-2xl">放弃</button>
                <button onClick={handleGuestSave} className="flex-1 py-4 bg-emerald-500 text-white font-black rounded-2xl shadow-xl shadow-emerald-500/20">应用定制</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Standard User Edit/Add Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-md animate-fade-in" onClick={handleCancel} />
          <div className="relative bg-white dark:bg-surface-dark rounded-[2.5rem] shadow-2xl p-10 w-full max-w-xl animate-scale-in border border-white/10">
            <h2 className="text-2xl font-black text-text-main dark:text-white mb-8">
              {editingUser ? '编辑账户信息' : '创建新账号'}
            </h2>
            <div className="space-y-6">
              <div className="flex gap-6 items-start">
                <div className="w-24 h-24 rounded-3xl overflow-hidden ring-4 ring-primary/5 shadow-inner shrink-0 relative group">
                   <img src={formData.avatar} className="w-full h-full object-cover" />
                   <input
                     type="file"
                     accept="image/*"
                     className="hidden"
                     id="avatar-upload"
                     onChange={async (e) => {
                       const file = e.target.files?.[0];
                       if (file) {
                         try {
                           const result = await usersAPI.uploadAvatar(file);
                           setFormData({...formData, avatar: result.avatar});
                         } catch (error) {
                           alert('头像上传失败：' + (error instanceof Error ? error.message : '未知错误'));
                         }
                       }
                     }}
                   />
                   <label htmlFor="avatar-upload" className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer">
                      <span className="material-symbols-outlined text-white text-xl">camera_alt</span>
                   </label>
                </div>
                <div className="flex-1 grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-[10px] font-black text-text-muted uppercase tracking-widest ml-1">用户昵称 *</label>
                    <input 
                      type="text" 
                      value={formData.nickname} 
                      onChange={e => setFormData({...formData, nickname: e.target.value})} 
                      className="w-full p-3 bg-gray-50 dark:bg-white/5 border-none rounded-2xl focus:ring-2 focus:ring-primary outline-none font-bold" 
                      placeholder="昵称" 
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-black text-text-muted uppercase tracking-widest ml-1">电子邮箱 *</label>
                    <input 
                      type="email" 
                      value={formData.email} 
                      onChange={e => setFormData({...formData, email: e.target.value})} 
                      className="w-full p-3 bg-gray-50 dark:bg-white/5 border-none rounded-2xl focus:ring-2 focus:ring-primary outline-none" 
                      placeholder="email@example.com" 
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-black text-text-muted uppercase tracking-widest ml-1">登录账号 *</label>
                    <input 
                      type="text" 
                      value={formData.username} 
                      onChange={e => setFormData({...formData, username: e.target.value})} 
                      className="w-full p-3 bg-gray-50 dark:bg-white/5 border-none rounded-2xl focus:ring-2 focus:ring-primary outline-none font-mono" 
                      placeholder="账号名" 
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-black text-text-muted uppercase tracking-widest ml-1">登录密码 *</label>
                    <input 
                      type="password" 
                      value={formData.password} 
                      onChange={e => setFormData({...formData, password: e.target.value})} 
                      className="w-full p-3 bg-gray-50 dark:bg-white/5 border-none rounded-2xl focus:ring-2 focus:ring-primary outline-none" 
                      placeholder="访问密码" 
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-black text-text-muted uppercase tracking-widest ml-1">权限角色</label>
                  <select 
                    value={formData.role} 
                    onChange={e => setFormData({...formData, role: e.target.value as UserRole})}
                    className="w-full p-3 bg-gray-50 dark:bg-white/5 border-none rounded-2xl focus:ring-2 focus:ring-primary outline-none font-bold"
                  >
                    <option value="SuperAdmin">超级管理员 (所有权限)</option>
                    <option value="Admin">管理员 (内容管理)</option>
                    <option value="User">注册用户 (高级访问)</option>
                    <option value="Guest">特定访客账号 (自定义)</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-black text-text-muted uppercase tracking-widest ml-1">账户状态</label>
                  <select 
                    value={formData.status} 
                    onChange={e => setFormData({...formData, status: e.target.value as any})}
                    className="w-full p-3 bg-gray-50 dark:bg-white/5 border-none rounded-2xl focus:ring-2 focus:ring-primary outline-none font-bold"
                  >
                    <option value="Active">正常使用</option>
                    <option value="Inactive">禁止登录</option>
                  </select>
                </div>
              </div>

              <div className="flex gap-4 pt-6">
                <button onClick={handleCancel} className="flex-1 py-4 bg-gray-100 dark:bg-white/5 text-text-muted font-bold rounded-2xl">取消</button>
                <button onClick={handleSave} className="flex-1 py-4 bg-primary text-white font-black rounded-2xl shadow-xl shadow-primary/20">保存账户</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminUserManagementView;
