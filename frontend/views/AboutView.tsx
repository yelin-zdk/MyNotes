
import React from 'react';
import { SiteInfo, UserProfile } from '../types';

interface AboutViewProps {
  profile: UserProfile;
  siteInfo: SiteInfo['about'];
}

const AboutView: React.FC<AboutViewProps> = ({ profile, siteInfo }) => {
  // 添加空值检查,防止 profile 或 siteInfo 未定义时崩溃
  if (!profile || !siteInfo) {
    return (
      <div className="h-full overflow-y-auto bg-background-light dark:bg-background-dark font-display flex items-center justify-center">
        <div className="text-center">
          <p className="text-xl text-text-muted">加载中...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full overflow-y-auto bg-background-light dark:bg-background-dark font-display">
      <div className="max-w-[800px] mx-auto p-6 md:p-12 lg:p-20">
        <header className="flex flex-col md:flex-row items-center gap-10 mb-16 animate-fade-in">
          <div className="w-40 h-40 rounded-3xl overflow-hidden shadow-xl ring-4 ring-white dark:ring-white/10 shrink-0 bg-gray-200">
            <img src={siteInfo.avatar || profile.avatar} alt={profile.nickname} className="w-full h-full object-cover" />
          </div>
          <div className="text-center md:text-left">
            <h1 className="text-4xl font-black text-text-main dark:text-white mb-4 tracking-tight">
              {siteInfo.title}
            </h1>
            <p className="text-xl text-text-muted leading-relaxed max-w-lg">
              {siteInfo.subtitle}
            </p>
          </div>
        </header>

        <section className="space-y-12">
          <div className="prose prose-lg dark:prose-invert max-w-none">
            <h2 className="text-2xl font-bold text-text-main dark:text-white mb-6">关于我</h2>
            {siteInfo.content && siteInfo.content.split('\n\n').map((para, i) => (
              <p key={i}>{para}</p>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="p-6 bg-white dark:bg-surface-dark rounded-2xl shadow-soft border border-gray-100 dark:border-gray-800">
              <h3 className="text-lg font-bold text-primary dark:text-emerald-400 mb-4 flex items-center gap-2">
                <span className="material-symbols-outlined">code</span>
                技能
              </h3>
              <div className="flex flex-wrap gap-2">
                {siteInfo.skills && siteInfo.skills.map(skill => (
                  <span key={skill} className="px-3 py-1.5 bg-gray-50 dark:bg-white/5 rounded-lg text-sm font-medium text-text-muted border border-gray-100 dark:border-gray-800">
                    {skill}
                  </span>
                ))}
              </div>
            </div>

            <div className="p-6 bg-white dark:bg-surface-dark rounded-2xl shadow-soft border border-gray-100 dark:border-gray-800">
              <h3 className="text-lg font-bold text-secondary mb-4 flex items-center gap-2">
                <span className="material-symbols-outlined">favorite</span>
                兴趣爱好
              </h3>
              <ul className="space-y-3 text-sm text-text-muted">
                {siteInfo.hobbies && siteInfo.hobbies.map(hobby => (
                  <li key={hobby} className="flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-secondary"></span>
                    {hobby}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        <footer className="mt-20 pt-10 border-t border-gray-200 dark:border-gray-800 text-center">
          <p className="text-sm text-text-muted">
            Stay hungry, stay foolish.
          </p>
        </footer>
      </div>
    </div>
  );
};

export default AboutView;
