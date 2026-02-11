import React from 'react';

const Footer: React.FC = () => {
  return (
    <footer className="w-full bg-white dark:bg-surface-dark border-t border-gray-200 dark:border-gray-800 py-4">
      <div className="max-w-[1000px] mx-auto px-4 md:px-8 lg:px-12">
        <div className="flex flex-col md:flex-row items-center justify-center gap-2 text-xs text-gray-500 dark:text-gray-400">
          <a
            href="https://beian.miit.gov.cn/"
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-primary transition-colors duration-200"
          >
            粤ICP备2026009947号
          </a>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
