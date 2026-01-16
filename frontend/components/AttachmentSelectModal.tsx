import React, { useState } from 'react';

interface Attachment {
  id: string | number;
  name?: string;
  originalName?: string;
  fileName?: string;
  size?: number;
  fileSize?: number;
  fileUrl?: string;
  data?: string;
  type?: string;
  fileType?: string;
}

interface AttachmentSelectModalProps {
  attachments: Attachment[];
  onClose: () => void;
  onDownload: (attachments: Attachment[]) => void;
}

const AttachmentSelectModal: React.FC<AttachmentSelectModalProps> = ({
  attachments,
  onClose,
  onDownload
}) => {
  const [selectedIds, setSelectedIds] = useState<Set<string | number>>(new Set());

  const toggleSelection = (id: string | number) => {
    const newSelected = new Set(selectedIds);
    if (newSelected.has(id)) {
      newSelected.delete(id);
    } else {
      newSelected.add(id);
    }
    setSelectedIds(newSelected);
  };

  const toggleSelectAll = () => {
    if (selectedIds.size === attachments.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(attachments.map(a => a.id)));
    }
  };

  const handleDownload = () => {
    const selected = attachments.filter(a => selectedIds.has(a.id));
    if (selected.length === 0) {
      alert('请至少选择一个附件');
      return;
    }
    onDownload(selected);
    onClose();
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
    if (['mp4', 'avi', 'mov'].includes(ext || '')) return 'video_file';
    return 'insert_drive_file';
  };

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-sm animate-fade-in"
        onClick={onClose}
      />

      {/* Modal */}
      <div className="relative w-full max-w-2xl bg-white dark:bg-surface-dark rounded-3xl shadow-2xl overflow-hidden animate-scale-in border border-white/10 flex flex-col max-h-[80vh]">
        {/* Header */}
        <header className="p-6 border-b border-gray-100 dark:border-gray-800 flex justify-between items-center shrink-0">
          <div>
            <h2 className="text-xl font-black text-text-main dark:text-white">选择要下载的附件</h2>
            <p className="text-sm text-text-muted mt-1">共 {attachments.length} 个附件</p>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-text-muted hover:text-primary transition-colors rounded-full hover:bg-gray-100 dark:hover:bg-white/5"
          >
            <span className="material-symbols-outlined">close</span>
          </button>
        </header>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6">
          {/* Select All */}
          <div className="mb-4 pb-4 border-b border-gray-100 dark:border-gray-800">
            <label className="flex items-center gap-3 cursor-pointer group">
              <div className="relative">
                <input
                  type="checkbox"
                  checked={selectedIds.size === attachments.length && attachments.length > 0}
                  onChange={toggleSelectAll}
                  className="w-5 h-5 rounded border-2 border-gray-300 dark:border-gray-600 text-primary focus:ring-2 focus:ring-primary/20 cursor-pointer"
                />
              </div>
              <span className="text-sm font-bold text-text-main dark:text-white group-hover:text-primary transition-colors">
                全选 ({selectedIds.size}/{attachments.length})
              </span>
            </label>
          </div>

          {/* Attachment List */}
          <div className="space-y-3">
            {attachments.map((file, index) => {
              const fileName = file.originalName || file.fileName || file.name || `附件_${index + 1}`;
              const fileSize = file.fileSize || file.size || 0;
              const displaySize = fileSize > 0 ? `${(fileSize / 1024).toFixed(1)} KB` : '未知大小';
              const isSelected = selectedIds.has(file.id);

              return (
                <label
                  key={file.id}
                  className={`flex items-center gap-4 p-4 rounded-xl border-2 transition-all cursor-pointer ${
                    isSelected
                      ? 'border-primary bg-primary/5'
                      : 'border-gray-100 dark:border-gray-800 hover:border-primary/30 hover:bg-gray-50 dark:hover:bg-white/5'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={isSelected}
                    onChange={() => toggleSelection(file.id)}
                    className="w-5 h-5 rounded border-2 border-gray-300 dark:border-gray-600 text-primary focus:ring-2 focus:ring-primary/20 cursor-pointer"
                  />
                  <div className="w-10 h-10 bg-white dark:bg-surface-dark rounded-lg flex items-center justify-center text-primary shadow-sm shrink-0">
                    <span className="material-symbols-outlined text-[20px]">{getFileIcon(fileName)}</span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-bold text-text-main dark:text-white truncate">{fileName}</p>
                    <p className="text-xs text-text-muted">{displaySize}</p>
                  </div>
                </label>
              );
            })}
          </div>
        </div>

        {/* Footer */}
        <footer className="p-6 border-t border-gray-100 dark:border-gray-800 flex justify-between items-center shrink-0">
          <span className="text-sm text-text-muted">
            已选择 {selectedIds.size} 个附件
          </span>
          <div className="flex gap-3">
            <button
              onClick={onClose}
              className="px-6 py-2.5 rounded-xl text-text-muted hover:text-text-main font-bold transition-all hover:bg-gray-100 dark:hover:bg-white/5"
            >
              取消
            </button>
            <button
              onClick={handleDownload}
              disabled={selectedIds.size === 0}
              className="px-6 py-2.5 rounded-xl bg-primary text-white font-bold hover:bg-primary-hover transition-all shadow-lg shadow-primary/20 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-primary flex items-center gap-2"
            >
              <span className="material-symbols-outlined text-[18px]">download</span>
              <span>下载选中项</span>
            </button>
          </div>
        </footer>
      </div>
    </div>
  );
};

export default AttachmentSelectModal;
