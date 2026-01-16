import { Editor } from '@tiptap/react'

/**
 * 从编辑器内容中提取标题
 * 如果第一个节点是 H1，则返回其文本内容
 * 否则返回默认标题
 */
export const extractTitle = (editor: Editor | null): string => {
  if (!editor) return '未命名笔记'

  const firstNode = editor.state.doc.firstChild
  if (firstNode?.type.name === 'heading' && firstNode.attrs.level === 1) {
    return firstNode.textContent || '未命名笔记'
  }
  return '未命名笔记'
}

/**
 * 初始化编辑器内容
 * 将标题和内容合并为完整的 HTML
 */
export const initializeContent = (title: string, content: string): string => {
  // 如果内容为空，只返回标题
  if (!content || content.trim() === '') {
    return `<h1>${title || '未命名笔记'}</h1><p></p>`
  }

  // 如果内容已经包含 H1 标题，直接返回
  if (content.trim().startsWith('<h1>')) {
    return content
  }

  // 合并标题和内容
  return `<h1>${title || '未命名笔记'}</h1>${content}`
}

/**
 * 清理旧笔记内容以兼容新编辑器
 * 处理纯文本和旧格式的内容
 */
export const sanitizeOldContent = (content: string): string => {
  if (!content) return '<p></p>'

  // 如果内容是纯文本（不包含 HTML 标签），转换为段落
  if (!content.includes('<') && !content.includes('>')) {
    return content
      .split('\n\n')
      .filter(p => p.trim())
      .map(p => `<p>${p.trim()}</p>`)
      .join('')
  }

  return content
}

/**
 * 从 HTML 内容中移除标题
 * 用于分离标题和正文内容
 */
export const removeTitle = (html: string): string => {
  // 移除第一个 H1 标签及其内容
  return html.replace(/^<h1>.*?<\/h1>/, '').trim()
}

/**
 * 验证编辑器内容是否为空
 */
export const isEditorEmpty = (editor: Editor | null): boolean => {
  if (!editor) return true

  const text = editor.getText().trim()
  return text === '' || text === '未命名笔记'
}
