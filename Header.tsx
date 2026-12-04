import React from 'react';
import { TabType } from '../types';

interface Props {
  points: number;
  isPremium: boolean;
  isLoggedIn: boolean;
  activeProfile: 'me' | 'parent';
  onSelectTab: (tab: TabType) => void;
  onOpenAddModal: () => void;
  onOpenLoginModal: () => void;
  onSwitchProfile: (profile: 'me' | 'parent') => void;
  onOpenTutorial: () => void;
  onOpenFamilyModal: () => void;
}

export const Header: React.FC<Props> = ({
  points,
  isPremium,
  isLoggedIn,
  activeProfile,
  onSelectTab,
  onOpenAddModal,
  onOpenLoginModal,
  onOpenTutorial,
}) => {
  return (
    <header className="sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-slate-100 px-4 py-3">
      <div className="max-w-md mx-auto flex items-center justify-between gap-2">
        <button onClick={() => onSelectTab('home')} className="flex items-center gap-2 text-left">
          <div className="w-8 h-8 rounded-xl bg-emerald-500 text-white flex items-center justify-center shadow-sm">
            <i className="fa-solid fa-kit-medical text-sm" />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="font-bold text-slate-900 text-sm">우리집 약상자</span>
              {isPremium && <span className="px-1.5 py-0.5 text-[10px] font-bold bg-amber-100 text-amber-700 rounded-md">PRO</span>}
            </div>
            <p className="text-[11px] text-slate-500 leading-none mt-0.5">
              {activeProfile === 'me' ? '내 약상자' : '부모님 약상자'}
            </p>
          </div>
        </button>

        <div className="flex items-center gap-1.5">
          <button
            onClick={() => onSelectTab('shop')}
            className="px-2.5 py-1.5 rounded-full bg-emerald-50 text-emerald-700 text-xs font-bold flex items-center gap-1"
          >
            <i className="fa-solid fa-coins text-amber-500 text-[11px]" />
            <span>{points.toLocaleString()}P</span>
          </button>
          <button
            onClick={onOpenTutorial}
            className="w-8 h-8 rounded-full bg-slate-100 text-slate-600 flex items-center justify-center"
            title="가이드"
          >
            <i className="fa-regular fa-circle-question text-sm" />
          </button>
          {isLoggedIn ? (
            <button
              onClick={onOpenAddModal}
              className="w-8 h-8 rounded-full bg-emerald-500 text-white flex items-center justify-center shadow-sm"
              title="약 등록"
            >
              <i className="fa-solid fa-plus text-sm" />
            </button>
          ) : (
            <button
              onClick={onOpenLoginModal}
              className="px-2.5 py-1.5 rounded-full bg-slate-900 text-white text-xs font-semibold"
            >
              로그인
            </button>
          )}
        </div>
      </div>
    </header>
  );
};
