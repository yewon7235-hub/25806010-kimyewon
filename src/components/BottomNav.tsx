import React from 'react';
import { TabType } from '../types';

interface Props {
  currentTab: TabType;
  onSelectTab: (tab: TabType) => void;
  expiredCount: number;
  isPremium: boolean;
}

export const BottomNav: React.FC<Props> = ({ currentTab, onSelectTab, expiredCount }) => {
  const activeId = ['my', 'premium', 'shop', 'delivery'].includes(currentTab) ? 'my' : currentTab;
  const tabs: { id: TabType; label: string; icon: string; badge?: number }[] = [
    { id: 'home', label: '홈', icon: 'fa-house' },
    { id: 'curation', label: '맞춤 추천', icon: 'fa-wand-magic-sparkles' },
    { id: 'recycle', label: '수거함 지도', icon: 'fa-map-location-dot', badge: expiredCount },
    { id: 'my', label: '마이', icon: 'fa-user' },
  ];

  return (
    <nav className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-md bg-white/95 backdrop-blur-md border-t border-slate-100 z-30 px-2 py-1.5">
      <div className="grid grid-cols-4 gap-1">
        {tabs.map((t) => {
          const isActive = activeId === t.id;
          return (
            <button
              key={t.id}
              onClick={() => onSelectTab(t.id)}
              className={`relative flex flex-col items-center justify-center py-1.5 rounded-xl transition ${
                isActive ? 'text-emerald-600 font-bold' : 'text-slate-400'
              }`}
            >
              <i className={`fa-solid ${t.icon} text-lg mb-0.5`} />
              <span className="text-[11px]">{t.label}</span>
              {t.badge && t.badge > 0 ? (
                <span className="absolute top-1 right-4 min-w-[16px] h-4 px-1 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center">
                  {t.badge}
                </span>
              ) : null}
            </button>
          );
        })}
      </div>
    </nav>
  );
};
