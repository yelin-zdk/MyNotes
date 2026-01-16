
import React, { useState } from 'react';
import { View, Note, CollectionItem, CategoryLevel1, VisibilityLevel } from '../types';
import { categoriesAPI } from '../services/api';

interface AdminCategoriesViewProps {
  notes: Note[];
  collections: CollectionItem[];
  noteCategories: CategoryLevel1[];
  collectionCategories: CategoryLevel1[];
  setNoteCategories: React.Dispatch<React.SetStateAction<CategoryLevel1[]>>;
  setCollectionCategories: React.Dispatch<React.SetStateAction<CategoryLevel1[]>>;
  onNavigate: (view: View) => void;
}

const AdminCategoriesView: React.FC<AdminCategoriesViewProps> = ({ 
  notes, 
  collections, 
  noteCategories, 
  collectionCategories, 
  setNoteCategories, 
  setCollectionCategories,
  onNavigate 
}) => {
  const [activeTab, setActiveTab] = useState<'note' | 'collection'>('note');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<'add' | 'edit'>('add');
  const [modalLevel, setModalLevel] = useState<1 | 2 | 3>(1);
  const [targetPath, setTargetPath] = useState<{ l1Id?: string; l2Id?: string; l3Id?: string }>({});
  const [inputValue, setInputValue] = useState('');
  const [inputVisibility, setInputVisibility] = useState<VisibilityLevel>('Public');

  const categories = activeTab === 'note' ? noteCategories : collectionCategories;
  const setCategories = activeTab === 'note' ? setNoteCategories : setCollectionCategories;

  const visibilityOptions: VisibilityLevel[] = ['Public', 'Guest', 'User', 'Admin', 'SuperAdmin'];

  const openModal = (
    mode: 'add' | 'edit', 
    level: 1 | 2 | 3, 
    path: { l1Id?: string; l2Id?: string; l3Id?: string },
    initialValue: string = '',
    initialVisibility: VisibilityLevel = 'Public'
  ) => {
    setModalMode(mode);
    setModalLevel(level);
    setTargetPath(path);
    setInputValue(initialValue);
    setInputVisibility(initialVisibility);
    setIsModalOpen(true);
  };

  const handleConfirm = async () => {
    if (!inputValue.trim()) return;

    try {
      if (modalMode === 'add') {
        // Determine parentId based on level
        let parentId: number | null = null;
        if (modalLevel === 2 && targetPath.l1Id) {
          parentId = parseInt(targetPath.l1Id, 10);
        } else if (modalLevel === 3 && targetPath.l2Id) {
          parentId = parseInt(targetPath.l2Id, 10);
        }

        // Create category via API with type based on activeTab
        await categoriesAPI.createCategory({
          name: inputValue,
          slug: inputValue.toLowerCase().replace(/\s+/g, '-'),
          visibility: inputVisibility,
          parentId: parentId,
          type: activeTab === 'note' ? 'note' : 'collection',
        });
      } else {
        // Edit mode - determine which ID to update
        let categoryId: string | undefined;
        if (modalLevel === 1 && targetPath.l1Id) {
          categoryId = targetPath.l1Id;
        } else if (modalLevel === 2 && targetPath.l2Id) {
          categoryId = targetPath.l2Id;
        } else if (modalLevel === 3 && targetPath.l3Id) {
          categoryId = targetPath.l3Id;
        }

        if (categoryId) {
          await categoriesAPI.updateCategory(parseInt(categoryId, 10), {
            name: inputValue,
            slug: inputValue.toLowerCase().replace(/\s+/g, '-'),
            visibility: inputVisibility,
          });
        }
      }

      // Reload categories from backend with type filter
      const response = await categoriesAPI.getAllCategories(false, activeTab === 'note' ? 'note' : 'collection');
      if (response.categories) {
        setCategories(response.categories);
      }

      setIsModalOpen(false);
    } catch (error) {
      console.error('Category operation failed:', error);
      alert('操作失败：' + (error instanceof Error ? error.message : '未知错误'));
    }
  };

  const handleDelete = async (level: 1 | 2 | 3, path: { l1Id?: string; l2Id?: string; l3Id?: string }) => {
    if (!window.confirm('确定要删除这个分类吗？相关内容将变为无分类状态或报错。')) return;

    try {
      // Determine which category ID to delete
      let categoryId: string | undefined;
      if (level === 1 && path.l1Id) {
        categoryId = path.l1Id;
      } else if (level === 2 && path.l2Id) {
        categoryId = path.l2Id;
      } else if (level === 3 && path.l3Id) {
        categoryId = path.l3Id;
      }

      if (categoryId) {
        await categoriesAPI.deleteCategory(parseInt(categoryId, 10));

        // Reload categories from backend with type filter
        const response = await categoriesAPI.getAllCategories(false, activeTab === 'note' ? 'note' : 'collection');
        if (response.categories) {
          setCategories(response.categories);
        }

        alert('删除成功！');
      }
    } catch (error) {
      console.error('Delete category failed:', error);
      alert('删除失败：' + (error instanceof Error ? error.message : '未知错误'));
    }
  };

  const handleMoveUp = async (level: 1 | 2 | 3, path: { l1Id?: string; l2Id?: string; l3Id?: string }) => {
    try {
      let targetId: string | undefined;
      let siblings: any[] = [];
      let currentIndex = -1;

      if (level === 1 && path.l1Id) {
        targetId = path.l1Id;
        siblings = categories;
        currentIndex = siblings.findIndex(c => c.id === path.l1Id);
      } else if (level === 2 && path.l2Id) {
        targetId = path.l2Id;
        const l1 = categories.find(c => c.id === path.l1Id);
        if (l1 && l1.children) {
          siblings = l1.children;
          currentIndex = siblings.findIndex(c => c.id === path.l2Id);
        }
      } else if (level === 3 && path.l3Id) {
        targetId = path.l3Id;
        const l1 = categories.find(c => c.id === path.l1Id);
        const l2 = l1?.children?.find(c => c.id === path.l2Id);
        if (l2 && l2.children) {
          siblings = l2.children;
          currentIndex = siblings.findIndex(c => c.id === path.l3Id);
        }
      }

      if (currentIndex <= 0 || !targetId || siblings.length === 0) return; // Already at top or not found

      // Initialize sortOrder if needed (when all are 0 or undefined)
      const needsInit = siblings.every(s => (s.sortOrder === undefined || s.sortOrder === null || s.sortOrder === 0));
      if (needsInit) {
        console.log('Initializing sortOrder for siblings:', siblings.map(s => s.name));
        for (let i = 0; i < siblings.length; i++) {
          await categoriesAPI.updateCategory(parseInt(siblings[i].id, 10), { sortOrder: i });
        }
        // Reload to get updated sortOrder values
        const tempResponse = await categoriesAPI.getAllCategories(false, activeTab === 'note' ? 'note' : 'collection');
        if (tempResponse.categories) {
          setCategories(tempResponse.categories);
          // Re-find siblings with updated sortOrder
          if (level === 1) {
            siblings = tempResponse.categories;
          } else if (level === 2) {
            const l1 = tempResponse.categories.find((c: any) => c.id === path.l1Id);
            siblings = l1?.children || [];
          } else if (level === 3) {
            const l1 = tempResponse.categories.find((c: any) => c.id === path.l1Id);
            const l2 = l1?.children?.find((c: any) => c.id === path.l2Id);
            siblings = l2?.children || [];
          }
          currentIndex = siblings.findIndex((c: any) => c.id === targetId);
          if (currentIndex <= 0) return; // Recheck after reload
        }
      }

      // Swap sortOrder with previous sibling
      const prevSibling = siblings[currentIndex - 1];
      const current = siblings[currentIndex];
      const tempOrder = current.sortOrder !== undefined ? current.sortOrder : currentIndex;
      const prevOrder = prevSibling.sortOrder !== undefined ? prevSibling.sortOrder : currentIndex - 1;

      await categoriesAPI.updateCategory(parseInt(current.id, 10), { sortOrder: prevOrder });
      await categoriesAPI.updateCategory(parseInt(prevSibling.id, 10), { sortOrder: tempOrder });

      // Reload categories
      const response = await categoriesAPI.getAllCategories(false, activeTab === 'note' ? 'note' : 'collection');
      if (response.categories) {
        setCategories(response.categories);
      }
    } catch (error) {
      console.error('Move up failed:', error);
      alert('移动失败：' + (error instanceof Error ? error.message : '未知错误'));
    }
  };

  const handleMoveDown = async (level: 1 | 2 | 3, path: { l1Id?: string; l2Id?: string; l3Id?: string }) => {
    try {
      let targetId: string | undefined;
      let siblings: any[] = [];
      let currentIndex = -1;

      if (level === 1 && path.l1Id) {
        targetId = path.l1Id;
        siblings = categories;
        currentIndex = siblings.findIndex(c => c.id === path.l1Id);
      } else if (level === 2 && path.l2Id) {
        targetId = path.l2Id;
        const l1 = categories.find(c => c.id === path.l1Id);
        if (l1 && l1.children) {
          siblings = l1.children;
          currentIndex = siblings.findIndex(c => c.id === path.l2Id);
        }
      } else if (level === 3 && path.l3Id) {
        targetId = path.l3Id;
        const l1 = categories.find(c => c.id === path.l1Id);
        const l2 = l1?.children?.find(c => c.id === path.l2Id);
        if (l2 && l2.children) {
          siblings = l2.children;
          currentIndex = siblings.findIndex(c => c.id === path.l3Id);
        }
      }

      if (currentIndex === -1 || currentIndex >= siblings.length - 1 || !targetId || siblings.length === 0) return; // Already at bottom or not found

      // Initialize sortOrder if needed (when all are 0 or undefined)
      const needsInit = siblings.every(s => (s.sortOrder === undefined || s.sortOrder === null || s.sortOrder === 0));
      if (needsInit) {
        console.log('Initializing sortOrder for siblings:', siblings.map(s => s.name));
        for (let i = 0; i < siblings.length; i++) {
          await categoriesAPI.updateCategory(parseInt(siblings[i].id, 10), { sortOrder: i });
        }
        // Reload to get updated sortOrder values
        const tempResponse = await categoriesAPI.getAllCategories(false, activeTab === 'note' ? 'note' : 'collection');
        if (tempResponse.categories) {
          setCategories(tempResponse.categories);
          // Re-find siblings with updated sortOrder
          if (level === 1) {
            siblings = tempResponse.categories;
          } else if (level === 2) {
            const l1 = tempResponse.categories.find((c: any) => c.id === path.l1Id);
            siblings = l1?.children || [];
          } else if (level === 3) {
            const l1 = tempResponse.categories.find((c: any) => c.id === path.l1Id);
            const l2 = l1?.children?.find((c: any) => c.id === path.l2Id);
            siblings = l2?.children || [];
          }
          currentIndex = siblings.findIndex((c: any) => c.id === targetId);
          if (currentIndex === -1 || currentIndex >= siblings.length - 1) return; // Recheck after reload
        }
      }

      // Swap sortOrder with next sibling
      const nextSibling = siblings[currentIndex + 1];
      const current = siblings[currentIndex];
      const tempOrder = current.sortOrder !== undefined ? current.sortOrder : currentIndex;
      const nextOrder = nextSibling.sortOrder !== undefined ? nextSibling.sortOrder : currentIndex + 1;

      await categoriesAPI.updateCategory(parseInt(current.id, 10), { sortOrder: nextOrder });
      await categoriesAPI.updateCategory(parseInt(nextSibling.id, 10), { sortOrder: tempOrder });

      // Reload categories
      const response = await categoriesAPI.getAllCategories(false, activeTab === 'note' ? 'note' : 'collection');
      if (response.categories) {
        setCategories(response.categories);
      }
    } catch (error) {
      console.error('Move down failed:', error);
      alert('移动失败：' + (error instanceof Error ? error.message : '未知错误'));
    }
  };

  const getVisibilityIcon = (v: VisibilityLevel) => {
    switch(v) {
      case 'SuperAdmin': return 'stars';
      case 'Admin': return 'shield_person';
      case 'User': return 'person_check';
      case 'Guest': return 'person_search';
      default: return 'public';
    }
  };

  const getVisibilityColor = (v: VisibilityLevel) => {
    switch(v) {
      case 'SuperAdmin': return 'text-purple-500';
      case 'Admin': return 'text-blue-500';
      case 'User': return 'text-orange-500';
      case 'Guest': return 'text-emerald-500';
      default: return 'text-gray-400';
    }
  };

  return (
    <div className="flex flex-col h-full overflow-hidden bg-background-light dark:bg-background-dark font-display relative">
      <header className="py-8 px-8 md:px-12 w-full max-w-[1000px] mx-auto flex flex-col md:flex-row md:items-center justify-between gap-6 shrink-0">
        <div className="flex flex-col gap-1">
          <h1 className="text-3xl font-black text-text-main dark:text-white tracking-tight">架构与权限管理</h1>
          <p className="text-text-muted text-sm font-medium">配置目录结构及继承权限 (目录权限 {'>'} 内容权限)</p>
        </div>
        <button onClick={() => openModal('add', 1, {})} className="h-11 px-6 bg-primary text-white text-sm font-bold rounded-xl shadow-lg shadow-primary/20 hover:translate-y-[-1px] transition-all">新增一级分类</button>
      </header>

      <div className="flex-1 overflow-y-auto px-8 md:px-12 pb-20 w-full max-w-[1000px] mx-auto">
        <div className="flex gap-1 p-1 bg-gray-100 dark:bg-white/5 rounded-2xl mb-10 w-fit">
          <button onClick={() => setActiveTab('note')} className={`px-8 py-2.5 rounded-xl text-sm font-bold transition-all ${activeTab === 'note' ? 'bg-white dark:bg-surface-dark text-primary shadow-sm' : 'text-text-muted hover:text-text-main'}`}>笔记目录配置</button>
          <button onClick={() => setActiveTab('collection')} className={`px-8 py-2.5 rounded-xl text-sm font-bold transition-all ${activeTab === 'collection' ? 'bg-white dark:bg-surface-dark text-primary shadow-sm' : 'text-text-muted hover:text-text-main'}`}>收藏目录配置</button>
        </div>

        <div className="space-y-8">
          {categories.map((l1) => (
            <div key={l1.id} className="bg-white dark:bg-surface-dark rounded-[2.5rem] p-8 shadow-soft border border-gray-100 dark:border-gray-800 animate-fade-in relative overflow-hidden">
              <div className="absolute top-0 right-0 w-24 h-24 bg-primary/5 rounded-full -mr-12 -mt-12 blur-2xl pointer-events-none" />
              
              <div className="flex items-center justify-between mb-8 group relative z-10">
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 bg-primary/10 rounded-xl flex items-center justify-center text-primary font-black shadow-inner">L1</div>
                  <div>
                    <h3 className="text-xl font-black text-text-main dark:text-white flex items-center gap-2">
                      {l1.name}
                      <span className={`material-symbols-outlined text-[18px] ${getVisibilityColor(l1.visibility)}`} title={l1.visibility}>{getVisibilityIcon(l1.visibility)}</span>
                    </h3>
                    <p className="text-[10px] font-black text-text-muted uppercase tracking-widest mt-0.5">Permission: {l1.visibility}</p>
                  </div>
                </div>
                <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button onClick={() => handleMoveUp(1, { l1Id: l1.id })} className="p-2 text-text-muted hover:text-primary rounded-xl transition-all" title="上移"><span className="material-symbols-outlined text-[20px]">arrow_upward</span></button>
                  <button onClick={() => handleMoveDown(1, { l1Id: l1.id })} className="p-2 text-text-muted hover:text-primary rounded-xl transition-all" title="下移"><span className="material-symbols-outlined text-[20px]">arrow_downward</span></button>
                  <div className="w-px h-6 bg-gray-200 dark:bg-gray-700 mx-1" />
                  <button onClick={() => openModal('add', 2, { l1Id: l1.id })} className="p-2 text-primary hover:bg-primary/5 rounded-xl transition-all" title="添加二级分类"><span className="material-symbols-outlined text-[20px]">add</span></button>
                  <button onClick={() => openModal('edit', 1, { l1Id: l1.id }, l1.name, l1.visibility)} className="p-2 text-text-muted hover:text-secondary rounded-xl transition-all" title="编辑"><span className="material-symbols-outlined text-[20px]">edit</span></button>
                  <button onClick={() => handleDelete(1, { l1Id: l1.id })} className="p-2 text-text-muted hover:text-red-500 rounded-xl transition-all" title="删除"><span className="material-symbols-outlined text-[20px]">delete</span></button>
                </div>
              </div>

              <div className="space-y-6 ml-4">
                {l1.children.map(l2 => (
                  <div key={l2.id} className="relative pl-6 border-l-2 border-gray-100 dark:border-gray-800/50 group/l2">
                    <div className="flex items-center justify-between mb-4">
                      <div className="flex items-center gap-2">
                        <span className="material-symbols-outlined text-gray-300 dark:text-gray-600 text-[18px]">subdirectory_arrow_right</span>
                        <div>
                          <h4 className="font-black text-text-main dark:text-gray-200 flex items-center gap-1.5">
                            {l2.name}
                            <span className={`material-symbols-outlined text-[16px] ${getVisibilityColor(l2.visibility)}`} title={l2.visibility}>{getVisibilityIcon(l2.visibility)}</span>
                          </h4>
                        </div>
                      </div>
                      <div className="flex items-center gap-1 opacity-0 group-hover/l2:opacity-100 transition-opacity">
                        <button onClick={() => handleMoveUp(2, { l1Id: l1.id, l2Id: l2.id })} className="p-1.5 text-text-muted hover:text-primary rounded-lg transition-all" title="上移"><span className="material-symbols-outlined text-[18px]">arrow_upward</span></button>
                        <button onClick={() => handleMoveDown(2, { l1Id: l1.id, l2Id: l2.id })} className="p-1.5 text-text-muted hover:text-primary rounded-lg transition-all" title="下移"><span className="material-symbols-outlined text-[18px]">arrow_downward</span></button>
                        <div className="w-px h-5 bg-gray-200 dark:bg-gray-700 mx-0.5" />
                        <button onClick={() => openModal('add', 3, { l1Id: l1.id, l2Id: l2.id })} className="p-1.5 text-primary hover:bg-primary/5 rounded-lg"><span className="material-symbols-outlined text-[18px]">add</span></button>
                        <button onClick={() => openModal('edit', 2, { l1Id: l1.id, l2Id: l2.id }, l2.name, l2.visibility)} className="p-1.5 text-text-muted hover:text-secondary rounded-lg"><span className="material-symbols-outlined text-[18px]">edit</span></button>
                        <button onClick={() => handleDelete(2, { l1Id: l1.id, l2Id: l2.id })} className="p-1.5 text-text-muted hover:text-red-500 rounded-lg"><span className="material-symbols-outlined text-[18px]">delete</span></button>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2 ml-7">
                      {l2.children.map(l3 => (
                        <div key={l3.id} className="flex items-center gap-2 px-3 py-1.5 bg-gray-50 dark:bg-white/5 rounded-xl border border-gray-100 dark:border-gray-800 group/l3 hover:border-primary/30 transition-all">
                          <span className={`material-symbols-outlined text-[14px] ${getVisibilityColor(l3.visibility)}`}>{getVisibilityIcon(l3.visibility)}</span>
                          <span className="text-xs font-bold text-text-main dark:text-gray-300">{l3.name}</span>
                          <div className="flex items-center gap-0.5">
                             <button onClick={() => handleMoveUp(3, { l1Id: l1.id, l2Id: l2.id, l3Id: l3.id })} className="opacity-0 group-hover/l3:opacity-100 p-0.5 text-gray-400 hover:text-primary transition-all" title="上移"><span className="material-symbols-outlined text-[14px]">arrow_upward</span></button>
                             <button onClick={() => handleMoveDown(3, { l1Id: l1.id, l2Id: l2.id, l3Id: l3.id })} className="opacity-0 group-hover/l3:opacity-100 p-0.5 text-gray-400 hover:text-primary transition-all" title="下移"><span className="material-symbols-outlined text-[14px]">arrow_downward</span></button>
                             <div className="w-px h-3 bg-gray-300 dark:bg-gray-600 mx-0.5 opacity-0 group-hover/l3:opacity-100" />
                             <button onClick={() => openModal('edit', 3, { l1Id: l1.id, l2Id: l2.id, l3Id: l3.id }, l3.name, l3.visibility)} className="opacity-0 group-hover/l3:opacity-100 p-0.5 text-gray-400 hover:text-secondary transition-all"><span className="material-symbols-outlined text-[14px]">edit</span></button>
                             <button onClick={() => handleDelete(3, { l1Id: l1.id, l2Id: l2.id, l3Id: l3.id })} className="opacity-0 group-hover/l3:opacity-100 p-0.5 text-gray-400 hover:text-red-500 transition-all"><span className="material-symbols-outlined text-[14px]">close</span></button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-md animate-fade-in" onClick={() => setIsModalOpen(false)} />
          <div className="relative bg-white dark:bg-surface-dark rounded-[2.5rem] shadow-2xl p-10 w-full max-w-md animate-scale-in border border-white/10">
            <h2 className="text-2xl font-black text-text-main dark:text-white mb-8 tracking-tight">{modalMode === 'add' ? `新增 L${modalLevel} 分类` : `编辑 L${modalLevel} 分类`}</h2>
            <div className="space-y-6">
              <div className="space-y-1">
                <label className="text-[10px] font-black text-text-muted uppercase tracking-widest ml-1">分类名称 *</label>
                <input type="text" autoFocus value={inputValue} onChange={e => setInputValue(e.target.value)} className="w-full p-4 bg-gray-50 dark:bg-white/5 border-none rounded-2xl focus:ring-2 focus:ring-primary outline-none text-text-main dark:text-white font-black" placeholder="输入名称..." />
              </div>
              
              <div className="space-y-1">
                <label className="text-[10px] font-black text-text-muted uppercase tracking-widest ml-1">可见性权限配置 (继承至子级及内容)</label>
                <div className="grid grid-cols-1 gap-2">
                  {visibilityOptions.map(opt => (
                    <button 
                      key={opt}
                      onClick={() => setInputVisibility(opt)}
                      className={`flex items-center justify-between p-3 rounded-xl border transition-all ${inputVisibility === opt ? 'bg-primary/5 border-primary text-primary' : 'bg-gray-50 dark:bg-white/5 border-transparent text-text-muted hover:border-gray-200'}`}
                    >
                      <div className="flex items-center gap-2">
                        <span className={`material-symbols-outlined text-[18px] ${inputVisibility === opt ? '' : 'opacity-40'}`}>{getVisibilityIcon(opt)}</span>
                        <span className="text-xs font-bold">{opt}</span>
                      </div>
                      {inputVisibility === opt && <span className="material-symbols-outlined text-[18px] fill">check_circle</span>}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex gap-4 pt-6">
                <button onClick={() => setIsModalOpen(false)} className="flex-1 py-4 bg-gray-100 dark:bg-white/5 text-text-muted font-bold rounded-2xl">取消</button>
                <button onClick={handleConfirm} className="flex-1 py-4 bg-primary text-white font-black rounded-2xl shadow-xl shadow-primary/20">确认保存</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminCategoriesView;
