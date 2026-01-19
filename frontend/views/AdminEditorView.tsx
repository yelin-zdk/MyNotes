
import React, { useState, useMemo, useEffect, useRef } from 'react';
import { View, Note, CategoryLevel1, VisibilityLevel, Attachment } from '../types';
import { notesAPI, attachmentsAPI } from '../services/api';
import { Editor } from '@tiptap/react';

// Importing libraries for Docx conversion
import mammoth from 'mammoth';
import { marked } from 'marked';

// TipTap Editor Components
import TipTapEditor from '../components/editor/TipTapEditor';
import EditorToolbar from '../components/editor/EditorToolbar';
import { initializeContent, extractTitle } from '../utils/editorHelpers';

interface AdminEditorViewProps {
  note: Note;
  categoryHierarchy: CategoryLevel1[];
  onNavigate: (view: View, id?: string) => void;
  onRefreshNotes: () => Promise<void>;
  previousView: View;
}

const AdminEditorView: React.FC<AdminEditorViewProps> = ({ note, categoryHierarchy, onNavigate, onRefreshNotes, previousView }) => {
  const importInputRef = useRef<HTMLInputElement>(null);
  const coverInputRef = useRef<HTMLInputElement>(null);
  const editorContainerRef = useRef<HTMLDivElement>(null);
  const previewContainerRef = useRef<HTMLDivElement>(null);

  const [editor, setEditor] = useState<Editor | null>(null);
  const [content, setContent] = useState(initializeContent(note.title, note.content));
  const [coverImage, setCoverImage] = useState<string | undefined>(note.coverImage);
  const [showSettings, setShowSettings] = useState(true);
  const [visibility, setVisibility] = useState<VisibilityLevel>(note.visibility || 'Public');
  const [attachments, setAttachments] = useState<Attachment[]>(note.attachments || []);

  const [isEditorFullScreen, setIsEditorFullScreen] = useState(false);
  const [showPreview, setShowPreview] = useState(true);
  const [isImporting, setIsImporting] = useState(false);
  const [isPublishing, setIsPublishing] = useState(false);

  // Cascading Category State
  const [l1, setL1] = useState<string>('');
  const [l2, setL2] = useState<string>('');
  const [l3, setL3] = useState<string>('');

  useEffect(() => {
    if (note.category) {
      for (const cat1 of categoryHierarchy) {
        for (const cat2 of cat1.children) {
          const cat3 = cat2.children.find(c => c.name === note.category);
          if (cat3) {
            setL1(cat1.name); setL2(cat2.name); setL3(cat3.name);
            return;
          }
          if (cat2.name === note.category) {
            setL1(cat1.name); setL2(cat2.name);
            return;
          }
        }
        if (cat1.name === note.category) {
          setL1(cat1.name);
          return;
        }
      }
    }
  }, [note.category, categoryHierarchy]);

  const l2Options = useMemo(() => categoryHierarchy.find(c => c.name === l1)?.children || [], [l1, categoryHierarchy]);
  const l3Options = useMemo(() => l2Options.find(c => c.name === l2)?.children || [], [l2, l2Options]);

  const handleL1Change = (val: string) => { setL1(val); setL2(''); setL3(''); };
  const handleL2Change = (val: string) => { setL2(val); setL3(''); };

  // 添加键盘快捷键支持 (Ctrl+S / Cmd+S)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Ctrl+S (Windows/Linux) 或 Cmd+S (Mac)
      if ((e.ctrlKey || e.metaKey) && e.key === 's') {
        e.preventDefault(); // 阻止浏览器默认保存行为
        handleSave();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [content, l1, l2, l3, visibility, coverImage]); // 依赖项确保使用最新的状态

  // 同步滚动处理
  const handleEditorScroll = () => {
    if (!editorContainerRef.current || !previewContainerRef.current) return;

    const editor = editorContainerRef.current;
    const preview = previewContainerRef.current;

    // 计算编辑器的滚动比例
    const scrollPercentage = editor.scrollTop / (editor.scrollHeight - editor.clientHeight);

    // 应用到预览容器
    preview.scrollTop = scrollPercentage * (preview.scrollHeight - preview.clientHeight);
  };

  const handlePublish = async () => {
    // Extract title from editor
    const title = extractTitle(editor);

    // Validate required fields
    if (!title || title === '未命名笔记') {
      alert('请输入笔记标题（在编辑器第一行使用 # 标题）');
      return;
    }
    if (!content.trim() || content === '<h1></h1><p></p>') {
      alert('请输入笔记内容');
      return;
    }

    // Find categoryId based on selected category levels
    let categoryId: number | undefined;
    if (l3) {
      const cat3 = l3Options.find(c => c.name === l3);
      categoryId = cat3?.id ? parseInt(cat3.id, 10) : undefined;
    } else if (l2) {
      const cat2 = l2Options.find(c => c.name === l2);
      categoryId = cat2?.id ? parseInt(cat2.id, 10) : undefined;
    } else if (l1) {
      const cat1 = categoryHierarchy.find(c => c.name === l1);
      categoryId = cat1?.id ? parseInt(cat1.id, 10) : undefined;
    }

    if (!categoryId) {
      alert('请选择笔记分类');
      return;
    }

    setIsPublishing(true);
    try {
      // 判断是新建笔记还是更新现有笔记
      const isNewNote = !note.id || note.id === '';

      if (isNewNote) {
        // 新建笔记
        await notesAPI.createNote({
          title,
          content,
          categoryId,
          status: 'published',
          visibility,
          coverImage: coverImage || null, // 转换 undefined 为 null
        });
      } else {
        // 更新现有笔记
        await notesAPI.updateNote(parseInt(note.id, 10), {
          title,
          content,
          categoryId,
          status: 'published',
          visibility,
          coverImage: coverImage || null, // 转换 undefined 为 null
        });
      }

      alert('笔记发布成功！');
      // Refresh notes data
      await onRefreshNotes();
      // Navigate back to admin dashboard
      onNavigate(View.ADMIN_DASHBOARD);
    } catch (error) {
      console.error('Failed to publish note:', error);
      alert('发布失败：' + (error instanceof Error ? error.message : '未知错误'));
    } finally {
      setIsPublishing(false);
    }
  };

  const handleSaveDraft = async () => {
    // Extract title from editor
    const title = extractTitle(editor) || '未命名草稿';

    // Validate basic content
    if (!content.trim() || content === '<h1></h1><p></p>') {
      alert('请输入笔记内容');
      return;
    }

    // Find categoryId based on selected category levels
    let categoryId: number | undefined;
    if (l3) {
      const cat3 = l3Options.find(c => c.name === l3);
      categoryId = cat3?.id ? parseInt(cat3.id, 10) : undefined;
    } else if (l2) {
      const cat2 = l2Options.find(c => c.name === l2);
      categoryId = cat2?.id ? parseInt(cat2.id, 10) : undefined;
    } else if (l1) {
      const cat1 = categoryHierarchy.find(c => c.name === l1);
      categoryId = cat1?.id ? parseInt(cat1.id, 10) : undefined;
    }

    if (!categoryId) {
      alert('请选择笔记分类');
      return;
    }

    setIsPublishing(true);
    try {
      // 判断是新建笔记还是更新现有笔记
      const isNewNote = !note.id || note.id === '';

      if (isNewNote) {
        // 新建草稿
        const newNote = await notesAPI.createNote({
          title,
          content,
          categoryId,
          status: 'draft',
          visibility,
          coverImage: coverImage || null, // 转换 undefined 为 null
        });
        // 更新note.id以便后续更新
        note.id = newNote.note.id.toString();
      } else {
        // 更新现有笔记为草稿
        await notesAPI.updateNote(parseInt(note.id, 10), {
          title,
          content,
          categoryId,
          status: 'draft',
          visibility,
          coverImage: coverImage || null, // 转换 undefined 为 null
        });
      }

      alert('草稿保存成功！');
      // Refresh notes data
      await onRefreshNotes();
    } catch (error) {
      console.error('Failed to save draft:', error);
      alert('保存草稿失败：' + (error instanceof Error ? error.message : '未知错误'));
    } finally {
      setIsPublishing(false);
    }
  };

  // 保存笔记（不改变状态，不跳转）
  const handleSave = async () => {
    // Extract title from editor
    const title = extractTitle(editor) || '未命名笔记';

    // Validate basic content
    if (!content.trim() || content === '<h1></h1><p></p>') {
      alert('请输入笔记内容');
      return;
    }

    // Find categoryId based on selected category levels
    let categoryId: number | undefined;
    if (l3) {
      const cat3 = l3Options.find(c => c.name === l3);
      categoryId = cat3?.id ? parseInt(cat3.id, 10) : undefined;
    } else if (l2) {
      const cat2 = l2Options.find(c => c.name === l2);
      categoryId = cat2?.id ? parseInt(cat2.id, 10) : undefined;
    } else if (l1) {
      const cat1 = categoryHierarchy.find(c => c.name === l1);
      categoryId = cat1?.id ? parseInt(cat1.id, 10) : undefined;
    }

    if (!categoryId) {
      alert('请选择笔记分类');
      return;
    }

    setIsPublishing(true);
    try {
      // 判断是新建笔记还是更新现有笔记
      const isNewNote = !note.id || note.id === '';

      if (isNewNote) {
        // 新建笔记，默认保存为草稿
        const newNote = await notesAPI.createNote({
          title,
          content,
          categoryId,
          status: 'draft',
          visibility,
          coverImage: coverImage || null, // 转换 undefined 为 null
        });
        // 更新note.id以便后续更新
        note.id = newNote.note.id.toString();
        alert('笔记保存成功！');
      } else {
        // 更新现有笔记，保持原有状态不变
        await notesAPI.updateNote(parseInt(note.id, 10), {
          title,
          content,
          categoryId,
          status: note.status, // 保持原有状态
          visibility,
          coverImage: coverImage || null, // 转换 undefined 为 null
        });
        alert('笔记保存成功！');
      }

      // Refresh notes data
      await onRefreshNotes();
    } catch (error) {
      console.error('Failed to save note:', error);
      alert('保存失败：' + (error instanceof Error ? error.message : '未知错误'));
    } finally {
      setIsPublishing(false);
    }
  };

  const handleFileImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsImporting(true);
    const fileName = file.name;
    const extension = fileName.split('.').pop()?.toLowerCase();
    const suggestedTitle = fileName.replace(/\.[^/.]+$/, ""); // Remove extension

    try {
      if (extension === 'docx') {
        const reader = new FileReader();
        reader.onload = async (event) => {
          const arrayBuffer = event.target?.result as ArrayBuffer;
          const result = await mammoth.convertToHtml({ arrayBuffer });
          const html = result.value;

          // 直接使用HTML格式，保留原始格式
          setContent(initializeContent(suggestedTitle, html));
          setIsImporting(false);
        };
        reader.readAsArrayBuffer(file);
      } else if (extension === 'md' || extension === 'txt') {
        const reader = new FileReader();
        reader.onload = async (event) => {
          const text = event.target?.result as string;

          // 对于Markdown文件，解析为HTML以保留格式
          if (extension === 'md') {
            const html = await marked.parse(text);
            setContent(initializeContent(suggestedTitle, html));
          } else {
            // 对于纯文本文件，保持原样
            setContent(initializeContent(suggestedTitle, text));
          }
          setIsImporting(false);
        };
        reader.readAsText(file);
      } else {
        alert('暂不支持该文件格式的直接导入。请使用 .md, .txt 或 .docx 文件。');
        setIsImporting(false);
      }
    } catch (err) {
      console.error('Import failed:', err);
      alert('解析文件失败，请检查文件是否损坏。');
      setIsImporting(false);
    } finally {
      if (importInputRef.current) importInputRef.current.value = '';
    }
  };


  const handleFileUpload = async (file: File): Promise<{ fileUrl: string; fileName: string }> => {
    try {
      // Check if note exists, if not, save as draft first
      let noteId = note.id;

      if (!noteId || noteId === '') {
        // Extract title from editor
        const title = extractTitle(editor);

        // Validate required fields
        if (!title || title === '未命名笔记') {
          throw new Error('请先输入笔记标题（在编辑器第一行使用 # 标题）');
        }
        if (!content.trim() || content === '<h1></h1><p></p>') {
          throw new Error('请先输入笔记内容');
        }

        // Find categoryId
        let categoryId: number | undefined;
        if (l3) {
          const cat3 = l3Options.find(c => c.name === l3);
          categoryId = cat3?.id ? parseInt(cat3.id, 10) : undefined;
        } else if (l2) {
          const cat2 = l2Options.find(c => c.name === l2);
          categoryId = cat2?.id ? parseInt(cat2.id, 10) : undefined;
        } else if (l1) {
          const cat1 = categoryHierarchy.find(c => c.name === l1);
          categoryId = cat1?.id ? parseInt(cat1.id, 10) : undefined;
        }

        if (!categoryId) {
          throw new Error('请先选择笔记分类');
        }

        // Create note as draft
        const newNote = await notesAPI.createNote({
          title,
          content,
          categoryId,
          status: 'draft',
          visibility,
        });

        noteId = newNote.note.id.toString();
        // Update note object with new ID
        note.id = noteId;
      }

      const result = await attachmentsAPI.uploadAttachment(parseInt(noteId, 10), file);

      // Track uploaded attachment
      const newAttachment: Attachment = {
        id: result.attachment.id.toString(),
        name: result.attachment.originalName,
        size: result.attachment.fileSize,
        type: result.attachment.fileType,
        data: result.attachment.fileUrl
      };
      setAttachments([...attachments, newAttachment]);

      return {
        fileUrl: result.attachment.fileUrl,
        fileName: result.attachment.originalName
      };
    } catch (error) {
      console.error('Upload failed:', error);
      throw error;
    }
  };

  const handleCoverUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const base64 = await new Promise<string>((resolve) => {
      const reader = new FileReader();
      reader.onload = (event) => resolve(event.target?.result as string);
      reader.readAsDataURL(file);
    });
    setCoverImage(base64);
  };

  // 删除封面图
  const handleRemoveCover = () => {
    setCoverImage(undefined);
    // 清空文件输入
    if (coverInputRef.current) {
      coverInputRef.current.value = '';
    }
  };


  const visibilityOptions: { value: VisibilityLevel; label: string; icon: string }[] = [
    { value: 'Public', label: '公开访问', icon: 'public' },
    { value: 'Guest', label: '访客访问', icon: 'person_search' },
    { value: 'User', label: '注册用户', icon: 'person_check' },
    { value: 'Admin', label: '管理员', icon: 'shield_person' },
    { value: 'SuperAdmin', label: '超级管理员', icon: 'stars' },
  ];

  const renderEditor = () => {
    const title = extractTitle(editor);

    return (
      <div className={`flex flex-1 overflow-hidden gap-6 transition-all h-full ${isEditorFullScreen ? 'fixed inset-0 z-[60] bg-background-light dark:bg-background-dark p-6' : ''}`}>
        {isEditorFullScreen && (
          <div className="absolute top-4 right-4 flex items-center gap-2 z-[70]">
            <button
              onClick={() => setIsEditorFullScreen(false)}
              className="p-3 bg-white/90 dark:bg-black/60 backdrop-blur rounded-2xl text-text-main dark:text-white shadow-xl hover:scale-105 transition-all border border-gray-100 dark:border-white/10"
            >
              <span className="material-symbols-outlined">fullscreen_exit</span>
            </button>
          </div>
        )}
        <div className="flex-1 min-w-0 bg-surface-light dark:bg-surface-dark rounded-3xl shadow-soft border border-gray-100 dark:border-gray-800 flex flex-col relative min-h-[600px]">
          {/* 工具栏 - 固定在顶部 */}
          <div className="flex-shrink-0">
            <EditorToolbar
              editor={editor}
              onUploadFile={handleFileUpload}
              isEditorFullScreen={isEditorFullScreen}
              onToggleFullScreen={() => setIsEditorFullScreen(!isEditorFullScreen)}
              showPreview={showPreview}
              onTogglePreview={() => setShowPreview(!showPreview)}
            />
          </div>

          {/* 编辑区域 - 独立的可滚动块 */}
          <div
            ref={editorContainerRef}
            onScroll={handleEditorScroll}
            className="flex-1 overflow-y-auto overflow-x-hidden"
          >
            <TipTapEditor
              content={content}
              onChange={setContent}
              onUploadFile={handleFileUpload}
              onEditorReady={setEditor}
              noteId={parseInt(note.id, 10)}
            />
          </div>
        </div>
        <div
          ref={previewContainerRef}
          className={`${showPreview ? 'flex' : 'hidden'} flex-1 min-w-0 flex-col bg-surface-light dark:bg-surface-dark rounded-3xl shadow-soft border border-gray-100 dark:border-gray-800 overflow-y-auto p-10 prose prose-primary dark:prose-invert max-w-none hide-scrollbar`}
          style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
        >
          <h1 className="!mt-0 font-black tracking-tight">{title || '未命名笔记'}</h1>
          <div className="mb-8 flex flex-wrap gap-2 not-prose">
            {l1 && <span className="px-2.5 py-1 bg-primary/10 text-primary rounded-lg text-[10px] font-black uppercase tracking-widest border border-primary/20">{l1}</span>}
            {l2 && <span className="px-2.5 py-1 bg-primary/5 text-primary/70 rounded-lg text-[10px] font-black uppercase tracking-widest">{l2}</span>}
            {l3 && <span className="px-2.5 py-1 bg-secondary/10 text-secondary rounded-lg text-[10px] font-black uppercase tracking-widest">{l3}</span>}
          </div>
          {coverImage && (
            <div className="mb-8 rounded-2xl overflow-hidden aspect-[21/9] bg-gray-100 dark:bg-white/5">
              <img src={coverImage} className="w-full h-full object-cover" alt="封面预览" />
            </div>
          )}
          <div dangerouslySetInnerHTML={{ __html: content }} />
        </div>
      </div>
    );
  };


  // 获取返回按钮的目标视图，如果是从草稿箱来的则返回草稿箱，否则返回笔记管理页
  const getBackView = () => {
    if (previousView === View.ADMIN_DRAFTS) {
      return View.ADMIN_DRAFTS;
    }
    return View.ADMIN_DASHBOARD;
  };

  return (
    <div className="flex flex-col h-full bg-background-light dark:bg-background-dark font-display overflow-hidden">
      <header className="h-20 border-b border-gray-200 dark:border-gray-800 bg-white dark:bg-surface-dark flex items-center justify-between px-8 shrink-0 z-20 shadow-sm">
        <div className="flex items-center gap-6">
          <button onClick={() => onNavigate(getBackView())} className="p-2.5 text-text-muted hover:text-primary transition-all hover:bg-primary/5 rounded-xl">
            <span className="material-symbols-outlined">arrow_back</span>
          </button>
          <div className="text-sm text-text-muted font-medium">
            笔记编辑器
          </div>
        </div>
        <div className="flex items-center justify-end gap-3">
          <input type="file" ref={importInputRef} onChange={handleFileImport} accept=".md,.txt,.docx" className="hidden" />
          <button
            onClick={() => importInputRef.current?.click()}
            disabled={isImporting}
            className={`px-4 py-2.5 rounded-xl border-2 border-primary text-text-main hover:bg-primary/5 hover:border-primary text-sm font-black transition-all hover:-translate-y-0.5 active:scale-95 flex items-center gap-2 ${isImporting ? 'opacity-50' : ''}`}
            title="支持导入 .md, .txt, .docx"
          >
            {isImporting ? (
              <>
                <div className="w-3 h-3 border-2 border-primary border-t-transparent rounded-full animate-spin"></div>
                导入中...
              </>
            ) : (
              <>
                <span className="material-symbols-outlined text-[18px]">file_upload</span>
                导入文件
              </>
            )}
          </button>
          <button
            onClick={handleSave}
            disabled={isPublishing}
            className={`px-4 py-2.5 rounded-xl border-2 border-primary text-text-main hover:bg-primary/5 hover:border-primary text-sm font-black transition-all hover:-translate-y-0.5 active:scale-95 flex items-center gap-2 ${isPublishing ? 'opacity-50 cursor-not-allowed' : ''}`}
            title="保存当前内容 (Ctrl+S / Cmd+S)"
          >
            {isPublishing ? (
              <>
                <div className="animate-spin rounded-full h-4 w-4 border-2 border-primary border-t-transparent"></div>
                <span>保存中...</span>
              </>
            ) : (
              <>
                <span className="material-symbols-outlined text-[18px]">save</span>
                <span>保存</span>
              </>
            )}
          </button>
          <button
            onClick={handleSaveDraft}
            disabled={isPublishing}
            className={`px-4 py-2.5 rounded-xl border-2 border-primary text-text-main hover:bg-primary/5 hover:border-primary text-sm font-black transition-all hover:-translate-y-0.5 active:scale-95 flex items-center gap-2 ${isPublishing ? 'opacity-50 cursor-not-allowed' : ''}`}
            title="保存为草稿"
          >
            {isPublishing ? (
              <>
                <div className="animate-spin rounded-full h-4 w-4 border-2 border-primary border-t-transparent"></div>
                <span>保存中...</span>
              </>
            ) : (
              <>
                <span className="material-symbols-outlined text-[18px]">draft</span>
                <span>保存草稿</span>
              </>
            )}
          </button>
          <button
            onClick={handlePublish}
            disabled={isPublishing}
            className={`px-6 py-2.5 rounded-xl bg-primary text-white text-sm font-black hover:bg-primary-hover shadow-lg shadow-primary/20 transition-all hover:-translate-y-0.5 active:scale-95 flex items-center gap-2 ${isPublishing ? 'opacity-50 cursor-not-allowed' : ''}`}
          >
            {isPublishing ? (
              <>
                <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent"></div>
                <span>发布中...</span>
              </>
            ) : (
              <span>发布笔记</span>
            )}
          </button>
          <button
            className={`p-2.5 rounded-xl transition-all ${showSettings ? 'bg-primary/10 text-primary shadow-inner' : 'text-text-muted hover:bg-gray-100 dark:hover:bg-white/5'}`}
            onClick={() => setShowSettings(!showSettings)}
          >
            <span className="material-symbols-outlined">side_navigation</span>
          </button>
        </div>
      </header>

      <div className="flex flex-1 overflow-hidden relative">
        <main className="flex-1 flex flex-col relative min-w-0">
          {renderEditor()}
        </main>

        {showSettings && !isEditorFullScreen && (
          <aside className="w-80 bg-white dark:bg-surface-dark border-l border-gray-200 dark:border-gray-800 overflow-y-auto custom-scrollbar p-8 flex flex-col gap-10 animate-fade-in shrink-0 shadow-lg">
            <div className="space-y-6">
              <div className="flex flex-col gap-2">
                <h3 className="text-[10px] font-black uppercase tracking-[0.2em] text-gray-400 ml-1">所属分类 CATEGORY</h3>
                <div className="space-y-3">
                  <select value={l1} onChange={(e) => handleL1Change(e.target.value)} className="w-full p-4 bg-gray-50 dark:bg-gray-800 border-none rounded-2xl text-xs font-bold focus:ring-2 focus:ring-primary outline-none transition-all">
                    <option value="">选择一级分类...</option>
                    {categoryHierarchy.map(cat => <option key={cat.id} value={cat.name}>{cat.name}</option>)}
                  </select>
                  <select value={l2} disabled={!l1 || l2Options.length === 0} onChange={(e) => handleL2Change(e.target.value)} className="w-full p-4 bg-gray-50 dark:bg-gray-800 border-none rounded-2xl text-xs font-bold focus:ring-2 focus:ring-primary outline-none transition-all disabled:opacity-40">
                    <option value="">选择二级分类...</option>
                    {l2Options.map(cat => <option key={cat.id} value={cat.name}>{cat.name}</option>)}
                  </select>
                  <select value={l3} disabled={!l2 || l3Options.length === 0} onChange={(e) => setL3(e.target.value)} className="w-full p-4 bg-gray-50 dark:bg-gray-800 border-none rounded-2xl text-xs font-bold focus:ring-2 focus:ring-primary outline-none transition-all disabled:opacity-40">
                    <option value="">选择标签/三级...</option>
                    {l3Options.map(cat => <option key={cat.id} value={cat.name}>{cat.name}</option>)}
                  </select>
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-4">
              <h3 className="text-[10px] font-black uppercase tracking-[0.2em] text-gray-400 ml-1">可见性 VISIBILITY</h3>
              <div className="space-y-2">
                {visibilityOptions.map(option => (
                  <button key={option.value} onClick={() => setVisibility(option.value)} className={`w-full flex items-center justify-between p-4 rounded-2xl border-2 transition-all ${visibility === option.value ? 'bg-primary/5 border-primary text-primary shadow-sm' : 'bg-gray-50 dark:bg-gray-800 border-transparent text-text-muted hover:border-gray-200'}`}>
                    <div className="flex items-center gap-3">
                      <span className="material-symbols-outlined text-[20px]">{option.icon}</span>
                      <span className="text-xs font-bold">{option.label}</span>
                    </div>
                    {visibility === option.value && <span className="material-symbols-outlined text-[20px] fill">check_circle</span>}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-col gap-4">
              <h3 className="text-[10px] font-black uppercase tracking-[0.2em] text-gray-400 ml-1">封面图 COVER IMAGE (可选)</h3>
              <div className="relative group">
                <div 
                  onClick={() => coverInputRef.current?.click()}
                  className={`border-2 border-dashed border-gray-200 dark:border-gray-700 rounded-[2rem] overflow-hidden flex flex-col items-center justify-center text-center hover:border-primary/50 hover:bg-primary/[0.02] cursor-pointer transition-all bg-gray-50/50 ${coverImage ? 'h-40' : 'p-10'}`}
                >
                  <input type="file" ref={coverInputRef} onChange={handleCoverUpload} accept="image/*" className="hidden" />
                  {coverImage ? (
                    <img src={coverImage} alt="封面" className="w-full h-full object-cover" />
                  ) : (
                    <>
                      <div className="w-12 h-12 bg-white dark:bg-white/5 rounded-2xl flex items-center justify-center text-gray-300 group-hover:text-primary transition-all mb-3 shadow-sm">
                         <span className="material-symbols-outlined text-3xl">add_photo_alternate</span>
                      </div>
                      <p className="text-[10px] text-text-muted font-black uppercase tracking-widest">点击上传封面</p>
                    </>
                  )}
                </div>
                {coverImage && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation(); // 阻止事件冒泡，防止触发上传
                      handleRemoveCover();
                    }}
                    className="absolute -top-2 -right-2 w-8 h-8 bg-white dark:bg-surface-dark border border-gray-100 dark:border-gray-800 text-red-500 rounded-full shadow-lg flex items-center justify-center hover:scale-110 transition-transform z-10"
                    title="删除封面"
                  >
                    <span className="material-symbols-outlined text-sm">close</span>
                  </button>
                )}
              </div>
            </div>
          </aside>
        )}
      </div>
    </div>
  );
};

export default AdminEditorView;
