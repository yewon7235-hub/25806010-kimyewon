import React, { useState } from 'react';
import { Medicine, TabType } from '../types';
import { getExpirationStatus } from '../utils/medUtils';

interface Props {
  meds: Medicine[];
  points: number;
  onEarnPoints: (amount: number) => void;
  onSelectTab: (tab: TabType) => void;
}

export const CurationTab: React.FC<Props> = ({ meds, onEarnPoints, onSelectTab }) => {
  const [answered, setAnswered] = useState(false);
  const expired = meds.filter((m) => getExpirationStatus(m.expDate).status === 'red');

  const hasAcetaminophenDup =
    meds.some((m) => m.name.includes('타이레놀')) &&
    meds.some((m) => m.name.includes('판피린') || m.name.includes('콜대원'));

  const handleQuiz = (choice: 'O' | 'X') => {
    setAnswered(true);
    if (choice === 'X') {
      onEarnPoints(50);
    } else {
      alert('아쉽지만 오답입니다! 폐의약품은 반드시 전용 수거함에 버려야 해요.');
    }
  };

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-3xl p-4 border border-slate-100 shadow-sm space-y-2.5">
        <span className="px-2.5 py-1 bg-emerald-50 text-emerald-700 rounded-full text-[11px] font-bold">AI 복약 안전 케어</span>
        <h2 className="text-base font-bold text-slate-900">약상자 건강 리포트</h2>

        {hasAcetaminophenDup && (
          <div className="p-3 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-900 leading-relaxed">
            <strong><i className="fa-solid fa-triangle-exclamation text-amber-600 mr-1" />중복 성분 주의</strong><br />
            보관 중인 감기약과 타이레놀에 모두 <strong>아세트아미노펜</strong> 성분이 포함될 수 있어 중복 복용 우려가 있습니다. 본 안내는 참고용이며 복용 전 반드시 약사 또는 의사와 상의하세요.
          </div>
        )}

        {expired.length > 0 ? (
          <div className="p-3 rounded-2xl bg-rose-50 border border-rose-100 flex items-center justify-between gap-2 text-xs">
            <span className="text-rose-800"><strong>{expired[0].name}</strong> 외 {expired.length}건 폐기 필요</span>
            <button onClick={() => onSelectTab('recycle')} className="px-2.5 py-1.5 bg-rose-600 text-white rounded-xl font-bold shrink-0">수거함 찾기</button>
          </div>
        ) : (
          <div className="p-3 rounded-2xl bg-emerald-50 text-emerald-800 text-xs">유효기간이 지난 약이 없습니다. 안전하게 관리 중이에요!</div>
        )}
      </div>

      <div className="bg-gradient-to-br from-indigo-500 to-blue-600 rounded-3xl p-4 text-white shadow-md">
        <div className="flex items-center justify-between">
          <span className="px-2.5 py-0.5 bg-white/20 rounded-full text-[10px] font-bold">오늘의 복약 안전 퀴즈</span>
          <span className="text-xs font-bold text-amber-300">+50P</span>
        </div>
        <p className="text-sm font-bold mt-2">Q. 유효기간이 지난 물약은 싱크대에 버려도 된다?</p>
        {answered ? (
          <div className="mt-3 p-3 bg-white/15 rounded-2xl text-xs">정답: X — 환경 오염을 막기 위해 반드시 폐의약품 수거함에 배출해야 합니다.</div>
        ) : (
          <div className="mt-3 grid grid-cols-2 gap-2">
            <button onClick={() => handleQuiz('O')} className="py-2 bg-white/20 rounded-xl font-bold text-sm">O</button>
            <button onClick={() => handleQuiz('X')} className="py-2 bg-white text-indigo-700 rounded-xl font-bold text-sm">X</button>
          </div>
        )}
      </div>
    </div>
  );
};
