
import React, { useState, useMemo } from 'react';
import { View, Note, VisibilityLevel, CategoryLevel1 } from '../types';
import MasonryLayout from '../components/MasonryLayout';

interface RecentUpdatesViewProps {
  notes: Note[];
  categories: CategoryLevel1[];
  onNavigate: (view: View, id?: string) => void;
}

type ViewMode = 'grid' | 'list';

const RecentUpdatesView: React.FC<RecentUpdatesViewProps> = ({ notes, categories: l1Data, onNavigate }) => {
  const [viewMode, setViewMode] = useState<ViewMode>('grid');
  const [selectedL1, setSelectedL1] = useState<string | null>(null);
  const [selectedL2, setSelectedL2] = useState<string | null>(null);
  const [selectedL3, setSelectedL3] = useState<string | null>(null);

  const l2Data = useMemo(() => l1Data.find(l1 => l1.name === selectedL1)?.children || [], [selectedL1, l1Data]);
  const l3Data = useMemo(() => l2Data.find(l2 => l2.name === selectedL2)?.children || [], [selectedL2, l2Data]);

  const recentNotes = useMemo(() => {
    let filtered = [...notes]
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
      .slice(0, 30);

    // Apply category filter
    if (selectedL1) {
      const l1Item = l1Data.find(l => l.name === selectedL1);
      const l2Item = l1Item?.children.find(l => l.name === selectedL2);

      filtered = filtered.filter(note => {
        if (selectedL3) {
          return note.category === selectedL3;
        } else if (selectedL2) {
          return note.category === selectedL2 || l2Item?.children.some(l3 => l3.name === note.category) || false;
        } else {
          return note.category === selectedL1 || l1Item?.children.some(l2 =>
            l2.name === note.category || l2.children.some(l3 => l3.name === note.category)
          ) || false;
        }
      });
    }

    return filtered;
  }, [notes, selectedL1, selectedL2, selectedL3, l1Data]);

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

  const getVisibilityColor = (v: VisibilityLevel) => {
    switch (v) {
      case 'Public': return 'text-emerald-500 bg-emerald-50 dark:bg-emerald-500/10';
      case 'Guest': return 'text-blue-500 bg-blue-50 dark:bg-blue-500/10';
      case 'User': return 'text-orange-500 bg-orange-50 dark:bg-orange-500/10';
      default: return 'text-purple-500 bg-purple-50 dark:bg-purple-500/10';
    }
  };

  const renderNoteItem = (note: Note, index: number) => {
    const hasCover = !!note.coverImage;
    const { level: effVis, isInherited } = getEffectiveVisibility(note);

    if (viewMode === 'grid') {
      return (
        <article 
          key={note.id}
          onClick={() => onNavigate(View.DETAIL, note.id)}
          className={`group relative flex flex-col justify-between overflow-hidden rounded-[2.5rem] bg-surface-light dark:bg-surface-dark shadow-soft hover:shadow-2xl transition-all hover:-translate-y-2 cursor-pointer border border-gray-100 dark:border-gray-800 animate-scale-in`}
          style={{ animationDelay: `${index * 50}ms` }}
        >
          {hasCover && (
            <div className="aspect-[2/1] overflow-hidden bg-gray-100 dark:bg-white/5 relative">
              <img src={note.coverImage} className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110" alt={note.title} />
              <div className="absolute top-4 left-4">
                 <span className="px-2.5 py-1 bg-black/40 backdrop-blur-md text-white text-[9px] font-black uppercase tracking-widest rounded-lg border border-white/20">Featured Cover</span>
              </div>
            </div>
          )}
          
          <div className={`p-8 flex flex-1 flex-col ${!hasCover ? 'bg-gradient-to-b from-white to-gray-50 dark:from-surface-dark dark:to-black/20' : ''}`}>
            <div className="flex flex-wrap items-center gap-2 mb-4">
              <span className="px-2 py-0.5 rounded-lg bg-primary/10 text-primary text-[9px] font-black uppercase tracking-widest">
                {note.category}
              </span>
              <div className={`flex items-center gap-1 px-2 py-0.5 text-[9px] font-black uppercase tracking-widest rounded-lg ${getVisibilityColor(effVis)}`}>
                 {isInherited && <span className="material-symbols-outlined text-[12px]">folder_shared</span>}
                 {effVis}
              </div>
            </div>
            
            <h3 className="font-black text-xl leading-tight text-text-main dark:text-white group-hover:text-primary transition-colors mb-4">
              {note.title}
            </h3>
            
            <p className="line-clamp-2 text-sm leading-relaxed text-text-muted mb-6">
              {note.excerpt}
            </p>

            <div className="mt-auto pt-6 border-t border-gray-100 dark:border-white/5 flex items-center justify-between">
              <div className="flex items-center gap-4 text-[10px] font-black uppercase tracking-widest text-text-muted/60">
                 <span className="flex items-center gap-1.5"><span className="material-symbols-outlined text-[16px]">calendar_today</span>{note.date}</span>
                 <span className="flex items-center gap-1.5"><span className="material-symbols-outlined text-[16px]">schedule</span>{note.readTime}</span>
              </div>
            </div>
          </div>
        </article>
      );
    }

    return (
      <article 
        key={note.id}
        onClick={() => onNavigate(View.DETAIL, note.id)}
        className="group relative flex flex-col md:flex-row md:items-center gap-6 p-6 rounded-[2rem] bg-surface-light dark:bg-surface-dark shadow-soft hover:shadow-xl transition-all cursor-pointer border border-gray-100 dark:border-gray-800 animate-slide-up"
        style={{ animationDelay: `${index * 50}ms` }}
      >
        {hasCover && (
          <div className="w-full md:w-32 h-32 md:h-24 shrink-0 rounded-[1.5rem] overflow-hidden bg-gray-100 dark:bg-white/5">
            <img src={note.coverImage} className="w-full h-full object-cover transition-transform group-hover:scale-110" alt={note.title} />
          </div>
        )}
        
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-3 mb-2">
            <h3 className="text-lg font-black text-text-main dark:text-white group-hover:text-primary transition-colors truncate mb-0.5">
              {note.title}
            </h3>
            <div className={`flex items-center gap-1 px-1.5 py-0.5 text-[9px] font-black uppercase tracking-widest rounded-lg shrink-0 ${getVisibilityColor(effVis)}`}>
               {isInherited && <span className="material-symbols-outlined text-[12px]">folder_shared</span>}
               {effVis}
            </div>
          </div>
          <div className="flex items-center gap-4 text-[10px] font-black uppercase tracking-[0.1em] text-text-muted">
            <span className="px-1.5 py-0.5 rounded-lg bg-primary/5 text-primary">{note.category}</span>
            <span className="flex items-center gap-1.5"><span className="material-symbols-outlined text-[16px]">calendar_today</span>{note.date}</span>
            <span className="flex items-center gap-1.5"><span className="material-symbols-outlined text-[16px]">schedule</span>{note.readTime}</span>
          </div>
        </div>
        
        <div className="flex items-center gap-3 md:pl-6 md:border-l border-gray-100 dark:border-gray-800">
           <span className="material-symbols-outlined text-gray-200 group-hover:text-primary transition-all group-hover:translate-x-1">arrow_forward</span>
        </div>
      </article>
    );
  };

  return (
    <div className="h-full overflow-y-auto bg-background-light dark:bg-background-dark font-display">
      <div className="max-w-[1000px] mx-auto p-4 md:p-8 lg:p-12">
        <header className="mb-12 flex flex-col gap-6 animate-fade-in">
          <div className="flex items-end justify-between">
            <div>
              <h2 className="text-4xl font-black tracking-tight text-text-main dark:text-white">最近更新</h2>
              <p className="mt-2 text-lg text-text-muted dark:text-gray-400">持续迭代、不断进化,展示最近更新的 30 条笔记。</p>
            </div>
            <div className="hidden gap-2 sm:flex p-1.5 bg-white dark:bg-surface-dark rounded-[1.25rem] border border-gray-100 dark:border-gray-800 shadow-soft">
              <button
                onClick={() => setViewMode('grid')}
                className={`rounded-xl p-2.5 transition-all ${
                  viewMode === 'grid'
                    ? 'bg-primary text-white shadow-lg shadow-primary/20'
                    : 'text-gray-400 hover:text-gray-600 dark:hover:text-gray-200'
                }`}
              >
                <span className="material-symbols-outlined text-[20px]">grid_view</span>
              </button>
              <button
                onClick={() => setViewMode('list')}
                className={`rounded-xl p-2.5 transition-all ${
                  viewMode === 'list'
                    ? 'bg-primary text-white shadow-lg shadow-primary/20'
                    : 'text-gray-400 hover:text-gray-600 dark:hover:text-gray-200'
                }`}
              >
                <span className="material-symbols-outlined text-[20px]">view_list</span>
              </button>
            </div>
          </div>

          {/* Category Filter */}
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

        {recentNotes.length > 0 ? (
          viewMode === 'grid' ? (
            <>
              <MasonryLayout columns={1} gap="2.5rem" className="md:hidden">
                {recentNotes.map((note, index) => renderNoteItem(note, index))}
              </MasonryLayout>
              <MasonryLayout columns={2} gap="2.5rem" className="hidden md:block">
                {recentNotes.map((note, index) => renderNoteItem(note, index))}
              </MasonryLayout>
            </>
          ) : (
            <div className="flex flex-col gap-6">
              {recentNotes.map((note, index) => renderNoteItem(note, index))}
            </div>
          )
        ) : (
          <div className="py-32 text-center">
            <div className="w-20 h-20 bg-gray-50 dark:bg-white/5 rounded-3xl flex items-center justify-center text-gray-200 dark:text-gray-800 mx-auto mb-6">
               <span className="material-symbols-outlined text-4xl">history</span>
            </div>
            <p className="text-xl font-black text-text-muted">暂无更新记录</p>
          </div>
        )}

        <footer className="mt-32 border-t border-gray-100 dark:border-gray-800 py-16 text-center">
          <p className="text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] mb-4">
            Generated from NoteSpace Engine • {new Date().toLocaleDateString('zh-CN', { year: 'numeric', month: '2-digit', day: '2-digit' })}
          </p>
          <div className="flex items-center justify-center gap-4 text-primary opacity-50">
             <span className="material-symbols-outlined text-[18px]">verified</span>
             <span className="text-[10px] font-black uppercase tracking-widest">Digital Content Secured</span>
          </div>
        </footer>
      </div>
    </div>
  );
};

export default RecentUpdatesView;
