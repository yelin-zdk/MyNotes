import React, { useRef } from 'react'
import { Editor } from '@tiptap/react'

interface UploadButtonProps {
  editor: Editor | null
  onUploadFile?: (file: File) => Promise<{ fileUrl: string; fileName: string }>
  disabled?: boolean
}

const UploadButton: React.FC<UploadButtonProps> = ({ editor, onUploadFile, disabled = false }) => {
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files
    if (!files || !editor || !onUploadFile) return

    for (let i = 0; i < files.length; i++) {
      const file = files[i]
      try {
        const result = await onUploadFile(file)

        if (file.type.startsWith('image/')) {
          editor.chain().focus().setImage({ src: result.fileUrl }).run()
        } else {
          editor
            .chain()
            .focus()
            .insertContent(
              `<a href="${result.fileUrl}" target="_blank" rel="noopener noreferrer" class="inline-flex items-center gap-1 text-primary hover:underline">${result.fileName}</a>`
            )
            .run()
        }
      } catch (error) {
        console.error('Upload failed:', error)
        alert(`上传失败: ${file.name}`)
      }
    }

    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  return (
    <>
      <input
        ref={fileInputRef}
        type="file"
        multiple
        className="hidden"
        onChange={handleFileSelect}
        disabled={disabled}
      />
      <button
        onClick={() => fileInputRef.current?.click()}
        disabled={disabled || !editor}
        className="p-1.5 text-text-muted hover:text-primary hover:bg-white dark:hover:bg-white/10 rounded-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed"
        title="上传附件"
      >
        <span className="material-symbols-outlined text-[18px]">attach_file</span>
      </button>
    </>
  )
}

export default UploadButton
