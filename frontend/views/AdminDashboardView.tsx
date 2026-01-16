
import React, { useState, useMemo } from 'react';
import { View, Note, VisibilityLevel, CategoryLevel1 } from '../types';

interface AdminDashboardViewProps {
  notes: Note[];
  categoryHierarchy: CategoryLevel1[];
  onNavigate: (view: View, id?: string) => void;
  onDeleteNote: (id: string) => Promise<void>;
}

const AdminDashboardView: React.FC<AdminDashboardViewProps> = ({ notes, categoryHierarchy, onNavigate, onDeleteNote }) => {
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedL1, setSelectedL1] = useState<string | null>(null);
  const [selectedL2, setSelectedL2] = useState<string | null>(null);
  const [selectedL3, setSelectedL3] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [itemsPerPage, setItemsPerPage] = useState<number>(10);

  const l2Data = useMemo(() => categoryHierarchy.find(l1 => l1.name === selectedL1)?.children || [], [selectedL1, categoryHierarchy]);
  const l3Data = useMemo(() => l2Data.find(l2 => l2.name === selectedL2)?.children || [], [selectedL2, l2Data]);
  const getVisibilityBadge = (v: VisibilityLevel) => {
    switch (v) {
      case 'Public': return 'bg-emerald-50 text-emerald-600 border-emerald-100';
      case 'User': return 'bg-blue-50 text-blue-600 border-blue-100';
      case 'Admin': return 'bg-orange-50 text-orange-600 border-orange-100';
      case 'SuperAdmin': return 'bg-purple-50 text-purple-600 border-purple-100';
    }
  };

  const getVisibilityLabel = (v: VisibilityLevel) => {
    switch (v) {
      case 'Public': return '公开';
      case 'User': return '用户';
      case 'Admin': return '管理';
      case 'SuperAdmin': return '超级';
    }
  };

  const roleWeight: Record<string, number> = { 'Public': 0, 'Guest': 1, 'User': 2, 'Admin': 3, 'SuperAdmin': 4 };

  // 计算笔记的有效可见性（考虑分类继承）
  const getEffectiveVisibility = (note: Note) => {
    let maxWeight = roleWeight[note.visibility];
    let isInherited = false;

    for (const l1 of categoryHierarchy) {
      if (l1.name === note.category) {
        if (roleWeight[l1.visibility] > maxWeight) {
          maxWeight = roleWeight[l1.visibility];
          isInherited = true;
        }
        break;
      }
      for (const l2 of l1.children) {
        if (l2.name === note.category) {
          const catWeight = Math.max(roleWeight[l1.visibility], roleWeight[l2.visibility]);
          if (catWeight > maxWeight) {
            maxWeight = catWeight;
            isInherited = true;
          }
          break;
        }
        for (const l3 of l2.children) {
          if (l3.name === note.category) {
            const catWeight = Math.max(roleWeight[l1.visibility], roleWeight[l2.visibility], roleWeight[l3.visibility]);
            if (catWeight > maxWeight) {
              maxWeight = catWeight;
              isInherited = true;
            }
            break;
          }
        }
      }
    }

    const levels: VisibilityLevel[] = ['Public', 'Guest', 'User', 'Admin', 'SuperAdmin'];
    return { level: levels[maxWeight] as VisibilityLevel, isInherited };
  };

  // 筛选笔记
  const filteredNotes = useMemo(() => {
    return notes.filter(note => {
      // 搜索筛选 - 搜索标题、摘要和内容
      if (searchQuery) {
        const query = searchQuery.toLowerCase();
        const matchesTitle = note.title.toLowerCase().includes(query);
        const matchesExcerpt = note.excerpt?.toLowerCase().includes(query);
        const matchesContent = note.content?.toLowerCase().includes(query);

        if (!matchesTitle && !matchesExcerpt && !matchesContent) {
          return false;
        }
      }

      // 分类筛选
      if (selectedL1) {
        const l1Item = categoryHierarchy.find(l => l.name === selectedL1);
        const l2Item = l1Item?.children.find(l => l.name === selectedL2);

        if (selectedL3) {
          return note.category === selectedL3;
        } else if (selectedL2) {
          return l2Item?.children.some(l3 => l3.name === note.category) || note.category === selectedL2;
        } else {
          return note.category === selectedL1 || l1Item?.children.some(l2 =>
            l2.name === note.category || l2.children.some(l3 => l3.name === note.category)
          ) || false;
        }
      }

      return true;
    });
  }, [notes, searchQuery, selectedL1, selectedL2, selectedL3, categoryHierarchy]);

  // 分页计算
  const totalPages = Math.ceil(filteredNotes.length / itemsPerPage);
  const paginatedNotes = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    return filteredNotes.slice(startIndex, endIndex);
  }, [filteredNotes, currentPage, itemsPerPage]);

  // 当筛选条件改变时重置到第一页
  React.useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, selectedL1, selectedL2, selectedL3, itemsPerPage]);

  return (
    <div className="flex flex-col h-full overflow-hidden bg-background-light dark:bg-background-dark">
      <header className="py-8 px-8 md:px-12 w-full max-w-[1400px] mx-auto flex flex-col md:flex-row md:items-center justify-between gap-6 shrink-0">
        <div className="flex flex-col gap-1">
          <h1 className="font-display text-3xl md:text-4xl font-black text-text-main dark:text-white tracking-tight">我的笔记</h1>
          <p className="text-text-muted text-base font-light">管理您的所有想法与草稿</p>
        </div>
        <button 
          onClick={() => onNavigate(View.ADMIN_EDITOR)}
          className="flex items-center justify-center gap-2 h-11 px-6 bg-primary hover:bg-primary-hover text-white text-sm font-bold rounded-lg shadow-lg shadow-primary/20 transition-all hover:translate-y-[-1px]"
        >
          <span className="material-symbols-outlined" style={{ fontSize: '20px' }}>add</span>
          <span>新建笔记</span>
        </button>
      </header>

      <div className="flex-1 overflow-y-auto px-8 md:px-12 pb-12 w-full max-w-[1400px] mx-auto">
        <div className="mb-6 flex flex-col gap-4">
          <div className="flex flex-wrap items-center gap-4">
            <div className="relative w-full max-w-md group">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <span className="material-symbols-outlined text-gray-400 group-focus-within:text-primary transition-colors" style={{ fontSize: '20px' }}>search</span>
              </div>
              <input
                className="block w-full pl-10 pr-4 py-2.5 bg-white dark:bg-surface-dark border border-gray-200 dark:border-gray-700 rounded-lg text-sm text-text-main dark:text-white outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all shadow-sm"
                placeholder="搜索笔记标题..."
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>

            <div className="text-sm text-text-muted">
              共 <span className="font-bold text-primary">{filteredNotes.length}</span> 篇笔记
            </div>
          </div>

          {/* 分层分类筛选器 */}
          <div className="flex flex-col rounded-2xl bg-white dark:bg-surface-dark shadow-soft ring-1 ring-black/5 dark:ring-white/5 overflow-hidden border border-gray-100 dark:border-gray-800">
            <div className="flex flex-wrap items-center gap-2 p-4">
              <button
                onClick={() => { setSelectedL1(null); setSelectedL2(null); setSelectedL3(null); }}
                className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider transition-all ${!selectedL1 ? 'bg-primary text-white shadow-lg shadow-primary/20' : 'text-text-muted hover:text-primary hover:bg-primary/5'}`}
              >
                全部
              </button>
              {categoryHierarchy.map(l1 => (
                <button
                  key={l1.id}
                  onClick={() => { setSelectedL1(l1.name); setSelectedL2(null); setSelectedL3(null); }}
                  className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider transition-all ${selectedL1 === l1.name ? 'bg-primary text-white shadow-lg shadow-primary/20' : 'text-text-muted hover:text-primary hover:bg-primary/5'}`}
                >
                  {l1.name}
                </button>
              ))}
            </div>
            {selectedL1 && l2Data.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 px-4 py-3 border-t border-gray-100 dark:border-gray-800 animate-slide-down">
                <button
                  onClick={() => { setSelectedL2(null); setSelectedL3(null); }}
                  className={`px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all ${!selectedL2 ? 'bg-primary/10 text-primary' : 'text-text-muted hover:text-primary'}`}
                >
                  全部
                </button>
                {l2Data.map(l2 => (
                  <button
                    key={l2.id}
                    onClick={() => { setSelectedL2(l2.name); setSelectedL3(null); }}
                    className={`px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all ${selectedL2 === l2.name ? 'bg-primary/10 text-primary' : 'text-text-muted hover:text-primary'}`}
                  >
                    {l2.name}
                  </button>
                ))}
              </div>
            )}
            {selectedL2 && l3Data.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 px-4 py-3 border-t border-gray-100 dark:border-gray-800 animate-slide-down">
                <button
                  onClick={() => setSelectedL3(null)}
                  className={`px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all ${!selectedL3 ? 'bg-secondary text-white shadow-sm' : 'text-text-muted hover:text-secondary'}`}
                >
                  全部
                </button>
                {l3Data.map(l3 => (
                  <button
                    key={l3.id}
                    onClick={() => setSelectedL3(l3.name)}
                    className={`px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all ${selectedL3 === l3.name ? 'bg-secondary text-white shadow-sm' : 'text-text-muted hover:text-secondary'}`}
                  >
                    {l3.name}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="bg-white dark:bg-surface-dark rounded-xl shadow-soft border border-gray-100 dark:border-gray-800 overflow-hidden">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-gray-100 dark:border-gray-800 bg-gray-50/50 dark:bg-white/5">
                <th className="py-4 px-6 text-xs font-bold text-text-muted uppercase tracking-wider w-[40%]">标题</th>
                <th className="py-4 px-6 text-xs font-bold text-text-muted uppercase tracking-wider w-[15%]">状态</th>
                <th className="py-4 px-6 text-xs font-bold text-text-muted uppercase tracking-wider w-[15%]">可见性</th>
                <th className="py-4 px-6 text-xs font-bold text-text-muted uppercase tracking-wider w-[15%]">日期</th>
                <th className="py-4 px-6 text-xs font-bold text-text-muted uppercase tracking-wider text-right w-[15%]">操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50 dark:divide-gray-800">
              {filteredNotes.length > 0 ? (
                paginatedNotes.map(note => {
                  const { level: effVis, isInherited } = getEffectiveVisibility(note);
                  return (
                    <tr key={note.id} className="group hover:bg-primary/[0.02] transition-colors duration-150">
                      <td className="py-4 px-6">
                        <div className="flex items-center gap-3">
                          <div className={`w-1 h-8 rounded-full ${note.status === 'published' ? 'bg-primary/20 group-hover:bg-primary' : 'bg-gray-200 group-hover:bg-gray-300'} transition-colors`}></div>
                          <div className="flex flex-col">
                            <span className="font-medium text-text-main dark:text-gray-100 text-sm md:text-base truncate">{note.title}</span>
                            {note.category && (
                              <span className="text-xs text-text-muted mt-0.5">分类: {note.category}</span>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="py-4 px-6">
                        <span className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold border ${
                          note.status === 'published'
                            ? 'bg-primary/10 text-primary border-primary/10'
                            : 'bg-gray-100 text-gray-600 border-gray-200 dark:bg-gray-800 dark:text-gray-400 dark:border-gray-700'
                        }`}>
                          {note.status === 'published' ? '已发布' : '草稿'}
                        </span>
                      </td>
                      <td className="py-4 px-6">
                        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold border ${getVisibilityBadge(effVis)}`}>
                          {isInherited && <span className="material-symbols-outlined text-[12px]">folder_shared</span>}
                          {getVisibilityLabel(effVis)}
                        </span>
                      </td>
                    <td className="py-4 px-6">
                      <span className="text-sm text-text-muted font-display">{note.date}</span>
                    </td>
                    <td className="py-4 px-6 text-right">
                      <div className="flex items-center justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button
                          onClick={() => onNavigate(View.ADMIN_EDITOR, note.id)}
                          className="p-1.5 text-gray-400 hover:text-secondary hover:bg-secondary/10 rounded transition-colors"
                        >
                          <span className="material-symbols-outlined" style={{ fontSize: '18px' }}>edit</span>
                        </button>
                        <button
                          onClick={() => onDeleteNote(note.id)}
                          className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded transition-colors"
                          title="删除笔记"
                        >
                          <span className="material-symbols-outlined" style={{ fontSize: '18px' }}>delete</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={5} className="py-12 text-center">
                    <div className="flex flex-col items-center gap-3">
                      <span className="material-symbols-outlined text-gray-300 dark:text-gray-700" style={{ fontSize: '48px' }}>search_off</span>
                      <p className="text-text-muted">没有找到匹配的笔记</p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* 分页控制 */}
        {filteredNotes.length > 0 && (
          <div className="mt-6 flex flex-col sm:flex-row items-center justify-between gap-4 bg-white dark:bg-surface-dark p-4 rounded-2xl shadow-soft border border-gray-100 dark:border-gray-800">
            {/* 每页条数选择器 */}
            <div className="flex items-center gap-2">
              <span className="text-sm text-text-muted">每页显示</span>
              <select
                value={itemsPerPage}
                onChange={(e) => setItemsPerPage(Number(e.target.value))}
                className="px-3 py-1.5 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-sm text-text-main dark:text-white outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all"
              >
                <option value={10}>10 条</option>
                <option value={20}>20 条</option>
                <option value={30}>30 条</option>
                <option value={40}>40 条</option>
                <option value={50}>50 条</option>
                <option value={100}>100 条</option>
              </select>
            </div>

            {/* 页码信息和导航 */}
            <div className="flex items-center gap-4">
              <span className="text-sm text-text-muted">
                第 {currentPage} / {totalPages} 页，共 {filteredNotes.length} 条
              </span>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                  disabled={currentPage === 1}
                  className="p-2 rounded-lg bg-gray-50 dark:bg-gray-800 text-text-main dark:text-white hover:bg-primary hover:text-white disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-gray-50 dark:disabled:hover:bg-gray-800 disabled:hover:text-text-main transition-all"
                  title="上一页"
                >
                  <span className="material-symbols-outlined" style={{ fontSize: '18px' }}>chevron_left</span>
                </button>

                <button
                  onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                  disabled={currentPage === totalPages}
                  className="p-2 rounded-lg bg-gray-50 dark:bg-gray-800 text-text-main dark:text-white hover:bg-primary hover:text-white disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-gray-50 dark:disabled:hover:bg-gray-800 disabled:hover:text-text-main transition-all"
                  title="下一页"
                >
                  <span className="material-symbols-outlined" style={{ fontSize: '18px' }}>chevron_right</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminDashboardView;
