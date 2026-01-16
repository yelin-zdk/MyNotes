import React, { useEffect } from 'react'
import { useEditor, EditorContent, Editor } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import Placeholder from '@tiptap/extension-placeholder'
import Typography from '@tiptap/extension-typography'
import Image from '@tiptap/extension-image'
import Link from '@tiptap/extension-link'
import { Table } from '@tiptap/extension-table'
import { TableRow } from '@tiptap/extension-table-row'
import { TableCell } from '@tiptap/extension-table-cell'
import { TableHeader } from '@tiptap/extension-table-header'
import TaskList from '@tiptap/extension-task-list'
import TaskItem from '@tiptap/extension-task-item'
import { Color } from '@tiptap/extension-color'
import { TextStyle } from '@tiptap/extension-text-style'
import Underline from '@tiptap/extension-underline'
import Highlight from '@tiptap/extension-highlight'
import TextAlign from '@tiptap/extension-text-align'
import { SlashCommands } from './SlashCommands'
import './editor.css'

interface TipTapEditorProps {
  content: string
  onChange: (html: string) => void
  onUploadFile?: (file: File) => Promise<{ fileUrl: string; fileName: string }>
  onEditorReady?: (editor: Editor) => void
  noteId?: number
  editable?: boolean
}

const TipTapEditor: React.FC<TipTapEditorProps> = ({
  content,
  onChange,
  onUploadFile,
  onEditorReady,
  noteId,
  editable = true,
}) => {
  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: {
          levels: [1, 2, 3, 4, 5, 6],
        },
        codeBlock: {
          HTMLAttributes: {
            class: 'code-block bg-gray-100 dark:bg-gray-800 rounded-lg p-4 font-mono text-sm',
          },
        },
      }),
      Placeholder.configure({
        placeholder: ({ node }) => {
          if (node.type.name === 'heading' && node.attrs.level === 1) {
            return '在此输入您的创意标题...'
          }
          return '开始书写你的故事...'
        },
      }),
      Typography,
      Image.configure({
        inline: true,
        allowBase64: true,
        HTMLAttributes: {
          class: 'rounded-2xl max-w-full h-auto my-4',
        },
      }),
      Link.configure({
        openOnClick: false,
        HTMLAttributes: {
          class: 'text-primary hover:underline cursor-pointer',
          target: '_blank',
          rel: 'noopener noreferrer',
        },
      }),
      Table.configure({
        resizable: true,
        HTMLAttributes: {
          class: 'border-collapse table-auto w-full my-4',
        },
      }),
      TableRow,
      TableCell.configure({
        HTMLAttributes: {
          class: 'border border-gray-300 dark:border-gray-700 px-4 py-2',
        },
      }).extend({
        addAttributes() {
          return {
            ...this.parent?.(),
            backgroundColor: {
              default: null,
              parseHTML: element => element.style.backgroundColor || null,
              renderHTML: attributes => {
                if (!attributes.backgroundColor) {
                  return {}
                }
                return {
                  style: `background-color: ${attributes.backgroundColor}`,
                }
              },
            },
          }
        },
      }),
      TableHeader.configure({
        HTMLAttributes: {
          class: 'border border-gray-300 dark:border-gray-700 px-4 py-2 font-bold',
        },
      }).extend({
        addAttributes() {
          return {
            ...this.parent?.(),
            backgroundColor: {
              default: null,
              parseHTML: element => element.style.backgroundColor || null,
              renderHTML: attributes => {
                if (!attributes.backgroundColor) {
                  return {}
                }
                return {
                  style: `background-color: ${attributes.backgroundColor}`,
                }
              },
            },
          }
        },
      }),
      TaskList.configure({
        HTMLAttributes: {
          class: 'task-list',
        },
      }),
      TaskItem.configure({
        nested: true,
        HTMLAttributes: {
          class: 'task-item',
        },
      }),
      Color,
      TextStyle,
      Underline,
      Highlight.configure({
        multicolor: true,
      }),
      TextAlign.configure({
        types: ['heading', 'paragraph'],
        alignments: ['left', 'center', 'right', 'justify'],
      }),
      SlashCommands.configure({
        onUploadFile: onUploadFile,
      }),
    ],
    content: content,
    editable: editable,
    editorProps: {
      attributes: {
        class: 'max-w-none focus:outline-none p-8 min-h-[500px]',
      },
      handleDrop: (view, event, slice, moved) => {
        if (!moved && event.dataTransfer?.files?.length && onUploadFile) {
          event.preventDefault()
          const files = Array.from(event.dataTransfer.files)
          handleFilesUpload(files, event)
          return true
        }
        return false
      },
      handlePaste: (view, event, slice) => {
        const items = event.clipboardData?.items
        if (!items || !onUploadFile) return false

        const files: File[] = []
        for (let i = 0; i < items.length; i++) {
          const item = items[i]
          if (item.type.startsWith('image/')) {
            const file = item.getAsFile()
            if (file) files.push(file)
          }
        }

        if (files.length > 0) {
          event.preventDefault()
          handleFilesUpload(files, event)
          return true
        }
        return false
      },
    },
    onUpdate: ({ editor }) => {
      onChange(editor.getHTML())
    },
  })

  // 处理文件上传
  const handleFilesUpload = async (files: File[], event: DragEvent | ClipboardEvent) => {
    if (!onUploadFile || !editor) return

    for (const file of files) {
      try {
        const result = await onUploadFile(file)

        if (file.type.startsWith('image/')) {
          editor.chain().focus().setImage({ src: result.fileUrl }).run()
        } else {
          editor
            .chain()
            .focus()
            .insertContent(
              `<a href="${result.fileUrl}" target="_blank" rel="noopener noreferrer">${result.fileName}</a>`
            )
            .run()
        }
      } catch (error) {
        console.error('Upload failed:', error)
        alert(`上传失败: ${file.name}`)
      }
    }
  }

  // 当编辑器准备好时通知父组件
  useEffect(() => {
    if (editor && onEditorReady) {
      onEditorReady(editor)
    }
  }, [editor, onEditorReady])

  // 当外部内容变化时更新编辑器
  useEffect(() => {
    if (editor && content !== editor.getHTML()) {
      editor.commands.setContent(content)
    }
  }, [content, editor])

  return (
    <div className="tiptap-editor-wrapper">
      <EditorContent editor={editor} />
    </div>
  )
}

export default TipTapEditor
