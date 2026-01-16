
import React, { useState, useEffect, useRef, useMemo } from 'react';
import { View, Note, Attachment } from '../types';
import Prism from 'prismjs';
import 'prismjs/themes/prism-tomorrow.css';
import 'prismjs/components/prism-typescript';
import 'prismjs/components/prism-javascript';
import 'prismjs/components/prism-jsx';
import 'prismjs/components/prism-tsx';
import 'prismjs/components/prism-css';
import 'prismjs/components/prism-python';
import 'prismjs/components/prism-java';
import 'prismjs/components/prism-bash';

interface PostDetailViewProps {
  note: Note;
  onNavigate: (view: View, id?: string) => void;
  allNotes?: Note[];
  categoryHierarchy?: any[];
  previousView?: View;
}

interface TOCItem {
  id: string;
  text: string;
  level: number;
}

const PostDetailView: React.FC<PostDetailViewProps> = ({ note, onNavigate, allNotes = [], categoryHierarchy = [], previousView = View.RECENT }) => {
  const [tocItems, setTocItems] = useState<TOCItem[]>([]);
  const [activeId, setActiveId] = useState<string>('');
  const [scrollProgress, setScrollProgress] = useState(0);
  const [showBackToTop, setShowBackToTop] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showCopyToast, setShowCopyToast] = useState(false);
  const contentRef = useRef<HTMLDivElement>(null);
  const articleRef = useRef<HTMLElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // Build category breadcrumb path
  const categoryPath = useMemo(() => {
    if (!note.category || categoryHierarchy.length === 0) {
      return [note.category];
    }

    const path: string[] = [];

    // Search through category hierarchy to find the full path
    for (const level1 of categoryHierarchy) {
      if (level1.name === note.category) {
        path.push(level1.name);
        break;
      }

      for (const level2 of level1.children || []) {
        if (level2.name === note.category) {
          path.push(level1.name, level2.name);
          break;
        }

        for (const level3 of level2.children || []) {
          if (level3.name === note.category) {
            path.push(level1.name, level2.name, level3.name);
            break;
          }
        }

        if (path.length > 0) break;
      }

      if (path.length > 0) break;
    }

    return path.length > 0 ? path : [note.category];
  }, [note.category, categoryHierarchy]);

  // Calculate previous and next notes in the same category
  const { previousNote, nextNote } = useMemo(() => {
    if (!allNotes || allNotes.length === 0) {
      return { previousNote: null, nextNote: null };
    }

    // Filter notes by same category and published status
    const sameCategoryNotes = allNotes
      .filter(n => n.category === note.category && n.status === 'published')
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

    const currentIndex = sameCategoryNotes.findIndex(n => n.id === note.id);

    if (currentIndex === -1) {
      return { previousNote: null, nextNote: null };
    }

    return {
      previousNote: currentIndex < sameCategoryNotes.length - 1 ? sameCategoryNotes[currentIndex + 1] : null,
      nextNote: currentIndex > 0 ? sameCategoryNotes[currentIndex - 1] : null
    };
  }, [note, allNotes]);

  const handleDownload = (file: any) => {
    // 支持两种数据格式
    const downloadUrl = file.fileUrl || file.data;
    const fileName = file.originalName || file.fileName || file.name || `attachment_${file.id}`;

    if (!downloadUrl) {
      console.error('Invalid attachment data:', file);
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

  // 复制链接到剪贴板
  const handleCopyLink = async () => {
    try {
      const url = window.location.href;
      await navigator.clipboard.writeText(url);
      setShowCopyToast(true);
      setTimeout(() => setShowCopyToast(false), 2000);
    } catch (error) {
      console.error('Failed to copy link:', error);
      alert('复制失败，请手动复制地址栏链接');
    }
  };

  // 微信分享
  const handleWeChatShare = () => {
    const url = window.location.href;
    const title = note.title;
    const encodedUrl = encodeURIComponent(url);
    const encodedTitle = encodeURIComponent(title);

    // 生成微信分享二维码链接
    const qrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodedUrl}`;

    // 打开二维码弹窗
    const win = window.open('', '_blank', 'width=300,height=400');
    if (win) {
      win.document.write(`
        <html>
          <head>
            <title>微信扫码分享</title>
            <style>
              body {
                font-family: Arial, sans-serif;
                text-align: center;
                padding: 20px;
                background: #f5f5f5;
              }
              h3 { color: #333; margin-bottom: 10px; }
              p { color: #666; font-size: 14px; margin-bottom: 20px; }
              img { border: 1px solid #ddd; border-radius: 8px; }
            </style>
          </head>
          <body>
            <h3>微信扫码分享</h3>
            <p>${title}</p>
            <img src="${qrCodeUrl}" alt="微信分享二维码" />
            <p style="margin-top: 20px; font-size: 12px;">使用微信扫描二维码分享</p>
          </body>
        </html>
      `);
    }
  };

  // GitHub 分享
  const handleGitHubShare = () => {
    const url = window.location.href;
    const title = note.title;
    const excerpt = note.excerpt || '';

    // 构建 GitHub Issue/Discussion 链接
    const body = `${excerpt}\n\n阅读更多: ${url}`;
    const encodedTitle = encodeURIComponent(title);
    const encodedBody = encodeURIComponent(body);

    // 这里使用一个通用的分享方式，或者可以定制到特定的 GitHub repo
    const githubShareUrl = `https://github.com/share?title=${encodedTitle}&body=${encodedBody}`;

    // 或者可以直接复制 Markdown 格式的分享内容
    const markdownContent = `# ${title}\n\n${excerpt}\n\n[阅读更多](${url})`;

    navigator.clipboard.writeText(markdownContent).then(() => {
      alert('GitHub Markdown 分享内容已复制到剪贴板！\n\n你可以粘贴到 GitHub Issues、Discussions 或 README 中。');
    }).catch(() => {
      alert('复制失败，请手动复制');
    });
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

  // Process HTML content: add IDs to headings
  const processedContent = useMemo(() => {
    const tempDiv = document.createElement('div');
    tempDiv.innerHTML = note.content;

    // Add IDs to headings
    const headings = tempDiv.querySelectorAll('h1, h2, h3');
    let tocIndex = 0;

    headings.forEach((heading, index) => {
      const level = parseInt(heading.tagName.substring(1));

      // Skip first h1 (document title) - hide it
      if (level === 1 && index === 0) {
        (heading as HTMLElement).style.display = 'none';
        return;
      }

      const newId = `toc-${tocIndex}`;
      heading.id = newId;
      heading.classList.add('scroll-mt-24');
      tocIndex++;
    });

    return tempDiv.innerHTML;
  }, [note.content]);

  // Extract TOC from HTML content
  useEffect(() => {
    const items: TOCItem[] = [];
    const tempDiv = document.createElement('div');
    tempDiv.innerHTML = note.content;

    // Extract all headings (h1, h2, h3)
    const headings = tempDiv.querySelectorAll('h1, h2, h3');
    let tocIndex = 0;

    headings.forEach((heading, index) => {
      const level = parseInt(heading.tagName.substring(1));
      const text = heading.textContent || '';

      // Skip first h1 (document title)
      if (level === 1 && index === 0) {
        return;
      }

      items.push({
        id: `toc-${tocIndex}`,
        text,
        level
      });
      tocIndex++;
    });

    setTocItems(items);
  }, [note.content]);

  // Scroll progress tracking
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const handleScroll = () => {
      const scrollTop = container.scrollTop;
      const scrollHeight = container.scrollHeight;
      const clientHeight = container.clientHeight;
      const docHeight = scrollHeight - clientHeight;
      const progress = docHeight > 0 ? (scrollTop / docHeight) * 100 : 0;
      setScrollProgress(progress);
      setShowBackToTop(scrollTop > 500);
    };

    container.addEventListener('scroll', handleScroll);
    return () => container.removeEventListener('scroll', handleScroll);
  }, []);

  // Intersection Observer for TOC highlighting
  useEffect(() => {
    if (tocItems.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setActiveId(entry.target.id);
          }
        });
      },
      {
        rootMargin: '-20% 0px -35% 0px',
        threshold: 0
      }
    );

    const headings = document.querySelectorAll('[id^="toc-"]');
    headings.forEach((heading) => observer.observe(heading));

    return () => {
      headings.forEach((heading) => observer.unobserve(heading));
      observer.disconnect();
    };
  }, [tocItems, processedContent]);

  const scrollToHeading = (id: string) => {
    const element = document.getElementById(id);
    if (element && containerRef.current) {
      const container = containerRef.current;
      const containerRect = container.getBoundingClientRect();
      const elementRect = element.getBoundingClientRect();
      const offset = 100; // 顶部偏移量

      // 计算元素相对于容器的位置
      const relativeTop = elementRect.top - containerRect.top + container.scrollTop;

      container.scrollTo({
        top: relativeTop - offset,
        behavior: 'smooth'
      });
    }
  };

  const scrollToTop = () => {
    if (containerRef.current) {
      containerRef.current.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  // Highlight code blocks after content is rendered
  useEffect(() => {
    if (!articleRef.current) return;

    const timeoutId = setTimeout(() => {
      try {
        Prism.highlightAllUnder(articleRef.current!);
      } catch (error) {
        console.error('Prism highlighting error:', error);
      }
    }, 100);
    return () => clearTimeout(timeoutId);
  }, [processedContent]);

  return (
    <div ref={containerRef} className={`h-full overflow-y-auto scroll-smooth bg-background-light dark:bg-background-dark font-display ${isFullscreen ? 'fixed inset-0 z-50' : ''}`}>
      {/* Copy Link Toast */}
      {showCopyToast && (
        <div className="fixed top-24 left-1/2 transform -translate-x-1/2 z-50 animate-scale-in">
          <div className="bg-primary text-white px-6 py-3 rounded-xl shadow-2xl flex items-center gap-3">
            <span className="material-symbols-outlined text-[20px]">check_circle</span>
            <span className="font-bold">链接已复制到剪贴板</span>
          </div>
        </div>
      )}

      {/* Reading Progress Bar */}
      <div className="fixed top-0 left-0 right-0 h-1 bg-gray-200 dark:bg-gray-800 z-50">
        <div
          className="h-full bg-primary transition-all duration-150"
          style={{ width: `${scrollProgress}%` }}
        />
      </div>

      {/* Back to Top Button */}
      {showBackToTop && (
        <button
          onClick={scrollToTop}
          className="fixed bottom-8 right-8 z-40 w-14 h-14 bg-primary hover:bg-primary-hover text-white rounded-full shadow-2xl flex items-center justify-center transition-all hover:scale-110 md:bottom-12 md:right-12"
        >
          <span className="material-symbols-outlined text-[28px]">arrow_upward</span>
        </button>
      )}

      {/* Cinematic Cover Hero */}
      {!isFullscreen && note.coverImage && (
        <div className="relative w-full h-[40vh] md:h-[50vh] overflow-hidden bg-gray-900 animate-fade-in">
          <img src={note.coverImage} className="w-full h-full object-cover opacity-70" alt={note.title} />
          <div className="absolute inset-0 bg-gradient-to-t from-background-light dark:from-background-dark via-transparent to-transparent" />
          <div className="absolute inset-0 bg-gradient-to-b from-black/20 to-transparent" />
        </div>
      )}

      <div className={`mx-auto flex flex-col lg:flex-row ${isFullscreen ? 'max-w-[1000px] pt-24 px-8' : `max-w-[1280px] gap-8 lg:gap-16 px-4 sm:px-6 lg:px-12 ${note.coverImage ? '-mt-32 relative z-10' : 'py-8 lg:py-16'}`}`}>
        <article ref={articleRef} className={`flex-1 min-w-0 pb-32 animate-fade-in ${isFullscreen ? '' : `max-w-[800px] ${note.coverImage ? 'bg-white dark:bg-surface-dark p-6 sm:p-8 md:p-16 rounded-[2rem] lg:rounded-[3rem] shadow-2xl border border-gray-100 dark:border-gray-800' : ''}`}`}>
          {!isFullscreen && (
            <>
              <button
                onClick={() => onNavigate(previousView)}
                className="inline-flex items-center gap-2 mb-6 px-4 py-2.5 rounded-xl bg-gray-50 dark:bg-white/5 hover:bg-primary/10 dark:hover:bg-primary/20 transition-all text-text-main dark:text-white text-sm font-bold group"
              >
                <span className="material-symbols-outlined text-[20px] group-hover:translate-x-[-4px] transition-transform">arrow_back</span>
                <span>返回列表</span>
              </button>
              <nav className="flex flex-wrap items-center gap-2 mb-10 text-[10px] font-black uppercase tracking-[0.2em] text-text-muted">
                <button
                  onClick={() => onNavigate(View.HOME)}
                  className="hover:text-primary transition-colors"
                >
                  Home
                </button>
                {categoryPath.map((category, index) => (
                  <React.Fragment key={index}>
                    <span className="text-gray-300">/</span>
                    <span className={index === categoryPath.length - 1 ? "text-primary" : "text-text-muted hover:text-primary transition-colors"}>
                      {category}
                    </span>
                  </React.Fragment>
                ))}
                <span className="text-gray-300">/</span>
                <span className="text-text-muted bg-gray-50 dark:bg-white/5 px-2 py-0.5 rounded-lg border border-gray-100 dark:border-gray-800">Reading</span>
              </nav>
            </>
          )}

          <header className="mb-12">
            <div className="flex flex-wrap items-center gap-3 mb-6">
              <span className="px-3 py-1.5 rounded-xl bg-primary/10 text-primary text-[10px] font-black uppercase tracking-widest border border-primary/10">
                {note.category}
              </span>
              <span className={`px-3 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-widest border border-gray-100 dark:border-gray-800 ${
                note.visibility === 'Public' ? 'bg-emerald-50 text-emerald-500' : 'bg-orange-50 text-orange-600'
              }`}>
                {note.visibility}
              </span>
            </div>

            <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-black text-text-main dark:text-white leading-[1.1] mb-8 tracking-tight text-balance">
              {note.title}
            </h1>

            <div className="flex flex-wrap items-center gap-4 sm:gap-8 text-[11px] font-black uppercase tracking-widest text-text-muted pt-8 border-t border-gray-100 dark:border-gray-800">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-[20px] text-primary">calendar_today</span>
                <time>{note.date}</time>
              </div>
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-[20px] text-primary">schedule</span>
                <span>{note.readTime}</span>
              </div>
              {note.featured && (
                <div className="flex items-center gap-2 sm:ml-auto">
                  <span className="material-symbols-outlined text-[20px] text-yellow-500 fill">stars</span>
                  <span className="text-yellow-600">Featured Post</span>
                </div>
              )}
              <button
                onClick={() => setIsFullscreen(!isFullscreen)}
                className="ml-auto flex items-center gap-2 px-4 py-2 rounded-xl bg-gray-50 dark:bg-white/5 hover:bg-primary/10 dark:hover:bg-primary/20 transition-all text-text-main dark:text-white"
                title={isFullscreen ? "退出全屏" : "全屏阅读"}
              >
                <span className="material-symbols-outlined text-[20px]">
                  {isFullscreen ? 'fullscreen_exit' : 'fullscreen'}
                </span>
                <span className="hidden sm:inline">{isFullscreen ? '退出全屏' : '全屏阅读'}</span>
              </button>
            </div>
          </header>

          <div
            ref={contentRef}
            className="prose prose-lg sm:prose-xl prose-primary dark:prose-invert max-w-none text-text-main/80 dark:text-gray-300 leading-relaxed font-body"
            dangerouslySetInnerHTML={{ __html: processedContent }}
          />

          {/* Attachments Section */}
          {!isFullscreen && note.attachments && note.attachments.length > 0 && (
            <div className="mt-20 p-10 bg-gray-50 dark:bg-white/[0.03] rounded-[2.5rem] border border-gray-100 dark:border-gray-800 animate-fade-in shadow-inner">
              <div className="flex items-center justify-between mb-8">
                <h3 className="text-xl font-black text-text-main dark:text-white flex items-center gap-3">
                  <span className="material-symbols-outlined text-primary text-3xl">cloud_download</span>
                  资源附件
                </h3>
                <span className="px-3 py-1 bg-white dark:bg-surface-dark rounded-full text-[10px] font-black uppercase text-text-muted border border-gray-100 dark:border-gray-800 shadow-sm">{note.attachments.length} FILES</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {note.attachments.map((file: any) => {
                  const fileName = file.originalName || file.fileName || file.name || `附件_${file.id}`;
                  const fileSize = file.fileSize || file.size || 0;
                  return (
                    <button
                      key={file.id}
                      onClick={() => handleDownload(file)}
                      className="flex items-center gap-4 p-5 bg-white dark:bg-surface-dark rounded-2xl shadow-soft border border-gray-100 dark:border-gray-800 hover:border-primary/40 hover:shadow-xl transition-all text-left group"
                    >
                      <div className="w-12 h-12 bg-primary/5 rounded-xl flex items-center justify-center text-primary group-hover:scale-110 group-hover:bg-primary/10 transition-all">
                        <span className="material-symbols-outlined text-[28px]">{getFileIcon(fileName)}</span>
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-black text-text-main dark:text-white truncate mb-0.5">{fileName}</p>
                        <p className="text-[10px] font-black text-text-muted uppercase tracking-tighter">{(fileSize / 1024).toFixed(1)} KB • DOWNLOAD</p>
                      </div>
                      <span className="material-symbols-outlined text-gray-200 group-hover:text-primary transition-colors">download_for_offline</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {!isFullscreen && (previousNote || nextNote) && (
            <div className="mt-24 pt-12 border-t border-gray-100 dark:border-gray-800 grid grid-cols-1 md:grid-cols-2 gap-10">
              {previousNote ? (
                <button
                  onClick={() => onNavigate(View.DETAIL, previousNote.id)}
                  className="group flex flex-col p-6 rounded-[2rem] border border-gray-50 dark:border-gray-800 hover:border-primary/20 hover:bg-primary/[0.02] transition-all text-left"
                >
                  <span className="text-[10px] font-black text-text-muted uppercase tracking-[0.2em] mb-4 flex items-center gap-2 group-hover:text-primary transition-colors">
                    <span className="material-symbols-outlined text-[16px]">west</span>
                    Previous
                  </span>
                  <span className="font-black text-text-main dark:text-gray-200 text-xl leading-tight">{previousNote.title}</span>
                </button>
              ) : (
                <div></div>
              )}
              {nextNote ? (
                <button
                  onClick={() => onNavigate(View.DETAIL, nextNote.id)}
                  className="group flex flex-col items-end text-right p-6 rounded-[2rem] border border-gray-50 dark:border-gray-800 hover:border-primary/20 hover:bg-primary/[0.02] transition-all"
                >
                  <span className="text-[10px] font-black text-text-muted uppercase tracking-[0.2em] mb-4 flex items-center gap-2 group-hover:text-primary transition-colors">
                    Next
                    <span className="material-symbols-outlined text-[16px]">east</span>
                  </span>
                  <span className="font-black text-text-main dark:text-gray-200 text-xl leading-tight">{nextNote.title}</span>
                </button>
              ) : (
                <div></div>
              )}
            </div>
          )}
        </article>

        {/* Floating Sidebar TOC */}
        {!isFullscreen && (
          <aside className="w-full lg:w-72 shrink-0 lg:pt-4 lg:sticky lg:top-12 h-fit animate-fade-in hidden xl:block relative z-10">
          <div className="p-6 sm:p-8 bg-white dark:bg-surface-dark rounded-[2rem] lg:rounded-[2.5rem] shadow-soft border border-gray-100 dark:border-gray-800 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-32 bg-primary/5 rounded-full -mr-16 -mt-16 blur-3xl opacity-50 pointer-events-none" />

            <div className="space-y-6">
              {/* 目录导航 */}
              <div>
                <div className="flex gap-4 items-center mb-4">
                  <div className="w-10 h-10 rounded-xl bg-primary/5 flex items-center justify-center text-primary">
                    <span className="material-symbols-outlined text-[20px]">format_list_bulleted</span>
                  </div>
                  <div>
                    <h5 className="text-[10px] font-black text-text-main dark:text-white uppercase tracking-wider">目录导航</h5>
                    <p className="text-[9px] text-text-muted font-bold">QUICK NAVIGATION</p>
                  </div>
                </div>

                {tocItems.length > 0 ? (
                  <nav className="max-h-[300px] overflow-y-auto custom-scrollbar">
                    <ul className="space-y-2">
                      {tocItems.map((item, index) => (
                        <li key={item.id} style={{ paddingLeft: item.level === 1 ? '0' : item.level === 2 ? '1rem' : '2rem' }}>
                          <button
                            type="button"
                            onClick={() => scrollToHeading(item.id)}
                            className={`relative z-10 block w-full text-left px-3 py-2 rounded-lg transition-all text-[11px] font-bold flex items-center gap-2 cursor-pointer ${
                              activeId === item.id
                                ? 'bg-primary/10 text-primary dark:text-emerald-400'
                                : 'text-text-muted hover:bg-gray-50 dark:hover:bg-white/5 hover:text-text-main'
                            }`}
                          >
                            <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${
                              activeId === item.id ? 'bg-primary dark:bg-emerald-400' : 'bg-gray-300 dark:bg-gray-600'
                            }`}></span>
                            <span className="flex-1">{item.text}</span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  </nav>
                ) : (
                  <p className="text-xs text-text-muted italic">暂无目录</p>
                )}
              </div>

              {/* 分享到社区 */}
              <div className="pt-6 border-t border-gray-50 dark:border-gray-800">
                <div className="flex gap-4 items-center mb-4">
                  <div className="w-10 h-10 rounded-xl bg-primary/5 flex items-center justify-center text-primary">
                    <span className="material-symbols-outlined text-[20px]">share</span>
                  </div>
                  <div>
                    <h5 className="text-[10px] font-black text-text-main dark:text-white uppercase tracking-wider">分享到社区</h5>
                    <p className="text-[9px] text-text-muted font-bold">SHARE THIS KNOWLEDGE</p>
                  </div>
                </div>
                <div className="flex gap-3">
                  <button
                    onClick={handleCopyLink}
                    className="flex-1 py-2 rounded-lg bg-gray-50 dark:bg-white/5 hover:bg-primary/10 transition-colors group relative"
                    title="复制链接"
                  >
                    <span className="material-symbols-outlined text-[18px] group-hover:text-primary transition-colors">link</span>
                  </button>
                  <button
                    onClick={handleWeChatShare}
                    className="flex-1 py-2 rounded-lg bg-gray-50 dark:bg-white/5 hover:bg-primary/10 transition-colors group"
                    title="微信分享"
                  >
                    <svg className="w-[18px] h-[18px] mx-auto group-hover:fill-primary transition-colors fill-current" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                      <path d="M8.691 2.188C3.891 2.188 0 5.476 0 9.53c0 2.212 1.17 4.203 3.002 5.55a.59.59 0 0 1 .213.665l-.39 1.48c-.019.07-.048.141-.048.213 0 .163.13.295.29.295a.326.326 0 0 0 .167-.054l1.903-1.114a.864.864 0 0 1 .717-.098 10.16 10.16 0 0 0 2.837.403c.276 0 .543-.027.811-.05-.857-2.578.157-4.972 1.932-6.446 1.703-1.415 3.882-1.98 5.853-1.838-.576-3.583-4.196-6.348-8.596-6.348zM5.785 5.991c.642 0 1.162.529 1.162 1.18a1.17 1.17 0 0 1-1.162 1.178A1.17 1.17 0 0 1 4.623 7.17c0-.651.52-1.18 1.162-1.18zm5.813 0c.642 0 1.162.529 1.162 1.18a1.17 1.17 0 0 1-1.162 1.178 1.17 1.17 0 0 1-1.162-1.178c0-.651.52-1.18 1.162-1.18zm5.34 2.867c-1.797-.052-3.746.512-5.28 1.786-1.72 1.428-2.687 3.72-1.78 6.22.942 2.453 3.666 4.229 6.884 4.229.826 0 1.622-.12 2.361-.336a.722.722 0 0 1 .598.082l1.584.926a.272.272 0 0 0 .14.047c.134 0 .24-.111.24-.247 0-.06-.023-.12-.038-.177l-.327-1.233a.582.582 0 0 1-.023-.156.49.49 0 0 1 .201-.398C23.024 18.48 24 16.82 24 14.98c0-3.21-2.931-5.837-6.656-6.088V8.89c-.135-.01-.27-.03-.406-.03zm-2.53 3.274c.535 0 .969.44.969.982a.976.976 0 0 1-.969.983.976.976 0 0 1-.969-.983c0-.542.434-.982.969-.982zm4.844 0c.535 0 .969.44.969.982a.976.976 0 0 1-.969.983.976.976 0 0 1-.969-.983c0-.542.434-.982.969-.982z"/>
                    </svg>
                  </button>
                  <button
                    onClick={handleGitHubShare}
                    className="flex-1 py-2 rounded-lg bg-gray-50 dark:bg-white/5 hover:bg-primary/10 transition-colors group"
                    title="GitHub 分享"
                  >
                    <svg className="w-[18px] h-[18px] mx-auto group-hover:fill-primary transition-colors fill-current" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                      <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0 0 24 12c0-6.63-5.37-12-12-12z"/>
                    </svg>
                  </button>
                </div>
              </div>
            </div>
          </div>
          </aside>
        )}
      </div>
    </div>
  );
};

export default PostDetailView;
