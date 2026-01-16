import React, { useState, useEffect, forwardRef, useImperativeHandle } from 'react'
import { Editor, Range } from '@tiptap/react'

export interface CommandItem {
  title: string
  description: string
  icon: string
  command: ({ editor, range }: { editor: Editor; range: Range }) => void
}

interface CommandsListProps {
  items: CommandItem[]
  command: (item: CommandItem) => void
  editor: Editor
  range: Range
}

export interface CommandsListRef {
  onKeyDown: (event: KeyboardEvent) => boolean
}

const CommandsList = forwardRef<CommandsListRef, CommandsListProps>(
  ({ items, command, editor, range }, ref) => {
    const [selectedIndex, setSelectedIndex] = useState(0)

    useEffect(() => {
      setSelectedIndex(0)
    }, [items])

    const selectItem = (index: number) => {
      const item = items[index]
      if (item) {
        command(item)
      }
    }

    useImperativeHandle(ref, () => ({
      onKeyDown: (event: KeyboardEvent) => {
        if (event.key === 'ArrowUp') {
          event.preventDefault()
          setSelectedIndex((selectedIndex + items.length - 1) % items.length)
          return true
        }

        if (event.key === 'ArrowDown') {
          event.preventDefault()
          setSelectedIndex((selectedIndex + 1) % items.length)
          return true
        }

        if (event.key === 'Enter') {
          event.preventDefault()
          selectItem(selectedIndex)
          return true
        }

        return false
      },
    }))

    if (items.length === 0) {
      return (
        <div className="bg-white dark:bg-surface-dark rounded-2xl shadow-2xl border border-gray-100 dark:border-gray-800 p-4 min-w-[280px]">
          <div className="text-sm text-text-muted text-center">没有找到匹配的命令</div>
        </div>
      )
    }

    return (
      <div className="bg-white dark:bg-surface-dark rounded-2xl shadow-2xl border border-gray-100 dark:border-gray-800 p-2 min-w-[280px] max-h-[400px] overflow-y-auto custom-scrollbar">
        {items.map((item, index) => (
          <button
            key={index}
            onClick={() => selectItem(index)}
            className={`w-full flex items-center gap-3 p-3 rounded-xl transition-all ${
              index === selectedIndex
                ? 'bg-primary/10 text-primary'
                : 'text-text-main dark:text-white hover:bg-gray-50 dark:hover:bg-white/5'
            }`}
          >
            <span className="material-symbols-outlined text-[20px]">{item.icon}</span>
            <div className="flex-1 text-left">
              <div className="text-sm font-bold">{item.title}</div>
              <div className="text-xs text-text-muted">{item.description}</div>
            </div>
          </button>
        ))}
      </div>
    )
  }
)

CommandsList.displayName = 'CommandsList'

export default CommandsList
