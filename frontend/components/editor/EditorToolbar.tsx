import React, { useState, useEffect } from 'react'
import { Editor } from '@tiptap/react'
import UploadButton from './UploadButton'
import TableSelector from './TableSelector'

interface EditorToolbarProps {
  editor: Editor | null
  onUploadFile?: (file: File) => Promise<{ fileUrl: string; fileName: string }>
  isEditorFullScreen?: boolean
  onToggleFullScreen?: () => void
  showPreview?: boolean
  onTogglePreview?: () => void
}

const EditorToolbar: React.FC<EditorToolbarProps> = ({
  editor,
  onUploadFile,
  isEditorFullScreen,
  onToggleFullScreen,
  showPreview,
  onTogglePreview
}) => {
  const [showTableSelector, setShowTableSelector] = useState(false)
  const [showTextColorPicker, setShowTextColorPicker] = useState(false)
  const [showHighlightPicker, setShowHighlightPicker] = useState(false)
  const [showImageMenu, setShowImageMenu] = useState(false)
  const [, forceUpdate] = useState({})

  // 监听编辑器选择变化，强制更新组件
  useEffect(() => {
    if (!editor) return

    const handleUpdate = () => {
      forceUpdate({})
    }

    editor.on('selectionUpdate', handleUpdate)
    editor.on('transaction', handleUpdate)

    return () => {
      editor.off('selectionUpdate', handleUpdate)
      editor.off('transaction', handleUpdate)
    }
  }, [editor])

  if (!editor) return null

  const ToolbarButton: React.FC<{
    onClick: () => void
    isActive?: boolean
    icon: string
    title: string
    disabled?: boolean
  }> = ({ onClick, isActive, icon, title, disabled }) => (
    <button
      onMouseDown={(e) => {
        e.preventDefault() // 防止失去编辑器焦点
        onClick()
      }}
      disabled={disabled}
      className={`p-1.5 rounded-lg transition-all ${
        isActive
          ? 'bg-primary text-white'
          : 'text-text-muted hover:text-primary hover:bg-white dark:hover:bg-white/10'
      } disabled:opacity-50 disabled:cursor-not-allowed`}
      title={title}
    >
      <span className="material-symbols-outlined text-[18px]">{icon}</span>
    </button>
  )

  const addLink = () => {
    const url = window.prompt('输入链接 URL:')
    if (url) {
      editor.chain().focus().setLink({ href: url }).run()
    }
  }

  const addImageByUrl = () => {
    const url = window.prompt('输入图片 URL:')
    if (url) {
      editor.chain().focus().setImage({ src: url }).insertContent('<p></p>').run()
    }
    setShowImageMenu(false)
  }

  const uploadImage = () => {
    const input = document.createElement('input')
    input.type = 'file'
    input.accept = 'image/*'
    input.onchange = async (e) => {
      const file = (e.target as HTMLInputElement).files?.[0]
      if (file && onUploadFile) {
        try {
          const result = await onUploadFile(file)
          editor.chain().focus().setImage({ src: result.fileUrl }).insertContent('<p></p>').run()
        } catch (error: any) {
          console.error('Upload failed:', error)
          const errorMessage = error?.message || error?.toString() || '未知错误'
          alert(`上传失败: ${file.name}\n原因: ${errorMessage}`)
        }
      }
    }
    input.click()
    setShowImageMenu(false)
  }

  const setCellBackgroundColor = (color: string) => {
    // 同时更新tableCell和tableHeader的背景色
    if (editor.isActive('tableHeader')) {
      editor.chain().focus().updateAttributes('tableHeader', { backgroundColor: color }).run()
    } else {
      editor.chain().focus().updateAttributes('tableCell', { backgroundColor: color }).run()
    }
  }

  const ColorButton: React.FC<{ color: string; title: string }> = ({ color, title }) => (
    <button
      onMouseDown={(e) => {
        e.preventDefault() // 防止失去编辑器焦点
        setCellBackgroundColor(color)
      }}
      className="w-6 h-6 rounded border border-gray-300 dark:border-gray-600 hover:scale-110 transition-transform"
      style={{ backgroundColor: color }}
      title={title}
    />
  )

  const TextColorButton: React.FC<{ color: string; title: string; onClick?: () => void }> = ({ color, title, onClick }) => (
    <button
      onMouseDown={(e) => {
        e.preventDefault()
        editor.chain().focus().setColor(color).run()
        onClick?.()
      }}
      className="w-6 h-6 rounded border border-gray-300 dark:border-gray-600 hover:scale-110 transition-transform flex items-center justify-center"
      title={title}
    >
      <div className="w-4 h-1 rounded" style={{ backgroundColor: color }} />
    </button>
  )

  const HighlightButton: React.FC<{ color: string; title: string; onClick?: () => void }> = ({ color, title, onClick }) => (
    <button
      onMouseDown={(e) => {
        e.preventDefault()
        editor.chain().focus().toggleHighlight({ color }).run()
        onClick?.()
      }}
      className="w-6 h-6 rounded border border-gray-300 dark:border-gray-600 hover:scale-110 transition-transform"
      style={{ backgroundColor: color }}
      title={title}
    />
  )

  return (
    <div className="flex items-center gap-1 p-2 border-b border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 flex-wrap">
      {/* 文本格式 */}
      <div className="flex items-center gap-1 pr-2 border-r border-gray-200 dark:border-gray-700">
        <ToolbarButton
          onClick={() => editor.chain().focus().toggleBold().run()}
          isActive={editor.isActive('bold')}
          icon="format_bold"
          title="粗体 (Ctrl+B)"
        />
        <ToolbarButton
          onClick={() => editor.chain().focus().toggleItalic().run()}
          isActive={editor.isActive('italic')}
          icon="format_italic"
          title="斜体 (Ctrl+I)"
        />
        <ToolbarButton
          onClick={() => editor.chain().focus().toggleUnderline().run()}
          isActive={editor.isActive('underline')}
          icon="format_underlined"
          title="下划线 (Ctrl+U)"
        />
        <ToolbarButton
          onClick={() => editor.chain().focus().toggleStrike().run()}
          isActive={editor.isActive('strike')}
          icon="strikethrough_s"
          title="删除线"
        />
        <ToolbarButton
          onClick={() => editor.chain().focus().toggleCode().run()}
          isActive={editor.isActive('code')}
          icon="code"
          title="行内代码"
        />
      </div>

      {/* 字体颜色 */}
      <div className="flex items-center gap-1 pr-2 border-r border-gray-200 dark:border-gray-700 relative">
        <button
          onMouseDown={(e) => {
            e.preventDefault()
            setShowTextColorPicker(!showTextColorPicker)
          }}
          className={`p-1.5 rounded-lg transition-all flex items-center gap-1 ${
            showTextColorPicker
              ? 'bg-primary text-white'
              : 'text-text-muted hover:text-primary hover:bg-white dark:hover:bg-white/10'
          }`}
          title="字体颜色"
        >
          <span className="material-symbols-outlined text-[18px]">format_color_text</span>
          <span className="material-symbols-outlined text-[14px]">arrow_drop_down</span>
        </button>
        {showTextColorPicker && (
          <div className="absolute top-full left-0 mt-1 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg p-2 z-[100] flex flex-col gap-2">
            <div className="flex items-center gap-1">
              <TextColorButton color="#000000" title="黑色" onClick={() => setShowTextColorPicker(false)} />
              <TextColorButton color="#ef4444" title="红色" onClick={() => setShowTextColorPicker(false)} />
              <TextColorButton color="#f59e0b" title="橙色" onClick={() => setShowTextColorPicker(false)} />
              <TextColorButton color="#eab308" title="黄色" onClick={() => setShowTextColorPicker(false)} />
              <TextColorButton color="#22c55e" title="绿色" onClick={() => setShowTextColorPicker(false)} />
              <TextColorButton color="#3b82f6" title="蓝色" onClick={() => setShowTextColorPicker(false)} />
              <TextColorButton color="#a855f7" title="紫色" onClick={() => setShowTextColorPicker(false)} />
            </div>
            <button
              onMouseDown={(e) => {
                e.preventDefault()
                editor.chain().focus().unsetColor().run()
                setShowTextColorPicker(false)
              }}
              className="text-xs px-2 py-1 rounded hover:bg-gray-100 dark:hover:bg-gray-700 text-left"
            >
              移除颜色
            </button>
          </div>
        )}
      </div>

      {/* 字体背景色/高亮 */}
      <div className="flex items-center gap-1 pr-2 border-r border-gray-200 dark:border-gray-700 relative">
        <button
          onMouseDown={(e) => {
            e.preventDefault()
            setShowHighlightPicker(!showHighlightPicker)
          }}
          className={`p-1.5 rounded-lg transition-all flex items-center gap-1 ${
            showHighlightPicker
              ? 'bg-primary text-white'
              : 'text-text-muted hover:text-primary hover:bg-white dark:hover:bg-white/10'
          }`}
          title="字体背景色"
        >
          <span className="material-symbols-outlined text-[18px]">border_color</span>
          <span className="material-symbols-outlined text-[14px]">arrow_drop_down</span>
        </button>
        {showHighlightPicker && (
          <div className="absolute top-full left-0 mt-1 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg p-2 z-[100] flex flex-col gap-2">
            <div className="flex items-center gap-1">
              <HighlightButton color="#fef3c7" title="黄色高亮" onClick={() => setShowHighlightPicker(false)} />
              <HighlightButton color="#dbeafe" title="蓝色高亮" onClick={() => setShowHighlightPicker(false)} />
              <HighlightButton color="#dcfce7" title="绿色高亮" onClick={() => setShowHighlightPicker(false)} />
              <HighlightButton color="#fce7f3" title="粉色高亮" onClick={() => setShowHighlightPicker(false)} />
              <HighlightButton color="#f3f4f6" title="灰色高亮" onClick={() => setShowHighlightPicker(false)} />
            </div>
            <button
              onMouseDown={(e) => {
                e.preventDefault()
                editor.chain().focus().unsetHighlight().run()
                setShowHighlightPicker(false)
              }}
              className="text-xs px-2 py-1 rounded hover:bg-gray-100 dark:hover:bg-gray-700 text-left"
            >
              移除高亮
            </button>
          </div>
        )}
      </div>

      {/* 标题 */}
      <div className="flex items-center gap-1 pr-2 border-r border-gray-200 dark:border-gray-700">
        <ToolbarButton
          onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}
          isActive={editor.isActive('heading', { level: 1 })}
          icon="format_h1"
          title="标题 1"
        />
        <ToolbarButton
          onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
          isActive={editor.isActive('heading', { level: 2 })}
          icon="format_h2"
          title="标题 2"
        />
        <ToolbarButton
          onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}
          isActive={editor.isActive('heading', { level: 3 })}
          icon="format_h3"
          title="标题 3"
        />
      </div>

      {/* 列表 */}
      <div className="flex items-center gap-1 pr-2 border-r border-gray-200 dark:border-gray-700">
        <ToolbarButton
          onClick={() => editor.chain().focus().toggleBulletList().run()}
          isActive={editor.isActive('bulletList')}
          icon="format_list_bulleted"
          title="无序列表"
        />
        <ToolbarButton
          onClick={() => editor.chain().focus().toggleOrderedList().run()}
          isActive={editor.isActive('orderedList')}
          icon="format_list_numbered"
          title="有序列表"
        />
        <ToolbarButton
          onClick={() => editor.chain().focus().toggleTaskList().run()}
          isActive={editor.isActive('taskList')}
          icon="check_box"
          title="待办列表"
        />
      </div>

      {/* 对齐方式 */}
      <div className="flex items-center gap-1 pr-2 border-r border-gray-200 dark:border-gray-700">
        <ToolbarButton
          onClick={() => editor.chain().focus().setTextAlign('left').run()}
          isActive={editor.isActive({ textAlign: 'left' })}
          icon="format_align_left"
          title="左对齐"
        />
        <ToolbarButton
          onClick={() => editor.chain().focus().setTextAlign('center').run()}
          isActive={editor.isActive({ textAlign: 'center' })}
          icon="format_align_center"
          title="居中对齐"
        />
        <ToolbarButton
          onClick={() => editor.chain().focus().setTextAlign('right').run()}
          isActive={editor.isActive({ textAlign: 'right' })}
          icon="format_align_right"
          title="右对齐"
        />
        <ToolbarButton
          onClick={() => editor.chain().focus().setTextAlign('justify').run()}
          isActive={editor.isActive({ textAlign: 'justify' })}
          icon="format_align_justify"
          title="两端对齐"
        />
      </div>

      {/* 插入元素 */}
      <div className="flex items-center gap-1 pr-2 border-r border-gray-200 dark:border-gray-700">
        <ToolbarButton
          onClick={addLink}
          isActive={editor.isActive('link')}
          icon="link"
          title="插入链接"
        />
        <div className="relative">
          <ToolbarButton
            onClick={() => setShowImageMenu(!showImageMenu)}
            icon="image"
            title="插入图片"
            isActive={showImageMenu}
          />
          {showImageMenu && (
            <div className="absolute top-full left-0 mt-1 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg py-1 z-[100] min-w-[140px]">
              <button
                onMouseDown={(e) => {
                  e.preventDefault()
                  addImageByUrl()
                }}
                className="w-full text-left px-3 py-2 text-sm hover:bg-gray-100 dark:hover:bg-gray-700 flex items-center gap-2"
              >
                <span className="material-symbols-outlined text-[18px]">link</span>
                通过URL添加
              </button>
              <button
                onMouseDown={(e) => {
                  e.preventDefault()
                  uploadImage()
                }}
                className="w-full text-left px-3 py-2 text-sm hover:bg-gray-100 dark:hover:bg-gray-700 flex items-center gap-2"
              >
                <span className="material-symbols-outlined text-[18px]">upload</span>
                上传图片
              </button>
            </div>
          )}
        </div>
        <ToolbarButton
          onClick={() => {
            if (editor.isActive('codeBlock')) {
              editor.chain().focus().toggleCodeBlock().run()
            } else {
              editor.chain().focus().toggleCodeBlock().insertContent('<p></p>').run()
            }
          }}
          isActive={editor.isActive('codeBlock')}
          icon="code_blocks"
          title="代码块"
        />
        <ToolbarButton
          onClick={() => editor.chain().focus().toggleBlockquote().run()}
          isActive={editor.isActive('blockquote')}
          icon="format_quote"
          title="引用"
        />
        <ToolbarButton
          onClick={() => editor.chain().focus().setHorizontalRule().insertContent('<p></p>').run()}
          icon="horizontal_rule"
          title="分隔线"
        />
      </div>

      {/* 表格 */}
      <div className="flex items-center gap-1 pr-2 border-r border-gray-200 dark:border-gray-700 relative">
        <ToolbarButton
          onClick={() => setShowTableSelector(!showTableSelector)}
          icon="table_chart"
          title="插入表格"
          isActive={showTableSelector}
        />
        {showTableSelector && (
          <TableSelector editor={editor} onClose={() => setShowTableSelector(false)} />
        )}
        {editor.isActive('table') && (
          <>
            <ToolbarButton
              onClick={() => editor.chain().focus().addColumnBefore().run()}
              icon="arrow_back"
              title="在左侧插入列"
              disabled={!editor.can().addColumnBefore()}
            />
            <ToolbarButton
              onClick={() => editor.chain().focus().addColumnAfter().run()}
              icon="arrow_forward"
              title="在右侧插入列"
              disabled={!editor.can().addColumnAfter()}
            />
            <ToolbarButton
              onClick={() => editor.chain().focus().deleteColumn().run()}
              icon="view_column"
              title="删除当前列"
              disabled={!editor.can().deleteColumn()}
            />
            <ToolbarButton
              onClick={() => editor.chain().focus().addRowBefore().run()}
              icon="arrow_upward"
              title="在上方插入行"
              disabled={!editor.can().addRowBefore()}
            />
            <ToolbarButton
              onClick={() => editor.chain().focus().addRowAfter().run()}
              icon="arrow_downward"
              title="在下方插入行"
              disabled={!editor.can().addRowAfter()}
            />
            <ToolbarButton
              onClick={() => editor.chain().focus().deleteRow().run()}
              icon="table_rows"
              title="删除当前行"
              disabled={!editor.can().deleteRow()}
            />
            <ToolbarButton
              onClick={() => editor.chain().focus().deleteTable().run()}
              icon="delete_forever"
              title="删除表格"
              disabled={!editor.can().deleteTable()}
            />
            <div className="flex items-center gap-1 pl-2 border-l border-gray-200 dark:border-gray-700">
              <ColorButton color="#ffffff" title="白色背景" />
              <ColorButton color="#f3f4f6" title="灰色背景" />
              <ColorButton color="#fef3c7" title="黄色背景" />
              <ColorButton color="#dbeafe" title="蓝色背景" />
              <ColorButton color="#dcfce7" title="绿色背景" />
              <ColorButton color="#fce7f3" title="粉色背景" />
            </div>
          </>
        )}
      </div>

      {/* 上传附件 */}
      <div className="flex items-center gap-1 pr-2 border-r border-gray-200 dark:border-gray-700">
        <UploadButton editor={editor} onUploadFile={onUploadFile} />
      </div>

      {/* 撤销/重做 */}
      <div className="flex items-center gap-1 pr-2 border-r border-gray-200 dark:border-gray-700">
        <ToolbarButton
          onClick={() => editor.chain().focus().undo().run()}
          disabled={!editor.can().undo()}
          icon="undo"
          title="撤销 (Ctrl+Z)"
        />
        <ToolbarButton
          onClick={() => editor.chain().focus().redo().run()}
          disabled={!editor.can().redo()}
          icon="redo"
          title="重做 (Ctrl+Shift+Z)"
        />
      </div>

      {/* 视图控制 */}
      <div className="flex items-center gap-1">
        {onTogglePreview && (
          <ToolbarButton
            onClick={onTogglePreview}
            isActive={showPreview}
            icon={showPreview ? "visibility" : "visibility_off"}
            title={showPreview ? "隐藏预览" : "显示预览"}
          />
        )}
        {onToggleFullScreen && (
          <ToolbarButton
            onClick={onToggleFullScreen}
            isActive={isEditorFullScreen}
            icon={isEditorFullScreen ? "fullscreen_exit" : "fullscreen"}
            title={isEditorFullScreen ? "退出全屏" : "全屏模式"}
          />
        )}
      </div>
    </div>
  )
}

export default EditorToolbar
