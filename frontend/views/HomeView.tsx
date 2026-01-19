
import React, { useState, useMemo, useEffect, useRef } from 'react';
import { View, Note, CategoryLevel1, VisibilityLevel } from '../types';
import MasonryLayout from '../components/MasonryLayout';

interface HomeViewProps {
  notes: Note[];
  categories: CategoryLevel1[];
  onNavigate: (view: View, id?: string) => void;
  onLoadMore: () => void;
  hasMore: boolean;
  isLoading: boolean;
  cacheCount: number;
}

type ViewMode = 'grid' | 'list';

const HomeView: React.FC<HomeViewProps> = ({
  notes,
  categories: l1Data,
  onNavigate,
  onLoadMore,
  hasMore,
  isLoading,
  cacheCount
}) => {
  const [viewMode, setViewMode] = useState<ViewMode>('grid');
  const [searchQuery, setSearchQuery] = useState('');
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  const [selectedL1, setSelectedL1] = useState<string | null>(null);
  const [selectedL2, setSelectedL2] = useState<string | null>(null);
  const [selectedL3, setSelectedL3] = useState<string | null>(null);

  // 滚动加载监听
  useEffect(() => {
    const container = scrollContainerRef.current;
    if (!container) return;

    const handleScroll = () => {
      const { scrollTop, scrollHeight, clientHeight } = container;
      // 当滚动到距离底部200px时触发加载
      if (scrollHeight - scrollTop - clientHeight < 200 && hasMore && !isLoading) {
        onLoadMore();
      }
    };

    container.addEventListener('scroll', handleScroll);
    return () => container.removeEventListener('scroll', handleScroll);
  }, [hasMore, isLoading, onLoadMore]);

  const l2Data = useMemo(() => l1Data.find(l1 => l1.name === selectedL1)?.children || [], [selectedL1, l1Data]);
  const l3Data = useMemo(() => l2Data.find(l2 => l2.name === selectedL2)?.children || [], [selectedL2]);

  const roleWeight: Record<string, number> = { 'Public': 0, 'Guest': 1, 'User': 2, 'Admin': 3, 'SuperAdmin': 4 };

  const getEffectiveVisibility = (note: Note) => {
    let maxWeight = roleWeight[note.visibility];
    let isInherited = false;

    for (const l1 of l1Data) {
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

  const filteredNotes = useMemo(() => {
    return notes.filter(note => {
      // 搜索筛选 - 只搜索标题和摘要（不搜索 content，因为列表接口不返回 content）
      const matchesSearch = searchQuery
        ? note.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
          note.excerpt?.toLowerCase().includes(searchQuery.toLowerCase())
        : true;

      let matchesFilter = true;
      if (selectedL1) {
        const l1Item = l1Data.find(l => l.name === selectedL1);
        const l2Item = l1Item?.children.find(l => l.name === selectedL2);

        if (selectedL3) {
          matchesFilter = note.category === selectedL3;
        } else if (selectedL2) {
          matchesFilter = note.category === selectedL2 || l2Item?.children.some(l3 => l3.name === note.category) || false;
        } else {
          matchesFilter = note.category === selectedL1 || l1Item?.children.some(l2 =>
            l2.name === note.category || l2.children.some(l3 => l3.name === note.category)
          ) || false;
        }
      }

      return matchesSearch && matchesFilter;
    });
  }, [notes, searchQuery, selectedL1, selectedL2, selectedL3, l1Data]);

  const resetFilters = () => {
    setSearchQuery('');
    setSelectedL1(null);
    setSelectedL2(null);
    setSelectedL3(null);
  };

  const getVisibilityColor = (v: VisibilityLevel) => {
    switch (v) {
      case 'Public': return 'text-emerald-500 bg-emerald-50 dark:bg-emerald-500/10';
      case 'Guest': return 'text-blue-500 bg-blue-50 dark:bg-blue-500/10';
      case 'User': return 'text-orange-500 bg-orange-50 dark:bg-orange-500/10';
      default: return 'text-purple-500 bg-purple-50 dark:bg-purple-500/10';
    }
  };

  const renderNoteCard = (note: Note) => {
    const hasCover = !!note.coverImage;
    const { level: effVis, isInherited } = getEffectiveVisibility(note);

    if (viewMode === 'grid') {
      return (
        <article 
          key={note.id} 
          onClick={() => onNavigate(View.DETAIL, note.id)} 
          className={`group relative flex flex-col overflow-hidden rounded-[2rem] bg-surface-light dark:bg-surface-dark shadow-soft hover:shadow-2xl transition-all duration-500 cursor-pointer border border-gray-100 dark:border-gray-800 animate-scale-in`}
        >
          {hasCover && (
            <div className="aspect-[16/9] overflow-hidden bg-gray-100 dark:bg-white/5 relative">
              <img src={note.coverImage} className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110" alt={note.title} />
              <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
            </div>
          )}
          
          <div className={`flex flex-col flex-1 p-7 ${!hasCover ? 'border-t-4 border-t-primary/20 bg-gradient-to-br from-white to-primary/5 dark:from-surface-dark dark:to-primary/5' : ''}`}>
            <div className="flex items-center gap-2 mb-4">
              <span className="px-2.5 py-1 bg-primary/10 text-primary text-[9px] font-black uppercase tracking-widest rounded-lg border border-primary/10">{note.category}</span>
              <div className={`flex items-center gap-1 px-2.5 py-1 text-[9px] font-black uppercase tracking-widest rounded-lg ${getVisibilityColor(effVis)}`}>
                {isInherited && <span className="material-symbols-outlined text-[12px]">folder_shared</span>}
                {effVis}
              </div>
            </div>
            
            <h3 className="text-xl font-black text-text-main dark:text-white group-hover:text-primary transition-colors leading-tight mb-3">
              {note.title}
            </h3>
            
            <p className="text-sm text-text-muted dark:text-gray-400 line-clamp-3 mb-6 leading-relaxed">
              {note.excerpt}
            </p>
            
            <div className="mt-auto pt-5 border-t border-gray-100 dark:border-white/5 flex items-center justify-between text-[11px] font-black uppercase tracking-widest text-text-muted">
              <div className="flex items-center gap-4">
                <span className="flex items-center gap-1.5"><span className="material-symbols-outlined text-[16px]">calendar_today</span>{note.date}</span>
                <span className="flex items-center gap-1.5"><span className="material-symbols-outlined text-[16px]">schedule</span>{note.readTime}</span>
              </div>
              <span className="material-symbols-outlined text-[18px] opacity-0 group-hover:opacity-100 group-hover:translate-x-1 transition-all">arrow_forward</span>
            </div>
          </div>
        </article>
      );
    }

    return (
      <article 
        key={note.id} 
        onClick={() => onNavigate(View.DETAIL, note.id)} 
        className={`group relative flex flex-col md:flex-row gap-6 p-6 overflow-hidden rounded-2xl bg-surface-light dark:bg-surface-dark shadow-soft hover:shadow-lg transition-all cursor-pointer border border-gray-100 dark:border-gray-800 animate-slide-up`}
      >
        {hasCover && (
          <div className="w-full md:w-48 h-32 shrink-0 rounded-xl overflow-hidden bg-gray-100 dark:bg-white/5">
            <img src={note.coverImage} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700" alt={note.title} />
          </div>
        )}
        
        <div className="flex flex-col justify-center flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-2">
            <span className="px-2 py-0.5 bg-primary/10 text-primary text-[9px] font-black uppercase tracking-widest rounded-md">{note.category}</span>
            <div className={`flex items-center gap-1 px-2 py-0.5 text-[9px] font-black uppercase tracking-widest rounded-md ${getVisibilityColor(effVis)}`}>
               {isInherited && <span className="material-symbols-outlined text-[12px]">folder_shared</span>}
               {effVis}
            </div>
          </div>
          
          <h3 className="text-xl font-black text-text-main dark:text-white group-hover:text-primary transition-colors truncate mb-2">
            {note.title}
          </h3>
          
          <p className="text-sm text-text-muted line-clamp-1 mb-3">{note.excerpt}</p>
          
          <div className="flex items-center gap-4 text-[11px] font-bold text-gray-400">
            <span>{note.date}</span>
            <span className="w-1 h-1 rounded-full bg-gray-200" />
            <span>{note.readTime}</span>
          </div>
        </div>
      </article>
    );
  };

  return (
    <div ref={scrollContainerRef} className="h-full overflow-y-auto bg-background-light dark:bg-background-dark scroll-smooth">
      <div className="max-w-[1000px] mx-auto p-4 md:p-8 lg:p-12">
        <header className="mb-12 flex flex-col gap-6 animate-fade-in">
          <div className="relative w-full">
            <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-4">
              <span className="material-symbols-outlined text-gray-400">search</span>
            </div>
            <input
              className="h-12 w-full rounded-2xl border-none bg-white dark:bg-surface-dark pl-11 pr-4 text-base shadow-soft ring-1 ring-black/5 dark:ring-white/10 placeholder:text-gray-400 focus:ring-2 focus:ring-primary outline-none transition-all"
              placeholder="搜索笔记标题..."
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          <div className="flex items-end justify-between">
            <div>
              <h1 className="text-4xl font-black tracking-tight text-text-main dark:text-white mb-2">我的笔记</h1>
              <p className="text-lg text-text-muted dark:text-gray-400 leading-relaxed">
                记录思考、分享技术，见证每一个成长瞬间。
                {cacheCount > 0 && (
                  <span className="ml-2 text-sm text-primary">
                    (已缓存 {cacheCount} 条)
                  </span>
                )}
              </p>
            </div>
            <div className="hidden gap-2 sm:flex p-1.5 bg-gray-100/80 dark:bg-white/5 rounded-2xl border border-gray-200 dark:border-gray-800">
              <button onClick={() => setViewMode('grid')} className={`rounded-xl p-2.5 transition-all ${viewMode === 'grid' ? 'bg-white dark:bg-surface-dark text-primary shadow-soft ring-1 ring-black/5' : 'text-gray-400'}`}><span className="material-symbols-outlined text-[20px]">grid_view</span></button>
              <button onClick={() => setViewMode('list')} className={`rounded-xl p-2.5 transition-all ${viewMode === 'list' ? 'bg-white dark:bg-surface-dark text-primary shadow-soft ring-1 ring-black/5' : 'text-gray-400'}`}><span className="material-symbols-outlined text-[20px]">view_list</span></button>
            </div>
          </div>

          <div className="flex flex-col rounded-3xl bg-white dark:bg-surface-dark shadow-soft ring-1 ring-black/5 dark:ring-white/5 overflow-hidden border border-gray-100 dark:border-gray-800">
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
        </header>

        {filteredNotes.length > 0 ? (
          <>
            {viewMode === 'grid' ? (
              <>
                <MasonryLayout columns={1} gap="2.5rem" className="md:hidden">
                  {filteredNotes.map((note) => renderNoteCard(note))}
                </MasonryLayout>
                <MasonryLayout columns={2} gap="2.5rem" className="hidden md:block">
                  {filteredNotes.map((note) => renderNoteCard(note))}
                </MasonryLayout>
              </>
            ) : (
              <div className="flex flex-col gap-6">
                {filteredNotes.map((note) => renderNoteCard(note))}
              </div>
            )}

            {/* 加载状态提示 */}
            {isLoading && (
              <div className="py-12 text-center animate-fade-in">
                <div className="inline-flex items-center gap-3 px-6 py-3 bg-white dark:bg-surface-dark rounded-2xl shadow-soft">
                  <div className="animate-spin rounded-full h-5 w-5 border-2 border-primary border-t-transparent"></div>
                  <span className="text-sm font-medium text-text-muted">正在加载更多笔记...</span>
                </div>
              </div>
            )}

            {/* 没有更多数据提示 */}
            {!hasMore && filteredNotes.length > 0 && (
              <div className="py-12 text-center animate-fade-in">
                <div className="inline-flex items-center gap-2 px-6 py-3 bg-gray-50 dark:bg-white/5 rounded-2xl">
                  <span className="material-symbols-outlined text-gray-400 text-[18px]">check_circle</span>
                  <span className="text-sm font-medium text-text-muted">已加载全部笔记</span>
                </div>
              </div>
            )}

            {/* 缓存状态提示（开发调试用） */}
            {cacheCount > 0 && (
              <div className="py-6 text-center">
                <div className="inline-flex items-center gap-2 px-4 py-2 bg-primary/10 rounded-lg">
                  <span className="material-symbols-outlined text-primary text-[16px]">speed</span>
                  <span className="text-xs font-medium text-primary">
                    已预缓存 {cacheCount} 条笔记，滚动即可快速显示
                  </span>
                </div>
              </div>
            )}
          </>
        ) : (
          <div className="py-32 text-center flex flex-col items-center">
            <div className="w-20 h-20 bg-gray-50 dark:bg-white/5 rounded-3xl flex items-center justify-center text-gray-300 dark:text-gray-700 mb-6">
              <span className="material-symbols-outlined text-4xl">inventory_2</span>
            </div>
            <h3 className="text-xl font-black text-text-main dark:text-white mb-2">未找到匹配的笔记</h3>
            <p className="text-text-muted mb-8 max-w-sm">该目录下暂无您可以访问的内容。</p>
            <button onClick={resetFilters} className="px-8 py-3 bg-primary text-white font-black rounded-2xl shadow-xl shadow-primary/20 hover:-translate-y-0.5 transition-all">查看全部公开内容</button>
          </div>
        )}
      </div>
    </div>
  );
};

export default HomeView;
