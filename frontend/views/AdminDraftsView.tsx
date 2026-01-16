
import React from 'react';
import { View, Note, CollectionItem, VisibilityLevel } from '../types';

interface AdminDraftsViewProps {
  notes: Note[];
  collections: CollectionItem[];
  onNavigate: (view: View, id?: string) => void;
  onDeleteNote: (id: string) => Promise<void>;
  onDeleteCollection: (id: string) => Promise<void>;
}

const AdminDraftsView: React.FC<AdminDraftsViewProps> = ({ notes, collections, onNavigate, onDeleteNote, onDeleteCollection }) => {
  const [activeTab, setActiveTab] = React.useState<'note' | 'collection'>('note');

  // 搜索状态
  const [noteSearchQuery, setNoteSearchQuery] = React.useState<string>('');
  const [collectionSearchQuery, setCollectionSearchQuery] = React.useState<string>('');

  // 笔记草稿分页状态
  const [noteCurrentPage, setNoteCurrentPage] = React.useState<number>(1);
  const [noteItemsPerPage, setNoteItemsPerPage] = React.useState<number>(10);

  // 收藏草稿分页状态
  const [collectionCurrentPage, setCollectionCurrentPage] = React.useState<number>(1);
  const [collectionItemsPerPage, setCollectionItemsPerPage] = React.useState<number>(10);

  // 筛选笔记草稿
  const filteredDraftNotes = React.useMemo(() => {
    return notes.filter(n => {
      if (n.status !== 'draft') return false;

      if (noteSearchQuery) {
        const query = noteSearchQuery.toLowerCase();
        const matchesTitle = n.title.toLowerCase().includes(query);
        const matchesExcerpt = n.excerpt?.toLowerCase().includes(query);
        const matchesContent = n.content?.toLowerCase().includes(query);

        return matchesTitle || matchesExcerpt || matchesContent;
      }

      return true;
    });
  }, [notes, noteSearchQuery]);

  // 筛选收藏草稿
  const filteredDraftCollections = React.useMemo(() => {
    return collections.filter(c => {
      if (c.status !== 'draft') return false;

      if (collectionSearchQuery) {
        const query = collectionSearchQuery.toLowerCase();
        const matchesTitle = c.title.toLowerCase().includes(query);
        const matchesDescription = c.description?.toLowerCase().includes(query);

        return matchesTitle || matchesDescription;
      }

      return true;
    });
  }, [collections, collectionSearchQuery]);

  // 笔记草稿分页计算
  const noteTotalPages = Math.ceil(filteredDraftNotes.length / noteItemsPerPage);
  const paginatedDraftNotes = React.useMemo(() => {
    const startIndex = (noteCurrentPage - 1) * noteItemsPerPage;
    const endIndex = startIndex + noteItemsPerPage;
    return filteredDraftNotes.slice(startIndex, endIndex);
  }, [filteredDraftNotes, noteCurrentPage, noteItemsPerPage]);

  // 收藏草稿分页计算
  const collectionTotalPages = Math.ceil(filteredDraftCollections.length / collectionItemsPerPage);
  const paginatedDraftCollections = React.useMemo(() => {
    const startIndex = (collectionCurrentPage - 1) * collectionItemsPerPage;
    const endIndex = startIndex + collectionItemsPerPage;
    return filteredDraftCollections.slice(startIndex, endIndex);
  }, [filteredDraftCollections, collectionCurrentPage, collectionItemsPerPage]);

  // 当搜索或每页条数改变时重置到第一页
  React.useEffect(() => {
    setNoteCurrentPage(1);
  }, [noteItemsPerPage, noteSearchQuery]);

  React.useEffect(() => {
    setCollectionCurrentPage(1);
  }, [collectionItemsPerPage, collectionSearchQuery]);

  const getVisibilityColor = (v: VisibilityLevel) => {
    switch (v) {
      case 'Public': return 'text-emerald-500 bg-emerald-50 dark:bg-emerald-500/10';
      case 'Guest': return 'text-blue-500 bg-blue-50 dark:bg-blue-500/10';
      case 'User': return 'text-orange-500 bg-orange-50 dark:bg-orange-500/10';
      default: return 'text-purple-500 bg-purple-50 dark:bg-purple-500/10';
    }
  };

  return (
    <div className="flex flex-col h-full overflow-hidden bg-background-light dark:bg-background-dark font-display">
      <header className="py-8 px-8 md:px-12 w-full max-w-[1200px] mx-auto flex flex-col md:flex-row md:items-center justify-between gap-6 shrink-0">
        <div className="flex flex-col gap-1">
          <h1 className="text-3xl md:text-4xl font-black text-text-main dark:text-white tracking-tight">草稿箱</h1>
          <p className="text-text-muted text-sm font-light">管理所有尚未发布、正在构思的内容</p>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto px-8 md:px-12 pb-20 w-full max-w-[1200px] mx-auto">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 mb-8">
          <div className="flex gap-1 p-1 bg-gray-100 dark:bg-white/5 rounded-2xl w-fit">
            <button
              onClick={() => setActiveTab('note')}
              className={`px-8 py-2.5 rounded-xl text-sm font-bold transition-all ${activeTab === 'note' ? 'bg-white dark:bg-surface-dark text-primary shadow-sm' : 'text-text-muted hover:text-text-main'}`}
            >
              笔记草稿 ({filteredDraftNotes.length})
            </button>
            <button
              onClick={() => setActiveTab('collection')}
              className={`px-8 py-2.5 rounded-xl text-sm font-bold transition-all ${activeTab === 'collection' ? 'bg-white dark:bg-surface-dark text-primary shadow-sm' : 'text-text-muted hover:text-text-main'}`}
            >
              收藏草稿 ({filteredDraftCollections.length})
            </button>
          </div>

          {/* 搜索框 */}
          <div className="relative w-full md:w-80">
            <span className="absolute inset-y-0 left-4 flex items-center text-gray-400">
              <span className="material-symbols-outlined text-[20px]">search</span>
            </span>
            <input
              type="text"
              placeholder={activeTab === 'note' ? '搜索笔记标题或内容...' : '搜索收藏标题或描述...'}
              value={activeTab === 'note' ? noteSearchQuery : collectionSearchQuery}
              onChange={(e) => activeTab === 'note' ? setNoteSearchQuery(e.target.value) : setCollectionSearchQuery(e.target.value)}
              className="w-full pl-11 pr-4 py-2.5 bg-white dark:bg-surface-dark border-none rounded-xl shadow-soft focus:ring-2 focus:ring-primary outline-none text-sm transition-all"
            />
          </div>
        </div>

        {activeTab === 'note' ? (
          <div className="space-y-4 animate-fade-in">
            {filteredDraftNotes.length > 0 ? paginatedDraftNotes.map((note, idx) => (
              <div 
                key={note.id} 
                className="group flex items-center gap-6 p-5 bg-white dark:bg-surface-dark rounded-2xl shadow-soft border border-gray-100 dark:border-gray-800 transition-all hover:bg-primary/[0.02]"
                style={{ animationDelay: `${idx * 40}ms` }}
              >
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <h3 className="font-bold text-text-main dark:text-white truncate">{note.title}</h3>
                    <span className={`px-1.5 py-0.5 text-[9px] font-bold rounded shrink-0 ${getVisibilityColor(note.visibility)}`}>{note.visibility}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-[10px] font-bold text-primary uppercase tracking-widest bg-primary/5 px-1.5 py-0.5 rounded">{note.category}</span>
                    <span className="text-[10px] text-text-muted uppercase tracking-widest">Last edited {note.date}</span>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => onNavigate(View.ADMIN_EDITOR, note.id)}
                    className="p-2.5 rounded-xl bg-primary/5 text-primary hover:bg-primary/10 transition-colors"
                    title="继续编辑"
                  >
                    <span className="material-symbols-outlined">edit</span>
                  </button>
                  <button
                    onClick={() => onDeleteNote(note.id)}
                    className="p-2.5 rounded-xl text-text-muted hover:text-red-500 transition-colors"
                    title="删除笔记"
                  >
                    <span className="material-symbols-outlined">delete</span>
                  </button>
                </div>
              </div>
            )) : (
              <div className="text-center py-20 bg-white dark:bg-surface-dark rounded-3xl border border-gray-100 dark:border-gray-800">
                <span className="material-symbols-outlined text-6xl text-gray-200 dark:text-gray-800 mb-4">note_stack</span>
                <p className="text-text-muted font-bold">暂无笔记草稿</p>
              </div>
            )}

            {/* 笔记草稿分页控制 */}
            {filteredDraftNotes.length > 0 && (
              <div className="mt-6 flex flex-col sm:flex-row items-center justify-between gap-4 bg-white dark:bg-surface-dark p-4 rounded-2xl shadow-soft border border-gray-100 dark:border-gray-800">
                <div className="flex items-center gap-2">
                  <span className="text-sm text-text-muted">每页显示</span>
                  <select
                    value={noteItemsPerPage}
                    onChange={(e) => setNoteItemsPerPage(Number(e.target.value))}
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

                <div className="flex items-center gap-4">
                  <span className="text-sm text-text-muted">
                    第 {noteCurrentPage} / {noteTotalPages} 页，共 {filteredDraftNotes.length} 条
                  </span>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setNoteCurrentPage(prev => Math.max(1, prev - 1))}
                      disabled={noteCurrentPage === 1}
                      className="p-2 rounded-lg bg-gray-50 dark:bg-gray-800 text-text-main dark:text-white hover:bg-primary hover:text-white disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-gray-50 dark:disabled:hover:bg-gray-800 disabled:hover:text-text-main transition-all"
                      title="上一页"
                    >
                      <span className="material-symbols-outlined" style={{ fontSize: '18px' }}>chevron_left</span>
                    </button>

                    <button
                      onClick={() => setNoteCurrentPage(prev => Math.min(noteTotalPages, prev + 1))}
                      disabled={noteCurrentPage === noteTotalPages}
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
        ) : (
          <div className="space-y-4 animate-fade-in">
            {filteredDraftCollections.length > 0 ? paginatedDraftCollections.map((item, idx) => (
              <div
                key={item.id}
                className="group flex items-center gap-6 p-5 bg-white dark:bg-surface-dark rounded-2xl shadow-soft border border-gray-100 dark:border-gray-800 transition-all hover:bg-primary/[0.02]"
                style={{ animationDelay: `${idx * 40}ms` }}
              >
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <h3 className="font-bold text-text-main dark:text-white truncate">{item.title}</h3>
                    <span className={`px-1.5 py-0.5 text-[9px] font-bold rounded shrink-0 ${getVisibilityColor(item.visibility)}`}>{item.visibility}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-[10px] font-bold text-primary uppercase tracking-widest bg-primary/5 px-1.5 py-0.5 rounded">{item.category}</span>
                    <span className="text-[10px] text-text-muted uppercase tracking-widest">Added {item.dateAdded}</span>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => onNavigate(View.ADMIN_COLLECTION_EDITOR, item.id)}
                    className="p-2.5 rounded-xl bg-primary/5 text-primary hover:bg-primary/10 transition-colors"
                  >
                    <span className="material-symbols-outlined">edit</span>
                  </button>
                  <button
                    onClick={() => onDeleteCollection(item.id)}
                    className="p-2.5 rounded-xl text-text-muted hover:text-red-500 transition-colors"
                    title="删除收藏"
                  >
                    <span className="material-symbols-outlined">delete</span>
                  </button>
                </div>
              </div>
            )) : (
              <div className="text-center py-20 bg-white dark:bg-surface-dark rounded-3xl border border-gray-100 dark:border-gray-800">
                <span className="material-symbols-outlined text-6xl text-gray-200 dark:text-gray-800 mb-4">bookmarks</span>
                <p className="text-text-muted font-bold">暂无收藏草稿</p>
              </div>
            )}

            {/* 收藏草稿分页控制 */}
            {filteredDraftCollections.length > 0 && (
              <div className="mt-6 flex flex-col sm:flex-row items-center justify-between gap-4 bg-white dark:bg-surface-dark p-4 rounded-2xl shadow-soft border border-gray-100 dark:border-gray-800">
                <div className="flex items-center gap-2">
                  <span className="text-sm text-text-muted">每页显示</span>
                  <select
                    value={collectionItemsPerPage}
                    onChange={(e) => setCollectionItemsPerPage(Number(e.target.value))}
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

                <div className="flex items-center gap-4">
                  <span className="text-sm text-text-muted">
                    第 {collectionCurrentPage} / {collectionTotalPages} 页，共 {filteredDraftCollections.length} 条
                  </span>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setCollectionCurrentPage(prev => Math.max(1, prev - 1))}
                      disabled={collectionCurrentPage === 1}
                      className="p-2 rounded-lg bg-gray-50 dark:bg-gray-800 text-text-main dark:text-white hover:bg-primary hover:text-white disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-gray-50 dark:disabled:hover:bg-gray-800 disabled:hover:text-text-main transition-all"
                      title="上一页"
                    >
                      <span className="material-symbols-outlined" style={{ fontSize: '18px' }}>chevron_left</span>
                    </button>

                    <button
                      onClick={() => setCollectionCurrentPage(prev => Math.min(collectionTotalPages, prev + 1))}
                      disabled={collectionCurrentPage === collectionTotalPages}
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
        )}
      </div>
    </div>
  );
};

export default AdminDraftsView;
