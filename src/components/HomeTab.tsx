import React from 'react';
import { Medicine, TabType } from '../types';
import { getExpirationStatus } from '../utils/medUtils';

interface Props {
  meds: Medicine[];
  points: number;
  isPremium: boolean;
  activeProfile: 'me' | 'parent';
  onSelectTab: (tab: TabType) => void;
  onOpenAddModal: (mode?: 'scan' | 'manual') => void;
  onDoseMed: (id: string) => void;
  onSwitchProfile: (profile: 'me' | 'parent') => void;
  onQuickSampleScan: (sampleKey: 'cold' | 'tylenol' | 'digest') => void;
}

export const HomeTab: React.FC<Props> = ({
  meds,
  isPremium,
  activeProfile,
  onSelectTab,
  onOpenAddModal,
  onDoseMed,
  onSwitchProfile,
  onQuickSampleScan,
}) => {
  const counts = { red: 0, amber: 0, green: 0 };
  meds.forEach((m) => {
    counts[getExpirationStatus(m.expDate).status]++;
  });

  return (
    <div className="space-y-4">
      <div className="bg-slate-200/70 p-1 rounded-2xl grid grid-cols-2 gap-1">
        <button
          onClick={() => onSwitchProfile('me')}
          className={`py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 ${
            activeProfile === 'me' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500'
          }`}
        >
          <i className="fa-solid fa-user" /> 내 약상자
        </button>
        <button
          onClick={() => onSwitchProfile('parent')}
          className={`py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 ${
            activeProfile === 'parent' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500'
          }`}
        >
          <i className="fa-solid fa-heart-pulse text-rose-500" /> 부모님 약상자
          {!isPremium && <i className="fa-solid fa-lock text-[10px] text-slate-400" />}
        </button>
      </div>

      <button
        onClick={() => onSelectTab('search')}
        className="w-full px-4 py-3 bg-white border border-slate-200 rounded-2xl text-left text-sm text-slate-400 flex items-center gap-2.5"
      >
        <i className="fa-solid fa-magnifying-glass text-slate-400" />
        <span>내 약상자 · 식약처 e약은요 검색하기</span>
      </button>

      <div className="grid grid-cols-3 gap-2.5">
        <button onClick={() => onSelectTab('cabinet')} className="bg-white border border-rose-100 rounded-2xl p-3 text-left shadow-sm">
          <span className="text-[11px] font-semibold text-rose-600">폐기 필요</span>
          <div className="text-xl font-extrabold text-slate-900 mt-1">{counts.red}개</div>
        </button>
        <button onClick={() => onSelectTab('cabinet')} className="bg-white border border-amber-100 rounded-2xl p-3 text-left shadow-sm">
          <span className="text-[11px] font-semibold text-amber-600">만료 임박</span>
          <div className="text-xl font-extrabold text-slate-900 mt-1">{counts.amber}개</div>
        </button>
        <button onClick={() => onSelectTab('cabinet')} className="bg-white border border-emerald-100 rounded-2xl p-3 text-left shadow-sm">
          <span className="text-[11px] font-semibold text-emerald-600">안전 보관</span>
          <div className="text-xl font-extrabold text-slate-900 mt-1">{counts.green}개</div>
        </button>
      </div>

      <div className="bg-gradient-to-br from-emerald-500 to-teal-600 rounded-3xl p-4 text-white shadow-md">
        <div className="flex items-start justify-between gap-3">
          <div>
            <span className="inline-block px-2 py-0.5 bg-white/20 rounded-full text-[10px] font-bold mb-1.5">AI 비전 약 스캔</span>
            <h2 className="text-base font-bold leading-snug">약 봉투·상자 사진 찍어<br />1초 만에 자동 등록!</h2>
          </div>
          <button
            onClick={() => onOpenAddModal('scan')}
            className="shrink-0 px-3.5 py-2.5 bg-white text-emerald-700 rounded-2xl text-xs font-bold shadow-sm flex items-center gap-1.5"
          >
            <i className="fa-solid fa-camera" /> 스캔하기
          </button>
        </div>
        <div className="mt-3 pt-3 border-t border-white/20 flex items-center gap-1.5 overflow-x-auto">
          <span className="text-[11px] text-emerald-100 shrink-0 mr-1">샘플:</span>
          <button onClick={() => onQuickSampleScan('cold')} className="px-2.5 py-1 bg-white/15 rounded-full text-[11px] font-semibold shrink-0">감기약</button>
          <button onClick={() => onQuickSampleScan('tylenol')} className="px-2.5 py-1 bg-white/15 rounded-full text-[11px] font-semibold shrink-0">타이레놀</button>
          <button onClick={() => onQuickSampleScan('digest')} className="px-2.5 py-1 bg-white/15 rounded-full text-[11px] font-semibold shrink-0">소화제</button>
        </div>
      </div>

      <div>
        <div className="flex items-center justify-between mb-2.5">
          <h3 className="font-bold text-slate-900 text-sm">보관 중인 약 ({meds.length})</h3>
          <button onClick={() => onSelectTab('cabinet')} className="text-xs font-semibold text-emerald-600">전체 관리 &gt;</button>
        </div>
        <div className="space-y-2.5">
          {meds.map((m) => {
            const st = getExpirationStatus(m.expDate);
            const badgeCls =
              st.status === 'red'
                ? 'bg-rose-50 text-rose-600 border-rose-200'
                : st.status === 'amber'
                ? 'bg-amber-50 text-amber-700 border-amber-200'
                : 'bg-emerald-50 text-emerald-700 border-emerald-200';
            return (
              <div key={m.id} className="bg-white rounded-2xl p-3.5 border border-slate-100 shadow-sm flex items-center justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span className={`px-2 py-0.5 text-[10px] font-bold rounded-full border ${badgeCls}`}>{st.label} · {st.dday}</span>
                    <span className="text-[11px] text-slate-400 truncate">{m.category}</span>
                  </div>
                  <h4 className="font-bold text-slate-900 text-sm mt-1 truncate">{m.name}</h4>
                  <p className="text-[11px] text-slate-500 mt-0.5 truncate">{m.usage} · 남은 수량 {m.qty}{m.unit}</p>
                </div>
                {st.status === 'red' ? (
                  <button onClick={() => onSelectTab('recycle')} className="shrink-0 px-3 py-2 rounded-xl bg-rose-50 text-rose-600 text-xs font-bold">수거함</button>
                ) : (
                  <button
                    onClick={() => onDoseMed(m.id)}
                    disabled={m.qty <= 0}
                    className="shrink-0 px-3 py-2 rounded-xl bg-emerald-50 text-emerald-700 text-xs font-bold disabled:bg-slate-100 disabled:text-slate-400"
                  >
                    1회 복용
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
