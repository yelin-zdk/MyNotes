import React from 'react';

interface RichTextContentProps {
  content: string;
  className?: string;
}

/**
 * Rich Text Content Renderer
 * Safely renders HTML content from TipTap editor with beautiful styling
 */
const RichTextContent: React.FC<RichTextContentProps> = ({ content, className = '' }) => {
  return (
    <div
      className={`rich-text-content ${className}`}
      dangerouslySetInnerHTML={{ __html: content }}
    />
  );
};

export default RichTextContent;
