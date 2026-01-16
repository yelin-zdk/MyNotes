import React, { ReactNode } from 'react';

interface MasonryLayoutProps {
  children: ReactNode;
  columns?: number;
  gap?: string;
  className?: string;
}

/**
 * Masonry Layout Component using CSS columns
 * Creates a Pinterest-style waterfall layout for cards
 */
const MasonryLayout: React.FC<MasonryLayoutProps> = ({
  children,
  columns = 2,
  gap = '2.5rem',
  className = ''
}) => {
  return (
    <div
      className={`masonry-layout ${className}`}
      style={{
        columnCount: columns,
        columnGap: gap,
      }}
    >
      {React.Children.map(children, (child) => (
        <div
          className="masonry-item"
          style={{
            breakInside: 'avoid',
            marginBottom: gap,
            display: 'inline-block',
            width: '100%',
          }}
        >
          {child}
        </div>
      ))}
    </div>
  );
};

export default MasonryLayout;
