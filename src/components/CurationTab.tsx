import React, { useState } from 'react';
import { Medicine, TabType } from '../types';
import { getExpirationStatus } from '../utils/medUtils';

interface Props {
  meds: Medicine[];
  points: number;
  onEarnPoints: (amount: number) => void;
  onSelectTab: (tab: TabType) => void;
}

export const CurationTab: React.FC<Props> = ({ meds, onSelectTab }) => {
  const [answered, setAnswered] = useState(false);
  const expired = meds.filter((m) => getExpirationStatus(m.expDate).status === 'red');

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-3xl p-4 border border-slate-100 shadow-sm space-y-2.5">
        <span className="px-2.5 py-1 bg-emerald-50 text-emerald-700 rounded-full text-[11px] font-bold">맞춤 복약 케어</span>
        <h2 className="text-base font-bold text-slate-900">약상자 건강 리포트</h2>
        {expired.length > 0 ? (
          <div className="p-3 rounded-2xl bg-rose-50 border border-rose-100 flex items-center justify-between gap-2 text-xs">
            <span className="text-rose-800"><strong>{expired[0].name}</strong> 외 {expired.length}건 폐기 필요</span>
            <button onClick={() => onSelectTab('recycle')} className="px-2.5 py-1.5 bg-rose-600 text-white rounded-xl font-bold shrink-0">수거함 찾기</button>
          </div>
        ) : (
          <div className="p-3 rounded-2xl bg-emerald-50 text-emerald-800 text-xs">유효기간이 지난 약이 없습니다.</div>
        )}
      </div>

      <div className="bg-gradient-to-br from-indigo-500 to-blue-600 rounded-3xl p-4 text-white shadow-md">
        <span className="px-2.5 py-0.5 bg-white/20 rounded-full text-[10px] font-bold">오늘의 복약 안전 퀴즈</span>
        <p className="text-sm font-bold mt-2">Q. 유효기간이 지난 물약은 싱크대에 버려도 된다?</p>
        {answered ? (
          <div className="mt-3 p-3 bg-white/15 rounded-2xl text-xs">정답: X — 환경 오염을 막기 위해 반드시 폐의약품 수거함에 배출해야 합니다.</div>
        ) : (
          <div className="mt-3 grid grid-cols-2 gap-2">
            <button onClick={() => setAnswered(true)} className="py-2 bg-white/20 rounded-xl font-bold text-sm">O</button>
            <button onClick={() => setAnswered(true)} className="py-2 bg-white text-indigo-700 rounded-xl font-bold text-sm">X</button>
          </div>
        )}
      </div>
    </div>
  );
};
