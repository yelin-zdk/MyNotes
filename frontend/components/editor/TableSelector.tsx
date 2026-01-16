import React, { useState } from 'react'
import { Editor } from '@tiptap/react'

interface TableSelectorProps {
  editor: Editor
  onClose: () => void
}

const TableSelector: React.FC<TableSelectorProps> = ({ editor, onClose }) => {
  const [hoveredCell, setHoveredCell] = useState({ row: 0, col: 0 })
  const maxRows = 10
  const maxCols = 10

  const handleCellHover = (row: number, col: number) => {
    setHoveredCell({ row, col })
  }

  const handleCellClick = (row: number, col: number) => {
    editor.chain().focus().insertTable({ rows: row + 1, cols: col + 1, withHeaderRow: true }).insertContent('<p></p>').run()
    onClose()
  }

  return (
    <div className="absolute top-full left-0 mt-1 bg-white dark:bg-surface-dark border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg p-3 z-[100]">
      <div className="mb-2 text-xs text-text-muted text-center">
        {hoveredCell.row + 1} × {hoveredCell.col + 1} 表格
      </div>
      <div className="grid gap-0.5" style={{ gridTemplateColumns: `repeat(${maxCols}, 1fr)` }}>
        {Array.from({ length: maxRows }).map((_, rowIndex) =>
          Array.from({ length: maxCols }).map((_, colIndex) => (
            <div
              key={`${rowIndex}-${colIndex}`}
              className={`w-5 h-5 border border-gray-300 dark:border-gray-600 cursor-pointer transition-colors ${
                rowIndex <= hoveredCell.row && colIndex <= hoveredCell.col
                  ? 'bg-primary/30 border-primary'
                  : 'bg-white dark:bg-gray-800 hover:bg-gray-100 dark:hover:bg-gray-700'
              }`}
              onMouseEnter={() => handleCellHover(rowIndex, colIndex)}
              onClick={() => handleCellClick(rowIndex, colIndex)}
            />
          ))
        )}
      </div>
    </div>
  )
}

export default TableSelector
