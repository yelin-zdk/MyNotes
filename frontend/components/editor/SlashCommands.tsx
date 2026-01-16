import { Extension } from '@tiptap/core'
import Suggestion, { SuggestionOptions } from '@tiptap/suggestion'
import { ReactRenderer } from '@tiptap/react'
import tippy, { Instance as TippyInstance } from 'tippy.js'
import CommandsList, { CommandItem, CommandsListRef } from './CommandsList'
import { Editor, Range } from '@tiptap/react'

// 定义所有支持的命令
export const getCommands = (
  onUploadFile?: (file: File) => Promise<{ fileUrl: string; fileName: string }>
): CommandItem[] => [
  {
    title: '标题 1',
    description: '大标题',
    icon: 'format_h1',
    command: ({ editor, range }) => {
      editor.chain().focus().deleteRange(range).setNode('heading', { level: 1 }).run()
    },
  },
  {
    title: '标题 2',
    description: '中标题',
    icon: 'format_h2',
    command: ({ editor, range }) => {
      editor.chain().focus().deleteRange(range).setNode('heading', { level: 2 }).run()
    },
  },
  {
    title: '标题 3',
    description: '小标题',
    icon: 'format_h3',
    command: ({ editor, range }) => {
      editor.chain().focus().deleteRange(range).setNode('heading', { level: 3 }).run()
    },
  },
  {
    title: '无序列表',
    description: '创建无序列表',
    icon: 'format_list_bulleted',
    command: ({ editor, range }) => {
      editor.chain().focus().deleteRange(range).toggleBulletList().run()
    },
  },
  {
    title: '有序列表',
    description: '创建有序列表',
    icon: 'format_list_numbered',
    command: ({ editor, range }) => {
      editor.chain().focus().deleteRange(range).toggleOrderedList().run()
    },
  },
  {
    title: '待办事项',
    description: '创建待办清单',
    icon: 'check_box',
    command: ({ editor, range }) => {
      editor.chain().focus().deleteRange(range).toggleTaskList().run()
    },
  },
  {
    title: '引用',
    description: '插入引用块',
    icon: 'format_quote',
    command: ({ editor, range }) => {
      editor.chain().focus().deleteRange(range).toggleBlockquote().run()
    },
  },
  {
    title: '代码块',
    description: '插入代码块',
    icon: 'code',
    command: ({ editor, range }) => {
      editor.chain().focus().deleteRange(range).toggleCodeBlock().run()
    },
  },
  {
    title: '表格',
    description: '插入表格',
    icon: 'table_chart',
    command: ({ editor, range }) => {
      editor
        .chain()
        .focus()
        .deleteRange(range)
        .insertTable({ rows: 3, cols: 3, withHeaderRow: true })
        .insertContent('<p></p>')
        .run()
    },
  },
  {
    title: '分隔线',
    description: '插入分隔线',
    icon: 'horizontal_rule',
    command: ({ editor, range }) => {
      editor.chain().focus().deleteRange(range).setHorizontalRule().insertContent('<p></p>').run()
    },
  },
  {
    title: '图片',
    description: '插入图片 URL',
    icon: 'image',
    command: ({ editor, range }) => {
      editor.chain().focus().deleteRange(range).run()
      const url = window.prompt('图片 URL:')
      if (url) {
        editor.chain().focus().setImage({ src: url }).insertContent('<p></p>').run()
      }
    },
  },
  {
    title: '附件',
    description: '上传附件',
    icon: 'attach_file',
    command: ({ editor, range }) => {
      editor.chain().focus().deleteRange(range).run()
      const input = document.createElement('input')
      input.type = 'file'
      input.multiple = true
      input.onchange = async (e) => {
        const files = (e.target as HTMLInputElement).files
        if (files && onUploadFile) {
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
      }
      input.click()
    },
  },
]

export interface SlashCommandsOptions {
  onUploadFile?: (file: File) => Promise<{ fileUrl: string; fileName: string }>
}

export const SlashCommands = Extension.create<SlashCommandsOptions>({
  name: 'slashCommands',

  addOptions() {
    return {
      onUploadFile: undefined,
    }
  },

  addProseMirrorPlugins() {
    return [
      Suggestion({
        editor: this.editor,
        char: '/',
        command: ({ editor, range, props }) => {
          props.command({ editor, range })
        },
        items: ({ query }) => {
          const commands = getCommands(this.options.onUploadFile)
          return commands.filter((item) =>
            item.title.toLowerCase().includes(query.toLowerCase())
          )
        },
        render: () => {
          let component: ReactRenderer<CommandsListRef> | undefined
          let popup: TippyInstance[] | undefined

          return {
            onStart: (props) => {
              component = new ReactRenderer(CommandsList, {
                props: {
                  ...props,
                  command: (item: CommandItem) => {
                    props.command(item)
                  },
                },
                editor: props.editor,
              })

              if (!props.clientRect) {
                return
              }

              popup = tippy('body', {
                getReferenceClientRect: props.clientRect as () => DOMRect,
                appendTo: () => document.body,
                content: component.element,
                showOnCreate: true,
                interactive: true,
                trigger: 'manual',
                placement: 'bottom-start',
              })
            },

            onUpdate(props) {
              component?.updateProps({
                ...props,
                command: (item: CommandItem) => {
                  props.command(item)
                },
              })

              if (!props.clientRect) {
                return
              }

              popup?.[0]?.setProps({
                getReferenceClientRect: props.clientRect as () => DOMRect,
              })
            },

            onKeyDown(props) {
              if (props.event.key === 'Escape') {
                popup?.[0]?.hide()
                return true
              }

              return component?.ref?.onKeyDown(props.event) ?? false
            },

            onExit() {
              popup?.[0]?.destroy()
              component?.destroy()
            },
          }
        },
      }),
    ]
  },
})
