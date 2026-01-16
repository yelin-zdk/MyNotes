
import React, { useState, useMemo } from 'react';
import { View, CollectionItem, CategoryLevel1, VisibilityLevel } from '../types';
import CollectionPreviewModal from '../components/CollectionPreviewModal';
import AttachmentSelectModal from '../components/AttachmentSelectModal';

interface HandbookViewProps {
  collections: CollectionItem[];
  categories: CategoryLevel1[];
  onNavigate: (view: View, id?: string) => void;
}

const HandbookView: React.FC<HandbookViewProps> = ({ collections, categories: l1Data }) => {
  const [selectedL1, setSelectedL1] = useState<string | null>(null);
  const [selectedL2, setSelectedL2] = useState<string | null>(null);
  const [selectedL3, setSelectedL3] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [previewItem, setPreviewItem] = useState<CollectionItem | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [attachmentSelectItem, setAttachmentSelectItem] = useState<CollectionItem | null>(null);

  const l2Data = useMemo(() => l1Data.find(l1 => l1.name === selectedL1)?.children || [], [selectedL1, l1Data]);
  const l3Data = useMemo(() => l2Data.find(l2 => l2.name === selectedL2)?.children || [], [selectedL2]);

  const roleWeight: Record<string, number> = { 'Public': 0, 'Guest': 1, 'User': 2, 'Admin': 3, 'SuperAdmin': 4 };

  const getEffectiveVisibility = (item: CollectionItem) => {
    let maxWeight = roleWeight[item.visibility];
    let isInherited = false;

    for (const l1 of l1Data) {
      if (l1.name === item.category) {
        if (roleWeight[l1.visibility] > maxWeight) {
          maxWeight = roleWeight[l1.visibility];
          isInherited = true;
        }
        break;
      }
      for (const l2 of l1.children) {
        if (l2.name === item.category) {
          const catWeight = Math.max(roleWeight[l1.visibility], roleWeight[l2.visibility]);
          if (catWeight > maxWeight) {
            maxWeight = catWeight;
            isInherited = true;
          }
          break;
        }
        for (const l3 of l2.children) {
          if (l3.name === item.category) {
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

  const filteredCollections = useMemo(() => {
    return collections.filter(item => {
      // Search filter
      const matchesSearch = item.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
                            item.description.toLowerCase().includes(searchQuery.toLowerCase());
      if (!matchesSearch) return false;

      // Category filter
      if (!selectedL1) return true;
      const l1Item = l1Data.find(l => l.name === selectedL1);
      const l2Item = l1Item?.children.find(l => l.name === selectedL2);
      
      if (selectedL3) {
        return item.category === selectedL3;
      } else if (selectedL2) {
        return item.category === selectedL2 || l2Item?.children.some(l3 => l3.name === item.category) || false;
      } else {
        return item.category === selectedL1 || l1Item?.children.some(sub => item.category === sub.name || sub.children.some(l3 => l3.name === item.category)) || false;
      }
    });
  }, [collections, selectedL1, selectedL2, selectedL3, l1Data, searchQuery]);

  const getVisibilityColor = (v: VisibilityLevel) => {
    switch (v) {
      case 'Public': return 'text-emerald-500 bg-emerald-50 dark:bg-emerald-500/10';
      case 'Guest': return 'text-blue-500 bg-blue-50 dark:bg-blue-500/10';
      case 'User': return 'text-orange-500 bg-orange-50 dark:bg-orange-500/10';
      default: return 'text-purple-500 bg-purple-50 dark:bg-purple-500/10';
    }
  };

  const resetFilters = () => {
    setSearchQuery('');
    setSelectedL1(null);
    setSelectedL2(null);
    setSelectedL3(null);
  };

  const handleDownloadAttachment = (item: CollectionItem) => {
    if (!item.attachments || item.attachments.length === 0) {
      alert('该收藏没有附件');
      return;
    }

    // 如果只有一个附件，直接下载
    if (item.attachments.length === 1) {
      downloadSingleAttachment(item.attachments[0]);
    } else {
      // 多个附件，打开选择框
      setAttachmentSelectItem(item);
    }
  };

  const downloadSingleAttachment = (attachment: any) => {
    const downloadUrl = attachment.fileUrl || attachment.data;
    const fileName = attachment.originalName || attachment.fileName || attachment.name || `attachment_${attachment.id}`;

    if (!downloadUrl) {
      console.error('Invalid attachment data:', attachment);
      alert('附件数据无效，无法下载');
      return;
    }

    const link = document.createElement('a');
    link.href = downloadUrl;
    link.download = fileName;
    link.target = '_blank';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleBatchDownload = (attachments: any[]) => {
    // 批量下载选中的附件
    attachments.forEach((attachment, index) => {
      setTimeout(() => {
        downloadSingleAttachment(attachment);
      }, index * 300); // 间隔300ms下载，避免浏览器阻止
    });
  };

  return (
    <div className="h-full overflow-y-auto bg-background-light dark:bg-background-dark font-display">
      <div className="max-w-[1200px] mx-auto p-6 md:p-12 lg:p-16">
        <header className="mb-10 flex flex-col gap-6 animate-fade-in">
          <div className="relative w-full">
            <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-4">
              <span className="material-symbols-outlined text-gray-400">search</span>
            </div>
            <input 
              className="h-12 w-full rounded-xl border-none bg-surface-light dark:bg-surface-dark pl-11 pr-4 text-base shadow-sm ring-1 ring-black/5 dark:ring-white/10 placeholder:text-gray-400 focus:ring-2 focus:ring-primary outline-none transition-all" 
              placeholder="搜索收藏资源..." 
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div>
              <h1 className="text-4xl font-black text-text-main dark:text-white mb-4 tracking-tight">我的收藏</h1>
              <p className="text-lg text-text-muted max-w-2xl leading-relaxed">整理了我多年来收藏的各种优质资源。</p>
            </div>
            <div className="flex gap-2 p-1 bg-gray-100 dark:bg-white/5 rounded-xl border border-gray-200 dark:border-gray-800 self-end">
              <button onClick={() => setViewMode('grid')} className={`rounded-lg p-2 transition-all ${viewMode === 'grid' ? 'bg-white dark:bg-surface-dark text-primary shadow-sm' : 'text-gray-400'}`}><span className="material-symbols-outlined text-[20px]">grid_view</span></button>
              <button onClick={() => setViewMode('list')} className={`rounded-lg p-2 transition-all ${viewMode === 'list' ? 'bg-white dark:bg-surface-dark text-primary shadow-sm' : 'text-gray-400'}`}><span className="material-symbols-outlined text-[20px]">view_list</span></button>
            </div>
          </div>
        </header>

        <div className="flex flex-col rounded-2xl bg-white dark:bg-surface-dark shadow-soft ring-1 ring-black/5 dark:ring-white/5 overflow-hidden mb-12">
          <div className="flex flex-wrap items-center gap-2 p-4">
            <button onClick={() => { setSelectedL1(null); setSelectedL2(null); setSelectedL3(null); }} className={`px-4 py-1.5 rounded-full text-sm font-bold transition-all ${!selectedL1 ? 'bg-primary text-white shadow-lg' : 'text-text-muted hover:text-primary'}`}>全部</button>
            {l1Data.map(l1 => <button key={l1.id} onClick={() => { setSelectedL1(l1.name); setSelectedL2(null); setSelectedL3(null); }} className={`px-4 py-1.5 rounded-full text-sm font-bold transition-all ${selectedL1 === l1.name ? 'bg-primary text-white shadow-lg' : 'text-text-muted hover:text-primary'}`}>{l1.name}</button>)}
          </div>
          {selectedL1 && (
            <div className="flex flex-wrap items-center gap-2 p-4 border-t border-gray-100 dark:border-gray-800 animate-slide-down">
              <button onClick={() => { setSelectedL2(null); setSelectedL3(null); }} className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${!selectedL2 ? 'bg-primary/10 text-primary' : 'text-text-muted hover:text-primary'}`}>全部</button>
              {l2Data.map(l2 => <button key={l2.id} onClick={() => { setSelectedL2(l2.name); setSelectedL3(null); }} className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${selectedL2 === l2.name ? 'bg-primary/10 text-primary' : 'text-text-muted hover:text-primary'}`}>{l2.name}</button>)}
            </div>
          )}
          {selectedL2 && (
            <div className="flex flex-wrap items-center gap-2 p-4 border-t border-gray-100 dark:border-gray-800 animate-slide-down">
              <button onClick={() => setSelectedL3(null)} className={`px-3 py-1 rounded-md text-xs font-bold transition-all ${!selectedL3 ? 'bg-secondary text-white' : 'text-text-muted hover:text-secondary'}`}>全部</button>
              {l3Data.map(l3 => <button key={l3.id} onClick={() => setSelectedL3(l3.name)} className={`px-3 py-1 rounded-md text-xs font-bold transition-all ${selectedL3 === l3.name ? 'bg-secondary text-white' : 'text-text-muted hover:text-secondary'}`}>{l3.name}</button>)}
            </div>
          )}
        </div>

        {filteredCollections.length > 0 ? (
          <div className={viewMode === 'grid' ? "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8" : "space-y-4"}>
            {filteredCollections.map((item) => {
              const { level: effVis, isInherited } = getEffectiveVisibility(item);
              return (
                <div key={item.id} className="group flex flex-col p-8 bg-white dark:bg-surface-dark rounded-2xl shadow-soft border border-gray-100 dark:border-gray-800 transition-all animate-scale-in">
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex flex-wrap gap-2">
                      <span className="px-2.5 py-1 rounded-md bg-primary/5 text-[10px] font-bold text-primary uppercase tracking-widest border border-primary/10">{item.category}</span>
                      <div className={`flex items-center gap-1 px-2.5 py-1 text-[10px] font-bold rounded ${getVisibilityColor(effVis)}`}>
                        {isInherited && <span className="material-symbols-outlined text-[12px]">folder_shared</span>}
                        {effVis}
                      </div>
                    </div>
                    <button onClick={() => setPreviewItem(item)} className="px-3 py-1.5 rounded-lg bg-primary/5 text-primary hover:bg-primary/10 transition-all flex items-center gap-1.5 text-xs font-bold">
                      <span className="material-symbols-outlined text-[16px]">visibility</span>
                      <span>查看详情</span>
                    </button>
                  </div>
                  <h3 className="text-xl font-bold text-text-main dark:text-white mb-3 truncate">{item.title}</h3>
                  <p className="text-sm text-text-muted/80 leading-relaxed mb-8 flex-1 line-clamp-2">{item.description}</p>
                  <div className="mt-auto pt-4 border-t border-gray-50 dark:border-white/5 flex items-center justify-between">
                    <span className="text-[10px] font-black uppercase text-gray-400 tracking-tighter">{item.type}</span>
                    {item.type === 'link' ? (
                      <a href={item.url} target="_blank" rel="noopener noreferrer" className="text-primary hover:text-primary-hover flex items-center gap-1 text-sm font-bold">
                        访问资源 <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
                      </a>
                    ) : item.attachments && item.attachments.length > 0 ? (
                      <button onClick={() => handleDownloadAttachment(item)} className="text-primary hover:text-primary-hover flex items-center gap-1 text-sm font-bold">
                        下载附件 <span className="material-symbols-outlined text-[18px]">download</span>
                      </button>
                    ) : null}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="py-20 text-center flex flex-col items-center">
            <span className="material-symbols-outlined text-6xl text-gray-300 dark:text-gray-700 mb-4">folder_open</span>
            <p className="text-text-muted font-bold">未找到匹配的收藏内容</p>
            <button onClick={resetFilters} className="mt-4 text-primary font-bold hover:underline">清除所有筛选</button>
          </div>
        )}
        <CollectionPreviewModal item={previewItem} onClose={() => setPreviewItem(null)} />
        {attachmentSelectItem && (
          <AttachmentSelectModal
            attachments={attachmentSelectItem.attachments || []}
            onClose={() => setAttachmentSelectItem(null)}
            onDownload={handleBatchDownload}
          />
        )}
      </div>
    </div>
  );
};

export default HandbookView;
