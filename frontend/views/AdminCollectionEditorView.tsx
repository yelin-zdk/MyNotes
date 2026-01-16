
import React, { useState, useMemo, useEffect, useRef } from 'react';
import { View, CollectionItem, CategoryLevel1, VisibilityLevel, CollectionType, Attachment } from '../types';
import { collectionsAPI, collectionAttachmentsAPI } from '../services/api';

interface AdminCollectionEditorViewProps {
  collection: CollectionItem | null;
  categoryHierarchy: CategoryLevel1[];
  onNavigate: (view: View, id?: string) => void;
  onRefreshCollections: () => Promise<void>;
  previousView: View;
}

type SortKey = 'name' | 'size' | 'type';
type SortOrder = 'asc' | 'desc';

const AdminCollectionEditorView: React.FC<AdminCollectionEditorViewProps> = ({ collection, categoryHierarchy, onNavigate, onRefreshCollections, previousView }) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [formData, setFormData] = useState<Partial<CollectionItem>>(
    collection || {
      title: '',
      description: '',
      url: '',
      category: '',
      type: 'link',
      icon: 'link',
      detailedContent: '',
      dateAdded: new Date().toISOString().split('T')[0],
      visibility: 'Public',
      attachments: []
    }
  );

  const [sortConfig, setSortConfig] = useState<{ key: SortKey; order: SortOrder }>({ key: 'name', order: 'asc' });
  const [previewFile, setPreviewFile] = useState<Attachment | null>(null);

  // Cascading Category State
  const [l1, setL1] = useState<string>('');
  const [l2, setL2] = useState<string>('');
  const [l3, setL3] = useState<string>('');

  useEffect(() => {
    if (formData.category) {
      for (const cat1 of categoryHierarchy) {
        for (const cat2 of cat1.children) {
          const cat3 = cat2.children.find(c => c.name === formData.category);
          if (cat3) {
            setL1(cat1.name);
            setL2(cat2.name);
            setL3(cat3.name);
            return;
          }
          if (cat2.name === formData.category) {
            setL1(cat1.name);
            setL2(cat2.name);
            return;
          }
        }
        if (cat1.name === formData.category) {
          setL1(cat1.name);
          return;
        }
      }
    }
  }, [formData.category, categoryHierarchy]);

  const l2Options = useMemo(() => {
    return categoryHierarchy.find(c => c.name === l1)?.children || [];
  }, [l1, categoryHierarchy]);

  const l3Options = useMemo(() => {
    return l2Options.find(c => c.name === l2)?.children || [];
  }, [l2, l2Options]);

  const handleL1Change = (val: string) => {
    setL1(val);
    setL2('');
    setL3('');
  };

  const handleL2Change = (val: string) => {
    setL2(val);
    setL3('');
  };

  useEffect(() => {
    const finalCat = l3 || l2 || l1;
    if (finalCat !== formData.category) {
      setFormData(prev => ({ ...prev, category: finalCat }));
    }
  }, [l1, l2, l3]);

  // Load attachments for existing collection
  useEffect(() => {
    const loadAttachments = async () => {
      if (collection?.id) {
        try {
          const response = await collectionAttachmentsAPI.getCollectionAttachments(parseInt(collection.id, 10));
          const attachments = response.attachments.map((att: any) => ({
            id: att.id?.toString() || '',
            name: att.originalName || att.fileName || 'unnamed_file',
            size: att.fileSize || 0,
            type: att.fileType || att.mimeType || 'application/octet-stream',
            data: att.fileUrl || ''
          }));
          setFormData(prev => ({ ...prev, attachments }));
        } catch (error) {
          console.error('Failed to load attachments:', error);
        }
      }
    };
    loadAttachments();
  }, [collection?.id]);

  const sortedAttachments = useMemo(() => {
    const items = [...(formData.attachments || [])];
    return items.sort((a, b) => {
      let comparison = 0;
      if (sortConfig.key === 'name') {
        const nameA = a.name || '';
        const nameB = b.name || '';
        comparison = nameA.localeCompare(nameB);
      } else if (sortConfig.key === 'size') {
        comparison = (a.size || 0) - (b.size || 0);
      } else if (sortConfig.key === 'type') {
        const typeA = a.type || '';
        const typeB = b.type || '';
        comparison = typeA.localeCompare(typeB);
      }

      return sortConfig.order === 'asc' ? comparison : -comparison;
    });
  }, [formData.attachments, sortConfig]);

  const toggleSort = (key: SortKey) => {
    setSortConfig(prev => ({
      key,
      order: prev.key === key && prev.order === 'asc' ? 'desc' : 'asc'
    }));
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    // Check if collection exists
    if (!collection?.id) {
      alert('请先保存收藏（至少保存为草稿），然后再上传附件');
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    try {
      const newAttachments: Attachment[] = [];
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        const response = await collectionAttachmentsAPI.uploadAttachment(parseInt(collection.id, 10), file);
        const att = response.attachment;

        newAttachments.push({
          id: att.id.toString(),
          name: att.originalName,
          size: att.fileSize,
          type: att.fileType,
          data: att.fileUrl
        });
      }

      setFormData(prev => ({
        ...prev,
        attachments: [...(prev.attachments || []), ...newAttachments]
      }));

      alert(`成功上传 ${newAttachments.length} 个附件！`);
    } catch (error) {
      console.error('Failed to upload attachments:', error);
      alert('上传附件失败：' + (error instanceof Error ? error.message : '未知错误'));
    }

    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const removeAttachment = async (id: string) => {
    if (!confirm('确定要删除这个附件吗？')) {
      return;
    }

    try {
      await collectionAttachmentsAPI.deleteAttachment(parseInt(id, 10));
      setFormData(prev => ({
        ...prev,
        attachments: prev.attachments?.filter(a => a.id !== id)
      }));
      alert('附件删除成功！');
    } catch (error) {
      console.error('Failed to delete attachment:', error);
      alert('删除附件失败：' + (error instanceof Error ? error.message : '未知错误'));
    }
  };

  const handleSaveDraft = async () => {
    if (!formData.title?.trim()) {
      alert('请输入收藏标题');
      return;
    }

    if (!formData.category) {
      alert('请选择分类');
      return;
    }

    try {
      const categoryId = getCategoryId();
      if (!categoryId) {
        alert('请选择有效的分类');
        return;
      }

      const isNew = !collection?.id;
      if (isNew) {
        await collectionsAPI.createCollection({
          name: formData.title,
          description: formData.description,
          url: formData.url,
          type: formData.type,
          icon: formData.icon,
          categoryId,
          status: 'draft',
          visibility: formData.visibility,
        });
      } else {
        await collectionsAPI.updateCollection(parseInt(collection.id, 10), {
          name: formData.title,
          description: formData.description,
          url: formData.url,
          type: formData.type,
          icon: formData.icon,
          categoryId,
          status: 'draft',
          visibility: formData.visibility,
        });
      }

      alert('草稿保存成功！');
      await onRefreshCollections();
    } catch (error) {
      console.error('Failed to save draft:', error);
      alert('保存草稿失败：' + (error instanceof Error ? error.message : '未知错误'));
    }
  };

  const handlePublish = async () => {
    if (!formData.title?.trim()) {
      alert('请输入收藏标题');
      return;
    }

    if (!formData.category) {
      alert('请选择分类');
      return;
    }

    try {
      const categoryId = getCategoryId();
      if (!categoryId) {
        alert('请选择有效的分类');
        return;
      }

      const isNew = !collection?.id;
      if (isNew) {
        await collectionsAPI.createCollection({
          name: formData.title,
          description: formData.description,
          url: formData.url,
          type: formData.type,
          icon: formData.icon,
          categoryId,
          status: 'published',
          visibility: formData.visibility,
        });
      } else {
        await collectionsAPI.updateCollection(parseInt(collection.id, 10), {
          name: formData.title,
          description: formData.description,
          url: formData.url,
          type: formData.type,
          icon: formData.icon,
          categoryId,
          status: 'published',
          visibility: formData.visibility,
        });
      }

      alert('收藏发布成功！');
      await onRefreshCollections();
      onNavigate(View.ADMIN_COLLECTIONS);
    } catch (error) {
      console.error('Failed to publish:', error);
      alert('发布失败：' + (error instanceof Error ? error.message : '未知错误'));
    }
  };

  const getCategoryId = (): number | undefined => {
    if (l3) {
      const cat3 = l3Options.find(c => c.name === l3);
      return cat3?.id ? parseInt(cat3.id, 10) : undefined;
    } else if (l2) {
      const cat2 = l2Options.find(c => c.name === l2);
      return cat2?.id ? parseInt(cat2.id, 10) : undefined;
    } else if (l1) {
      const cat1 = categoryHierarchy.find(c => c.name === l1);
      return cat1?.id ? parseInt(cat1.id, 10) : undefined;
    }
    return undefined;
  };

  const getFileIcon = (fileName?: string) => {
    if (!fileName) return 'insert_drive_file';
    const ext = fileName.split('.').pop()?.toLowerCase();
    if (ext === 'pdf') return 'picture_as_pdf';
    if (['doc', 'docx'].includes(ext || '')) return 'article';
    if (['xls', 'xlsx'].includes(ext || '')) return 'table_chart';
    if (['ppt', 'pptx'].includes(ext || '')) return 'slideshow';
    if (['zip', 'rar', '7z'].includes(ext || '')) return 'inventory_2';
    if (['png', 'jpg', 'jpeg', 'webp', 'gif'].includes(ext || '')) return 'image';
    return 'insert_drive_file';
  };

  const typeOptions: { value: CollectionType; label: string; icon: string }[] = [
    { value: 'link', label: '外部链接 Link', icon: 'link' },
    { value: 'video', label: '视频资源 Video', icon: 'play_circle' },
    { value: 'document', label: '通用文档 Document', icon: 'description' },
    { value: 'pdf', label: 'PDF文件 PDF', icon: 'picture_as_pdf' },
    { value: 'word', label: 'Word文档 Word', icon: 'article' },
    { value: 'excel', label: 'Excel表格 Excel', icon: 'table_chart' },
    { value: 'ppt', label: 'PPT演示文稿 PPT', icon: 'slideshow' },
    { value: 'archive', label: '压缩包 Archive', icon: 'inventory_2' },
    { value: 'image', label: '图片文件 Image', icon: 'image' },
    { value: 'audio', label: '音频文件 Audio', icon: 'audio_file' },
    { value: 'tool', label: '效率工具 Tool', icon: 'construction' },
  ];

  // Added handleTypeChange to fix missing name error
  const handleTypeChange = (val: CollectionType) => {
    const selected = typeOptions.find(opt => opt.value === val);
    setFormData(prev => ({
      ...prev,
      type: val,
      icon: selected?.icon || prev.icon
    }));
  };

  const visibilityOptions: { value: VisibilityLevel; label: string; icon: string }[] = [
    { value: 'Public', label: '公开访问', icon: 'public' },
    { value: 'Guest', label: '访客访问', icon: 'person_search' },
    { value: 'User', label: '注册用户', icon: 'person_check' },
    { value: 'Admin', label: '管理员', icon: 'shield_person' },
    { value: 'SuperAdmin', label: '超级管理员', icon: 'stars' },
  ];

  // 获取返回按钮的目标视图，如果是从草稿箱来的则返回草稿箱，否则返回收藏管理页
  const getBackView = () => {
    if (previousView === View.ADMIN_DRAFTS) {
      return View.ADMIN_DRAFTS;
    }
    return View.ADMIN_COLLECTIONS;
  };

  return (
    <div className="h-full flex flex-col bg-background-light dark:bg-background-dark font-display overflow-hidden relative">
      <header className="py-8 px-8 md:px-12 w-full max-w-[1000px] mx-auto flex items-center justify-between shrink-0">
        <div className="flex items-center gap-4">
          <button onClick={() => onNavigate(getBackView())} className="p-2 text-text-muted hover:text-primary transition-colors rounded-full">
            <span className="material-symbols-outlined">arrow_back</span>
          </button>
          <div className="flex flex-col gap-1">
            <h1 className="text-3xl font-black text-text-main dark:text-white tracking-tight">{collection ? '编辑收藏' : '新增收藏'}</h1>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={handleSaveDraft}
            className="px-6 py-2.5 rounded-xl border border-gray-300 dark:border-gray-600 text-text-main dark:text-white text-sm font-black hover:bg-gray-100 dark:hover:bg-gray-800 transition-all"
          >
            保存草稿
          </button>
          <button
            onClick={handlePublish}
            className="px-6 py-2.5 bg-primary hover:bg-primary-hover text-white text-sm font-bold rounded-xl shadow-lg shadow-primary/20 transition-all"
          >
            发布收藏
          </button>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto px-8 md:px-12 pb-20 w-full max-w-[1000px] mx-auto">
        <div className="space-y-10 animate-fade-in">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="space-y-2">
              <label className="text-xs font-black text-text-muted uppercase tracking-wider ml-1">资源标题 Title</label>
              <input type="text" value={formData.title} onChange={e => setFormData({...formData, title: e.target.value})} placeholder="例如: Tailwind CSS Docs" className="w-full p-4 bg-white dark:bg-surface-dark border-none rounded-2xl shadow-soft focus:ring-2 focus:ring-primary outline-none transition-all text-text-main dark:text-white font-bold" />
            </div>
            <div className="space-y-2">
              <label className="text-xs font-black text-text-muted uppercase tracking-wider ml-1">链接 URL (可选)</label>
              <input type="url" value={formData.url} onChange={e => setFormData({...formData, url: e.target.value})} placeholder="https://example.com" className="w-full p-4 bg-white dark:bg-surface-dark border-none rounded-2xl shadow-soft focus:ring-2 focus:ring-primary outline-none text-text-muted font-mono text-sm" />
            </div>
          </div>

          <div className="space-y-4">
            <div className="flex items-center justify-between mb-2">
               <h3 className="text-xs font-black text-text-muted uppercase tracking-wider ml-1">附件管理 ATTACHMENTS ({formData.attachments?.length || 0})</h3>
               {formData.attachments && formData.attachments.length > 1 && (
                 <div className="flex items-center gap-2 bg-gray-100 dark:bg-white/5 p-1 rounded-lg">
                    <button onClick={() => toggleSort('name')} className={`px-2 py-1 text-[10px] font-bold rounded ${sortConfig.key === 'name' ? 'bg-white dark:bg-surface-dark text-primary shadow-sm' : 'text-text-muted hover:text-text-main'}`}>名称 {sortConfig.key === 'name' && (sortConfig.order === 'asc' ? '↑' : '↓')}</button>
                    <button onClick={() => toggleSort('size')} className={`px-2 py-1 text-[10px] font-bold rounded ${sortConfig.key === 'size' ? 'bg-white dark:bg-surface-dark text-primary shadow-sm' : 'text-text-muted hover:text-text-main'}`}>大小 {sortConfig.key === 'size' && (sortConfig.order === 'asc' ? '↑' : '↓')}</button>
                    <button onClick={() => toggleSort('type')} className={`px-2 py-1 text-[10px] font-bold rounded ${sortConfig.key === 'type' ? 'bg-white dark:bg-surface-dark text-primary shadow-sm' : 'text-text-muted hover:text-text-main'}`}>类型 {sortConfig.key === 'type' && (sortConfig.order === 'asc' ? '↑' : '↓')}</button>
                 </div>
               )}
            </div>
            
            <div className="grid grid-cols-1 gap-4">
              <div 
                onClick={() => fileInputRef.current?.click()}
                className="border-2 border-dashed border-gray-200 dark:border-gray-800 rounded-2xl p-6 flex flex-col items-center justify-center text-center hover:border-primary/50 hover:bg-primary/[0.02] cursor-pointer transition-all group"
              >
                <input type="file" ref={fileInputRef} onChange={handleFileUpload} multiple className="hidden" />
                <span className="material-symbols-outlined text-gray-300 group-hover:text-primary transition-colors text-3xl mb-1">add_circle</span>
                <p className="text-sm font-bold text-text-main dark:text-white">点击上传多个附件</p>
                <p className="text-xs text-text-muted">支持多选、拖拽上传</p>
              </div>

              {sortedAttachments.length > 0 && (
                <div className="grid grid-cols-1 gap-2">
                  {sortedAttachments.map((file) => (
                    <div key={file.id} className="p-3 bg-white dark:bg-surface-dark rounded-xl shadow-soft border border-gray-100 dark:border-gray-800 flex items-center justify-between group animate-scale-in">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-9 h-9 bg-primary/5 rounded-lg flex items-center justify-center text-primary shrink-0">
                          <span className="material-symbols-outlined text-[20px]">{getFileIcon(file.name)}</span>
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-text-main dark:text-white truncate">{file.name || 'unnamed_file'}</p>
                          <p className="text-[10px] text-text-muted">{(file.size / 1024).toFixed(1)} KB • {file.type?.split('/')[1] || 'Unknown'}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-all">
                        <button onClick={() => setPreviewFile(file)} className="p-2 text-text-muted hover:text-primary rounded-lg hover:bg-primary/5 transition-colors" title="快速预览">
                          <span className="material-symbols-outlined text-[18px]">visibility</span>
                        </button>
                        <button onClick={() => removeAttachment(file.id)} className="p-2 text-text-muted hover:text-red-500 rounded-lg hover:bg-red-50 transition-colors" title="移除附件">
                          <span className="material-symbols-outlined text-[18px]">delete</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="space-y-4">
            <h3 className="text-xs font-black text-text-muted uppercase tracking-wider ml-1">分类体系 CATEGORY HIERARCHY</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <select value={l1} onChange={(e) => handleL1Change(e.target.value)} className="w-full p-4 bg-white dark:bg-surface-dark border-none rounded-2xl shadow-soft focus:ring-2 focus:ring-primary outline-none text-sm font-bold">
                <option value="">选择一级分类...</option>
                {categoryHierarchy.map(cat => <option key={cat.id} value={cat.name}>{cat.name}</option>)}
              </select>
              <select value={l2} disabled={!l1 || l2Options.length === 0} onChange={(e) => handleL2Change(e.target.value)} className="w-full p-4 bg-white dark:bg-surface-dark border-none rounded-2xl shadow-soft focus:ring-2 focus:ring-primary outline-none text-sm font-bold disabled:opacity-50">
                <option value="">选择二级分类...</option>
                {l2Options.map(cat => <option key={cat.id} value={cat.name}>{cat.name}</option>)}
              </select>
              <select value={l3} disabled={!l2 || l3Options.length === 0} onChange={(e) => setL3(e.target.value)} className="w-full p-4 bg-white dark:bg-surface-dark border-none rounded-2xl shadow-soft focus:ring-2 focus:ring-primary outline-none text-sm font-bold disabled:opacity-50">
                <option value="">选择三级标签...</option>
                {l3Options.map(cat => <option key={cat.id} value={cat.name}>{cat.name}</option>)}
              </select>
            </div>
          </div>

          <div className="space-y-4">
            <h3 className="text-xs font-black text-text-muted uppercase tracking-wider ml-1">权限设置 PERMISSIONS</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-4">
              {visibilityOptions.map(option => (
                <button key={option.value} onClick={() => setFormData({...formData, visibility: option.value})} className={`flex flex-col items-center gap-2 p-4 rounded-2xl border transition-all ${formData.visibility === option.value ? 'bg-primary/5 border-primary text-primary' : 'bg-white dark:bg-surface-dark border-gray-100 dark:border-gray-800 text-text-muted hover:border-gray-200'}`}>
                  <span className="material-symbols-outlined">{option.icon}</span>
                  <span className="text-[10px] font-bold">{option.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="space-y-2">
              <label className="text-xs font-black text-text-muted uppercase tracking-wider ml-1">资源类型 Type</label>
              <select value={formData.type} onChange={e => handleTypeChange(e.target.value as CollectionType)} className="w-full p-4 bg-white dark:bg-surface-dark border-none rounded-2xl shadow-soft focus:ring-2 focus:ring-primary outline-none text-sm font-bold">
                {typeOptions.map(opt => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
              </select>
            </div>
            <div className="space-y-2">
              <label className="text-xs font-black text-text-muted uppercase tracking-wider ml-1">显示图标 Icon</label>
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 bg-gray-100 dark:bg-white/5 rounded-2xl flex items-center justify-center text-primary shrink-0 shadow-inner">
                   <span className="material-symbols-outlined text-2xl">{formData.icon}</span>
                </div>
                <select 
                  value={typeOptions.find(opt => opt.icon === formData.icon)?.value || 'link'} 
                  onChange={e => {
                    const selected = typeOptions.find(opt => opt.value === e.target.value);
                    if (selected) setFormData({...formData, icon: selected.icon});
                  }} 
                  className="flex-1 p-4 bg-white dark:bg-surface-dark border-none rounded-2xl shadow-soft focus:ring-2 focus:ring-primary outline-none font-bold text-sm"
                >
                  {typeOptions.map(opt => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
                </select>
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-black text-text-muted uppercase tracking-wider ml-1">简短描述 Description</label>
            <textarea value={formData.description} onChange={e => setFormData({...formData, description: e.target.value})} placeholder="对该资源的简短描述..." rows={3} className="w-full p-4 bg-white dark:bg-surface-dark border-none rounded-2xl shadow-soft focus:ring-2 focus:ring-primary outline-none transition-all resize-none" />
          </div>
        </div>
      </div>

      {/* Attachment Preview Modal */}
      {previewFile && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-md animate-fade-in" onClick={() => setPreviewFile(null)} />
          <div className="relative w-full max-w-4xl bg-white dark:bg-surface-dark rounded-[2.5rem] shadow-2xl overflow-hidden animate-scale-in flex flex-col max-h-[90vh]">
            <div className="p-6 border-b border-gray-100 dark:border-gray-800 flex justify-between items-center shrink-0">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 bg-primary/10 rounded-xl flex items-center justify-center text-primary shrink-0">
                  <span className="material-symbols-outlined">{getFileIcon(previewFile.name)}</span>
                </div>
                <div className="min-w-0">
                  <h2 className="text-lg font-black text-text-main dark:text-white truncate">{previewFile.name || 'unnamed_file'}</h2>
                  <p className="text-[10px] text-text-muted font-bold uppercase tracking-widest">{previewFile.type || 'unknown'} • {(previewFile.size / 1024).toFixed(1)} KB</p>
                </div>
              </div>
              <button onClick={() => setPreviewFile(null)} className="p-2 text-text-muted hover:text-primary transition-colors">
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>

            <div className="flex-1 overflow-auto bg-gray-50 dark:bg-black/20 p-8 flex items-center justify-center">
               {previewFile.type?.startsWith('image/') ? (
                 <img src={previewFile.data} alt={previewFile.name || 'preview'} className="max-w-full max-h-full object-contain shadow-lg rounded-lg" />
               ) : previewFile.type === 'application/pdf' ? (
                 <embed src={previewFile.data} type="application/pdf" className="w-full h-full rounded-lg" />
               ) : (
                 <div className="text-center p-12 bg-white dark:bg-surface-dark rounded-3xl shadow-soft max-w-sm">
                    <span className="material-symbols-outlined text-gray-200 text-6xl mb-4">visibility_off</span>
                    <h3 className="text-lg font-black text-text-main dark:text-white mb-2">暂不支持直接预览</h3>
                    <p className="text-sm text-text-muted mb-6">该类型文件 ({previewFile.type || 'unknown'}) 无法在浏览器中直接预览，请保存资源后下载查看。</p>
                    <a href={previewFile.data} download={previewFile.name || 'download'} className="inline-flex items-center gap-2 px-6 py-3 bg-primary text-white text-xs font-bold rounded-xl shadow-lg shadow-primary/20">
                      <span className="material-symbols-outlined text-[18px]">download</span>
                      下载原文件
                    </a>
                 </div>
               )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminCollectionEditorView;
