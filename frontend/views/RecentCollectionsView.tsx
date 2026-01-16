
import React, { useState, useMemo } from 'react';
import { View, CollectionItem, VisibilityLevel, CategoryLevel1 } from '../types';
import CollectionPreviewModal from '../components/CollectionPreviewModal';
import AttachmentSelectModal from '../components/AttachmentSelectModal';

interface RecentCollectionsViewProps {
  collections: CollectionItem[];
  categories: CategoryLevel1[];
  onNavigate: (view: View, id?: string) => void;
}

const RecentCollectionsView: React.FC<RecentCollectionsViewProps> = ({ collections, categories: l1Data }) => {
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [previewItem, setPreviewItem] = useState<CollectionItem | null>(null);
  const [selectedL1, setSelectedL1] = useState<string | null>(null);
  const [selectedL2, setSelectedL2] = useState<string | null>(null);
  const [selectedL3, setSelectedL3] = useState<string | null>(null);
  const [attachmentSelectItem, setAttachmentSelectItem] = useState<CollectionItem | null>(null);

  const l2Data = useMemo(() => l1Data.find(l1 => l1.name === selectedL1)?.children || [], [selectedL1, l1Data]);
  const l3Data = useMemo(() => l2Data.find(l2 => l2.name === selectedL2)?.children || [], [selectedL2, l2Data]);

  const sortedCollections = useMemo(() => {
    let filtered = [...collections]
      .sort((a, b) => new Date(b.dateAdded).getTime() - new Date(a.dateAdded).getTime())
      .slice(0, 30);

    // Apply category filter
    if (selectedL1) {
      const l1Item = l1Data.find(l => l.name === selectedL1);
      const l2Item = l1Item?.children.find(l => l.name === selectedL2);

      filtered = filtered.filter(item => {
        if (selectedL3) {
          return item.category === selectedL3;
        } else if (selectedL2) {
          return item.category === selectedL2 || l2Item?.children.some(l3 => l3.name === item.category) || false;
        } else {
          return item.category === selectedL1 || l1Item?.children.some(l2 =>
            l2.name === item.category || l2.children.some(l3 => l3.name === item.category)
          ) || false;
        }
      });
    }

    return filtered;
  }, [collections, selectedL1, selectedL2, selectedL3, l1Data]);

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

  const getVisibilityColor = (v: VisibilityLevel) => {
    switch (v) {
      case 'Public': return 'text-emerald-500 bg-emerald-50 dark:bg-emerald-500/10';
      case 'Guest': return 'text-blue-500 bg-blue-50 dark:bg-blue-500/10';
      case 'User': return 'text-orange-500 bg-orange-50 dark:bg-orange-500/10';
      default: return 'text-purple-500 bg-purple-50 dark:bg-purple-500/10';
    }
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
      <div className="max-w-[1000px] mx-auto p-6 md:p-12 lg:p-16">
        <header className="mb-12 flex flex-col md:flex-row md:items-end justify-between gap-6 animate-fade-in">
          <div>
            <div className="flex items-center gap-3 mb-4">
               <span className="material-symbols-outlined text-secondary text-3xl">history</span>
               <h1 className="text-4xl font-black text-text-main dark:text-white tracking-tight">最近收藏</h1>
            </div>
            <p className="text-lg text-text-muted max-w-2xl leading-relaxed">展示最近更新的 30 条收藏。</p>
          </div>
          <div className="flex gap-2 p-1 bg-gray-100 dark:bg-white/5 rounded-xl border border-gray-200 dark:border-gray-800 shrink-0">
            <button
              onClick={() => setViewMode('grid')}
              className={`rounded-lg p-2 transition-all ${viewMode === 'grid' ? 'bg-white dark:bg-surface-dark text-primary shadow-sm' : 'text-gray-400 hover:text-gray-600 dark:hover:text-gray-200'}`}
            >
              <span className="material-symbols-outlined text-[20px]">grid_view</span>
            </button>
            <button
              onClick={() => setViewMode('list')}
              className={`rounded-lg p-2 transition-all ${viewMode === 'list' ? 'bg-white dark:bg-surface-dark text-primary shadow-sm' : 'text-gray-400 hover:text-gray-600 dark:hover:text-gray-200'}`}
            >
              <span className="material-symbols-outlined text-[20px]">view_list</span>
            </button>
          </div>
        </header>

        {/* Category Filter */}
        <div className="flex flex-col rounded-3xl bg-white dark:bg-surface-dark shadow-soft ring-1 ring-black/5 dark:ring-white/5 overflow-hidden border border-gray-100 dark:border-gray-800 mb-12">
          <div className="flex flex-wrap items-center gap-2 p-5">
            <button onClick={() => { setSelectedL1(null); setSelectedL2(null); setSelectedL3(null); }} className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider transition-all ${!selectedL1 ? 'bg-primary text-white shadow-lg shadow-primary/20' : 'text-text-muted hover:text-primary hover:bg-primary/5'}`}>全部</button>
            {l1Data.map(l1 => <button key={l1.id} onClick={() => { setSelectedL1(l1.name); setSelectedL2(null); setSelectedL3(null); }} className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider transition-all ${selectedL1 === l1.name ? 'bg-primary text-white shadow-lg shadow-primary/20' : 'text-text-muted hover:text-primary hover:bg-primary/5'}`}>{l1.name}</button>)}
          </div>
          {selectedL1 && l2Data.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 px-5 py-4 border-t border-gray-100 dark:border-gray-800 animate-slide-down">
              <button onClick={() => { setSelectedL2(null); setSelectedL3(null); }} className={`px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all ${!selectedL2 ? 'bg-primary/10 text-primary' : 'text-text-muted hover:text-primary'}`}>全部</button>
              {l2Data.map(l2 => <button key={l2.id} onClick={() => { setSelectedL2(l2.name); setSelectedL3(null); }} className={`px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all ${selectedL2 === l2.name ? 'bg-primary/10 text-primary' : 'text-text-muted hover:text-primary'}`}>{l2.name}</button>)}
            </div>
          )}
          {selectedL2 && l3Data.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 px-5 py-4 border-t border-gray-100 dark:border-gray-800 animate-slide-down">
              <button onClick={() => setSelectedL3(null)} className={`px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all ${!selectedL3 ? 'bg-secondary text-white shadow-sm' : 'text-text-muted hover:text-secondary'}`}>全部</button>
              {l3Data.map(l3 => <button key={l3.id} onClick={() => setSelectedL3(l3.name)} className={`px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all ${selectedL3 === l3.name ? 'bg-secondary text-white shadow-sm' : 'text-text-muted hover:text-secondary'}`}>{l3.name}</button>)}
            </div>
          )}
        </div>

        {viewMode === 'grid' ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {sortedCollections.map((item, idx) => {
              const { level: effVis, isInherited } = getEffectiveVisibility(item);
              return (
                <div 
                  key={item.id}
                  className="group relative flex flex-col p-6 bg-white dark:bg-surface-dark rounded-2xl shadow-soft border border-gray-100 dark:border-gray-800 transition-all hover:shadow-lg hover:-translate-y-1 animate-scale-in"
                  style={{ animationDelay: `${idx * 30}ms` }}
                >
                  <div className="flex justify-between items-start mb-4">
                    <div className="flex flex-wrap gap-2">
                      <span className="text-[10px] font-bold text-primary uppercase tracking-wider px-2 py-0.5 bg-primary/5 rounded border border-primary/10">{item.category}</span>
                      <div className={`flex items-center gap-1 px-2 py-0.5 text-[10px] font-bold rounded ${getVisibilityColor(effVis)}`}>
                         {isInherited && <span className="material-symbols-outlined text-[12px]">folder_shared</span>}
                         {effVis}
                      </div>
                    </div>
                    <button onClick={() => setPreviewItem(item)} className="px-3 py-1.5 rounded-lg bg-primary/5 text-primary hover:bg-primary/10 transition-all flex items-center gap-1.5 text-xs font-bold">
                      <span className="material-symbols-outlined text-[16px]">visibility</span>
                      <span>查看详情</span>
                    </button>
                  </div>
                  <h3 className="font-bold text-text-main dark:text-white truncate group-hover:text-primary transition-colors">{item.title}</h3>
                  <div className="flex items-center gap-2 mt-1 mb-4">
                    <span className="text-[10px] text-text-muted/60">{item.dateAdded}</span>
                    <span className="text-text-muted/30">•</span>
                    <span className="text-[10px] font-bold text-text-muted uppercase tracking-widest">{item.type}</span>
                  </div>
                  <p className="text-xs text-text-muted/70 line-clamp-2 italic mb-4">"{item.description}"</p>
                  {item.type === 'link' ? (
                    <a href={item.url} target="_blank" rel="noopener noreferrer" className="mt-auto w-full py-2 bg-gray-50 dark:bg-white/5 rounded-lg text-center text-xs font-bold text-text-muted hover:text-primary transition-colors">访问资源</a>
                  ) : item.attachments && item.attachments.length > 0 ? (
                    <button onClick={() => handleDownloadAttachment(item)} className="mt-auto w-full py-2 bg-gray-50 dark:bg-white/5 rounded-lg text-center text-xs font-bold text-text-muted hover:text-primary transition-colors">下载附件</button>
                  ) : null}
                </div>
              );
            })}
          </div>
        ) : (
          <div className="space-y-4">
            {sortedCollections.map((item, idx) => {
              const { level: effVis, isInherited } = getEffectiveVisibility(item);
              return (
                <div 
                  key={item.id}
                  className="group flex flex-col md:flex-row md:items-center gap-6 p-5 bg-white dark:bg-surface-dark rounded-2xl shadow-soft border border-gray-100 dark:border-gray-800 transition-all hover:bg-gray-50 dark:hover:bg-white/[0.02] animate-slide-down"
                  style={{ animationDelay: `${idx * 20}ms` }}
                >
                  <div className="flex items-center gap-4 flex-1 min-w-0">
                    <div className="min-w-0">
                      <div className="flex items-center gap-3">
                        <h3 className="font-bold text-text-main dark:text-white truncate group-hover:text-primary transition-colors">{item.title}</h3>
                        <div className={`flex items-center gap-1 px-1.5 py-0.5 text-[9px] font-bold rounded shrink-0 ${getVisibilityColor(effVis)}`}>
                           {isInherited && <span className="material-symbols-outlined text-[12px]">folder_shared</span>}
                           {effVis}
                        </div>
                      </div>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="px-1.5 py-0.5 bg-primary/5 text-primary text-[9px] font-bold uppercase rounded">{item.category}</span>
                        <span className="text-[10px] text-text-muted/60">{item.dateAdded}</span>
                        <span className="text-text-muted/30">•</span>
                        <span className="text-[10px] font-bold text-text-muted uppercase tracking-wider">{item.type}</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                     <button
                       onClick={() => setPreviewItem(item)}
                       className="px-3 py-2 rounded-xl bg-primary/5 text-primary text-xs font-bold hover:bg-primary/10 transition-all flex items-center gap-1.5"
                     >
                       <span className="material-symbols-outlined text-[16px]">visibility</span>
                       <span>查看详情</span>
                     </button>
                     {item.type === 'link' ? (
                       <a href={item.url} target="_blank" rel="noopener noreferrer" className="p-2.5 rounded-xl bg-gray-100 dark:bg-white/5 text-text-muted hover:text-primary transition-all" title="访问资源">
                         <span className="material-symbols-outlined text-[18px]">open_in_new</span>
                       </a>
                     ) : item.attachments && item.attachments.length > 0 ? (
                       <button onClick={() => handleDownloadAttachment(item)} className="p-2.5 rounded-xl bg-gray-100 dark:bg-white/5 text-text-muted hover:text-primary transition-all" title="下载附件">
                         <span className="material-symbols-outlined text-[18px]">download</span>
                       </button>
                     ) : null}
                  </div>
                </div>
              );
            })}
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

export default RecentCollectionsView;
