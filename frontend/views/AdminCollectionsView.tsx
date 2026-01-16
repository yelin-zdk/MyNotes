
import React, { useState, useMemo } from 'react';
import { View, CollectionItem, VisibilityLevel, CategoryLevel1 } from '../types';
import CollectionPreviewModal from '../components/CollectionPreviewModal';

interface AdminCollectionsViewProps {
  collections: CollectionItem[];
  categoryHierarchy: CategoryLevel1[];
  onNavigate: (view: View, id?: string) => void;
  onDeleteCollection: (id: string) => Promise<void>;
}

const AdminCollectionsView: React.FC<AdminCollectionsViewProps> = ({ collections, categoryHierarchy, onNavigate, onDeleteCollection }) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedL1, setSelectedL1] = useState<string | null>(null);
  const [selectedL2, setSelectedL2] = useState<string | null>(null);
  const [selectedL3, setSelectedL3] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [itemsPerPage, setItemsPerPage] = useState<number>(10);
  const [previewItem, setPreviewItem] = useState<CollectionItem | null>(null);

  // 筛选收藏
  const filteredCollections = useMemo(() => {
    return collections.filter(collection => {
      // 搜索筛选 - 搜索标题和描述
      if (searchQuery) {
        const query = searchQuery.toLowerCase();
        const matchesTitle = collection.title.toLowerCase().includes(query);
        const matchesDescription = collection.description?.toLowerCase().includes(query);

        if (!matchesTitle && !matchesDescription) {
          return false;
        }
      }

      // 分类筛选
      if (selectedL1) {
        const l1Item = categoryHierarchy.find(l => l.name === selectedL1);
        const l2Item = l1Item?.children.find(l => l.name === selectedL2);

        if (selectedL3) {
          return collection.category === selectedL3;
        } else if (selectedL2) {
          return l2Item?.children.some(l3 => l3.name === collection.category) || collection.category === selectedL2;
        } else {
          return collection.category === selectedL1 || l1Item?.children.some(l2 =>
            l2.name === collection.category || l2.children.some(l3 => l3.name === collection.category)
          ) || false;
        }
      }

      return true;
    });
  }, [collections, searchQuery, selectedL1, selectedL2, selectedL3, categoryHierarchy]);

  // 分页计算
  const totalPages = Math.ceil(filteredCollections.length / itemsPerPage);
  const paginatedCollections = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    return filteredCollections.slice(startIndex, endIndex);
  }, [filteredCollections, currentPage, itemsPerPage]);

  // 当筛选条件改变时重置到第一页
  React.useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, selectedL1, selectedL2, selectedL3, itemsPerPage]);

  const getVisibilityBadge = (v: VisibilityLevel) => {
    switch (v) {
      case 'Public': return 'bg-emerald-50 text-emerald-600 border-emerald-100';
      case 'Guest': return 'bg-blue-50 text-blue-600 border-blue-100';
      case 'User': return 'bg-blue-50 text-blue-600 border-blue-100';
      case 'Admin': return 'bg-orange-50 text-orange-600 border-orange-100';
      case 'SuperAdmin': return 'bg-purple-50 text-purple-600 border-purple-100';
    }
  };

  const getVisibilityLabel = (v: VisibilityLevel) => {
    switch (v) {
      case 'Public': return '公开';
      case 'Guest': return '访客';
      case 'User': return '用户';
      case 'Admin': return '管理';
      case 'SuperAdmin': return '超级';
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'draft': return 'bg-yellow-50 text-yellow-600 border-yellow-100';
      case 'published': return 'bg-green-50 text-green-600 border-green-100';
      case 'archived': return 'bg-gray-50 text-gray-600 border-gray-100';
      default: return 'bg-gray-50 text-gray-600 border-gray-100';
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'draft': return '草稿';
      case 'published': return '已发布';
      case 'archived': return '已归档';
      default: return '未知';
    }
  };

  return (
    <div className="flex flex-col h-full overflow-hidden bg-background-light dark:bg-background-dark">
      <header className="py-8 px-8 md:px-12 w-full max-w-[1400px] mx-auto flex flex-col md:flex-row md:items-center justify-between gap-6 shrink-0">
        <div className="flex flex-col gap-1">
          <h1 className="font-display text-3xl md:text-4xl font-black text-text-main dark:text-white tracking-tight">收藏管理</h1>
          <p className="text-text-muted text-base font-light">配置与维护您的数字化资源</p>
        </div>
        <button 
          onClick={() => onNavigate(View.ADMIN_COLLECTION_EDITOR)}
          className="flex items-center justify-center gap-2 h-11 px-6 bg-primary hover:bg-primary-hover text-white text-sm font-bold rounded-lg shadow-lg shadow-primary/20 transition-all hover:translate-y-[-1px]"
        >
          <span className="material-symbols-outlined" style={{ fontSize: '20px' }}>add</span>
          <span>添加收藏</span>
        </button>
      </header>

      <div className="px-8 md:px-12 w-full max-w-[1400px] mx-auto mb-6 space-y-4">
        {/* 搜索框和统计 */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-white dark:bg-surface-dark p-6 rounded-2xl shadow-soft border border-gray-100 dark:border-gray-800">
          <div className="relative flex-1 w-full sm:max-w-md">
            <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-text-muted text-[20px]">search</span>
            <input
              type="text"
              placeholder="搜索收藏..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-12 pr-4 py-3 bg-gray-50 dark:bg-gray-800 border-none rounded-xl text-sm focus:ring-2 focus:ring-primary outline-none transition-all"
            />
          </div>

          <div className="text-sm text-text-muted">
            共 <span className="font-bold text-primary">{filteredCollections.length}</span> 个收藏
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

          {selectedL1 && categoryHierarchy.find(l => l.name === selectedL1)?.children && categoryHierarchy.find(l => l.name === selectedL1)!.children.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 p-4 pt-0">
              {categoryHierarchy.find(l => l.name === selectedL1)!.children.map(l2 => (
                <button
                  key={l2.id}
                  onClick={() => { setSelectedL2(l2.name); setSelectedL3(null); }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${selectedL2 === l2.name ? 'bg-secondary text-white shadow-md' : 'bg-gray-100 dark:bg-gray-800 text-text-muted hover:text-secondary hover:bg-secondary/10'}`}
                >
                  {l2.name}
                </button>
              ))}
            </div>
          )}

          {selectedL2 && categoryHierarchy.find(l => l.name === selectedL1)?.children.find(l => l.name === selectedL2)?.children && categoryHierarchy.find(l => l.name === selectedL1)!.children.find(l => l.name === selectedL2)!.children.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 p-4 pt-0">
              {categoryHierarchy.find(l => l.name === selectedL1)!.children.find(l => l.name === selectedL2)!.children.map(l3 => (
                <button
                  key={l3.id}
                  onClick={() => setSelectedL3(l3.name)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${selectedL3 === l3.name ? 'bg-accent text-white shadow-md' : 'bg-gray-50 dark:bg-gray-900 text-text-muted hover:text-accent hover:bg-accent/10'}`}
                >
                  {l3.name}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-8 md:px-12 pb-12 w-full max-w-[1400px] mx-auto">
        <div className="bg-white dark:bg-surface-dark rounded-2xl shadow-soft border border-gray-100 dark:border-gray-800 overflow-hidden">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-gray-100 dark:border-gray-800 bg-gray-50/50 dark:bg-white/5">
                <th className="py-4 px-6 text-xs font-bold text-text-muted uppercase tracking-wider w-[30%]">资源名称</th>
                <th className="py-4 px-6 text-xs font-bold text-text-muted uppercase tracking-wider w-[12%]">分类</th>
                <th className="py-4 px-6 text-xs font-bold text-text-muted uppercase tracking-wider w-[10%]">状态</th>
                <th className="py-4 px-6 text-xs font-bold text-text-muted uppercase tracking-wider w-[10%]">可见性</th>
                <th className="py-4 px-6 text-xs font-bold text-text-muted uppercase tracking-wider w-[8%]">类型</th>
                <th className="py-4 px-6 text-xs font-bold text-text-muted uppercase tracking-wider w-[10%]">添加日期</th>
                <th className="py-4 px-6 text-xs font-bold text-text-muted uppercase tracking-wider text-right w-[20%]">操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50 dark:divide-gray-800">
              {paginatedCollections.map(item => (
                <tr key={item.id} className="group hover:bg-primary/[0.02] transition-colors duration-150">
                  <td className="py-4 px-6">
                    <div className="flex flex-col min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-text-main dark:text-gray-100 text-sm truncate">{item.title}</span>
                        {item.attachments && item.attachments.length > 0 && (
                          <span className="flex items-center text-primary" title={`${item.attachments.length} 个附件`}>
                            <span className="material-symbols-outlined text-[14px]">attach_file</span>
                            <span className="text-[10px] font-bold">{item.attachments.length}</span>
                          </span>
                        )}
                      </div>
                      <span className="text-[10px] text-text-muted truncate">{item.url || (item.attachments && item.attachments.length > 0 ? `${item.attachments.length} 个本地附件` : '无直达链接')}</span>
                    </div>
                  </td>
                  <td className="py-4 px-6">
                    <span className="text-xs font-bold text-text-muted bg-gray-50 dark:bg-white/5 px-2 py-1 rounded-md">{item.category}</span>
                  </td>
                  <td className="py-4 px-6">
                    <span className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold border ${getStatusBadge(item.status || 'draft')}`}>
                      {getStatusLabel(item.status || 'draft')}
                    </span>
                  </td>
                  <td className="py-4 px-6">
                    <span className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold border ${getVisibilityBadge(item.visibility)}`}>
                      {getVisibilityLabel(item.visibility)}
                    </span>
                  </td>
                  <td className="py-4 px-6">
                    <span className="text-xs uppercase tracking-widest text-text-muted font-bold">{item.type}</span>
                  </td>
                  <td className="py-4 px-6">
                    <span className="text-xs text-text-muted">{item.dateAdded}</span>
                  </td>
                  <td className="py-4 px-6 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        onClick={() => setPreviewItem(item)}
                        className="px-3 py-1.5 rounded-lg bg-primary/5 text-primary hover:bg-primary/10 transition-all flex items-center gap-1.5 text-xs font-bold whitespace-nowrap"
                        title="查看详情"
                      >
                        <span className="material-symbols-outlined text-[16px]">visibility</span>
                        <span>查看详情</span>
                      </button>
                      <button
                        onClick={() => onNavigate(View.ADMIN_COLLECTION_EDITOR, item.id)}
                        className="p-1.5 text-gray-400 hover:text-secondary hover:bg-secondary/10 rounded transition-colors"
                        title="编辑"
                      >
                        <span className="material-symbols-outlined text-[18px]">edit</span>
                      </button>
                      <button
                        onClick={() => onDeleteCollection(item.id)}
                        className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded transition-colors"
                        title="删除收藏"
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

        {/* 分页控制 */}
        {filteredCollections.length > 0 && (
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
                第 {currentPage} / {totalPages} 页，共 {filteredCollections.length} 条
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

      <CollectionPreviewModal item={previewItem} onClose={() => setPreviewItem(null)} />
    </div>
  );
};

export default AdminCollectionsView;
