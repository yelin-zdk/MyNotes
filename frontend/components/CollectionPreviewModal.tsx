
import React from 'react';
import { CollectionItem, Attachment } from '../types';

interface CollectionPreviewModalProps {
  item: CollectionItem | null;
  onClose: () => void;
}

const CollectionPreviewModal: React.FC<CollectionPreviewModalProps> = ({ item, onClose }) => {
  if (!item) return null;

  const getTypeColor = (type: string) => {
    switch (type) {
      case 'video': return 'text-red-500 bg-red-500/10';
      case 'tool': return 'text-blue-500 bg-blue-500/10';
      case 'pdf': return 'text-orange-500 bg-orange-500/10';
      case 'word': return 'text-blue-600 bg-blue-600/10';
      case 'excel': return 'text-emerald-600 bg-emerald-600/10';
      case 'image': return 'text-purple-500 bg-purple-500/10';
      case 'document': return 'text-emerald-500 bg-emerald-500/10';
      default: return 'text-primary bg-primary/10';
    }
  };

  const handleDownload = (file: any) => {
    // 支持两种数据格式：
    // 1. 前端模拟数据：{ data: base64, name: string, size: number }
    // 2. 后端真实数据：{ fileUrl: string, originalName: string, fileSize: number }
    const downloadUrl = file.fileUrl || file.data;
    const fileName = file.originalName || file.fileName || file.name || `attachment_${file.id}`;

    if (!downloadUrl) {
      console.error('Invalid file data for download:', file);
      alert('附件数据无效，无法下载');
      return;
    }

    // 如果是URL直接下载，如果是base64则创建blob
    if (downloadUrl.startsWith('http://') || downloadUrl.startsWith('https://')) {
      // 直接打开URL下载
      const link = document.createElement('a');
      link.href = downloadUrl;
      link.download = fileName;
      link.target = '_blank';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } else {
      // Base64数据
      const link = document.createElement('a');
      link.href = downloadUrl;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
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
    if (['mp3', 'wav', 'ogg'].includes(ext || '')) return 'audio_file';
    return 'insert_drive_file';
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-black/60 backdrop-blur-sm animate-fade-in" 
        onClick={onClose}
      />
      
      {/* Modal Container */}
      <div className="relative w-full max-w-2xl bg-white dark:bg-surface-dark rounded-3xl shadow-2xl overflow-hidden animate-scale-in border border-white/10 flex flex-col max-h-[90vh]">
        <header className="p-6 border-b border-gray-100 dark:border-gray-800 flex justify-between items-center shrink-0">
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${getTypeColor(item.type)}`}>
              <span className="material-symbols-outlined">{item.icon || 'link'}</span>
            </div>
            <div>
              <h2 className="text-xl font-bold text-text-main dark:text-white leading-tight">{item.title}</h2>
              <p className="text-xs text-text-muted font-bold uppercase tracking-wider">{item.category} • {item.type}</p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="p-2 text-text-muted hover:text-primary transition-colors rounded-full hover:bg-gray-100 dark:hover:bg-white/5"
          >
            <span className="material-symbols-outlined">close</span>
          </button>
        </header>

        <div className="p-8 overflow-y-auto flex-1 font-display">
          <div className="prose prose-primary dark:prose-invert max-w-none">
            <p className="text-lg text-text-main dark:text-gray-200 font-medium mb-6 leading-relaxed">
              {item.description}
            </p>

            {item.url && (
              <a
                href={item.url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex w-full items-center justify-center gap-2 py-4 bg-primary hover:bg-primary-hover text-white font-black rounded-2xl shadow-lg shadow-primary/20 transition-all hover:-translate-y-0.5 mb-6"
              >
                <span>访问外部链接</span>
                <span className="material-symbols-outlined text-lg">open_in_new</span>
              </a>
            )}

            {item.attachments && item.attachments.length > 0 && (
              <div className="space-y-4">
                <h4 className="text-xs font-bold text-text-muted uppercase tracking-widest">附件下载 ({item.attachments.length})</h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {item.attachments.map((file: any, index: number) => {
                    // 兼容前端模拟数据和后端真实数据
                    const fileName = file.originalName || file.fileName || file.name || `附件_${index + 1}`;
                    const fileSize = file.fileSize || file.size || 0;
                    const displaySize = fileSize > 0 ? `${(fileSize / 1024).toFixed(1)} KB` : '未知大小';

                    return (
                      <button
                        key={file.id || `file-${index}`}
                        onClick={() => handleDownload(file)}
                        className="flex items-center gap-3 p-3 bg-gray-50 dark:bg-white/5 rounded-xl border border-gray-100 dark:border-gray-800 hover:border-primary/30 hover:bg-white dark:hover:bg-white/10 transition-all text-left group"
                      >
                        <div className="w-10 h-10 bg-white dark:bg-surface-dark rounded-lg flex items-center justify-center text-primary shadow-sm">
                          <span className="material-symbols-outlined text-[20px]">{getFileIcon(fileName)}</span>
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-bold text-text-main dark:text-white truncate">{fileName}</p>
                          <p className="text-[10px] text-text-muted">{displaySize}</p>
                        </div>
                        <span className="material-symbols-outlined text-gray-300 group-hover:text-primary transition-colors text-[20px]">download</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {!item.url && (!item.attachments || item.attachments.length === 0) && (
              <div className="py-8 text-center text-text-muted italic bg-gray-50 dark:bg-white/5 rounded-2xl">
                暂无直达内容或附件
              </div>
            )}
          </div>
        </div>

        <footer className="p-4 bg-gray-50 dark:bg-black/20 border-t border-gray-100 dark:border-gray-800 flex justify-between items-center text-[10px] text-text-muted font-bold uppercase tracking-widest shrink-0">
          <span>Added on {item.dateAdded}</span>
          <span>Personal Collection</span>
        </footer>
      </div>
    </div>
  );
};

export default CollectionPreviewModal;
