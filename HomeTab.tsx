import React, { useState } from 'react';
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

function getCategoryMeta(cat: string) {
  if (cat.includes('감기') || cat.includes('콧물') || cat.includes('기침')) return { icon: 'fa-head-side-cough', label: '호흡기·감기' };
  if (cat.includes('소화') || cat.includes('위장')) return { icon: 'fa-pills', label: '소화기' };
  if (cat.includes('연고') || cat.includes('상처')) return { icon: 'fa-bandage', label: '외용제' };
  if (cat.includes('안구') || cat.includes('점안')) return { icon: 'fa-eye-dropper', label: '점안제' };
  if (cat.includes('혈압') || cat.includes('당뇨')) return { icon: 'fa-heart-pulse', label: '만성질환' };
  return { icon: 'fa-capsules', label: '상비약' };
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
  const [detailMed, setDetailMed] = useState<Medicine | null>(null);
  const counts = { red: 0, amber: 0, green: 0 };
  meds.forEach((m) => {
    counts[getExpirationStatus(m.expDate).status]++;
  });

  const total = meds.length || 1;
  const safetyScore = Math.round(((counts.green + counts.amber * 0.5) / total) * 100);
  const ringOffset = 125.6 - (125.6 * safetyScore) / 100;

  return (
    <div className="space-y-4 animate-slide-up">
      {/* Profile Switcher */}
      <div className="bg-slate-200/75 p-1 rounded-2xl grid grid-cols-2 gap-1">
        <button
          onClick={() => onSwitchProfile('me')}
          className={`py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition ${
            activeProfile === 'me' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500'
          }`}
        >
          <i className="fa-solid fa-user text-emerald-600" /> 내 약상자
        </button>
        <button
          onClick={() => onSwitchProfile('parent')}
          className={`py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition ${
            activeProfile === 'parent' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500'
          }`}
        >
          <i className="fa-solid fa-heart-pulse text-rose-500" /> 부모님 약상자
          {!isPremium && <i className="fa-solid fa-lock text-[10px] text-slate-400" />}
        </button>
      </div>

      {/* Unified Search Bar */}
      <button
        onClick={() => onSelectTab('search')}
        className="w-full px-4 py-3.5 bg-white border border-slate-200/80 rounded-2xl text-left text-sm text-slate-400 flex items-center justify-between card-pro"
      >
        <span className="flex items-center gap-2.5">
          <i className="fa-solid fa-magnifying-glass text-emerald-500" />
          <span>증상·보관약 또는 식약처 의약품 검색</span>
        </span>
        <span className="px-2 py-0.5 bg-slate-100 text-slate-500 rounded-md text-[10px] font-semibold">e약은요</span>
      </button>

      {/* Safety Score Dashboard Card */}
      <div className="bg-white rounded-[24px] p-4.5 p-4 border border-slate-100 card-pro space-y-3.5">
        <div className="flex items-center justify-between">
          <div>
            <span className="text-[11px] font-semibold text-slate-400">우리집 약상자 안전 지수</span>
            <div className="flex items-baseline gap-2 mt-0.5">
              <span className="text-2xl font-extrabold text-slate-900">{safetyScore}점</span>
              <span className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                safetyScore >= 75 ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'
              }`}>
                {safetyScore >= 75 ? '안전해요' : '정리 필요'}
              </span>
            </div>
          </div>
          <div className="relative w-12 h-12 flex items-center justify-center">
            <svg className="w-12 h-12 -rotate-90" viewBox="0 0 48 48">
              <circle cx="24" cy="24" r="20" fill="none" stroke="#f1f5f9" strokeWidth="5" />
              <circle
                cx="24"
                cy="24"
                r="20"
                fill="none"
                stroke={safetyScore >= 75 ? '#10b981' : '#f59e0b'}
                strokeWidth="5"
                strokeLinecap="round"
                strokeDasharray="125.6"
                strokeDashoffset={ringOffset}
              />
            </svg>
            <i className={`fa-solid fa-shield-heart text-xs absolute ${safetyScore >= 75 ? 'text-emerald-500' : 'text-amber-500'}`} />
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2">
          <button onClick={() => onSelectTab('cabinet')} className="bg-rose-50/75 hover:bg-rose-50 rounded-2xl p-2.5 text-left transition">
            <span className="text-[11px] font-semibold text-rose-600 flex items-center gap-1">
              <i className="fa-solid fa-triangle-exclamation text-[10px]" /> 폐기 필요
            </span>
            <div className="text-lg font-extrabold text-slate-900 mt-0.5">{counts.red}<span className="text-[11px] font-medium text-slate-400 ml-0.5">개</span></div>
          </button>
          <button onClick={() => onSelectTab('cabinet')} className="bg-amber-50/75 hover:bg-amber-50 rounded-2xl p-2.5 text-left transition">
            <span className="text-[11px] font-semibold text-amber-600 flex items-center gap-1">
              <i className="fa-regular fa-clock text-[10px]" /> 만료 임박
            </span>
            <div className="text-lg font-extrabold text-slate-900 mt-0.5">{counts.amber}<span className="text-[11px] font-medium text-slate-400 ml-0.5">개</span></div>
          </button>
          <button onClick={() => onSelectTab('cabinet')} className="bg-emerald-50/75 hover:bg-emerald-50 rounded-2xl p-2.5 text-left transition">
            <span className="text-[11px] font-semibold text-emerald-600 flex items-center gap-1">
              <i className="fa-solid fa-circle-check text-[10px]" /> 안전 보관
            </span>
            <div className="text-lg font-extrabold text-slate-900 mt-0.5">{counts.green}<span className="text-[11px] font-medium text-slate-400 ml-0.5">개</span></div>
          </button>
        </div>
      </div>

      {/* Hero AI Scan Banner */}
      <div className="bg-gradient-to-br from-emerald-500 via-emerald-600 to-teal-600 rounded-[24px] p-4.5 p-4 text-white shadow-md">
        <div className="flex items-start justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 bg-white/20 rounded-full text-[10px] font-bold mb-1.5">
              <i className="fa-solid fa-sparkles" /> Gemini AI 비전 스캔
            </span>
            <h2 className="text-[16px] font-bold leading-snug">처방전·약 봉투 한 장으로<br />여러 약도 1초 만에 일괄 등록!</h2>
          </div>
          <button
            onClick={() => onOpenAddModal('scan')}
            className="shrink-0 px-3.5 py-2.5 bg-white text-emerald-700 rounded-2xl text-xs font-bold shadow-sm hover:bg-emerald-50 transition flex items-center gap-1.5"
          >
            <i className="fa-solid fa-camera" /> 스캔하기
          </button>
        </div>
        <div className="mt-3 pt-3 border-t border-white/20 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          <span className="text-[11px] text-emerald-100 shrink-0 mr-1">빠른 체험:</span>
          <button onClick={() => onQuickSampleScan('cold')} className="px-2.5 py-1 bg-white/15 hover:bg-white/25 rounded-full text-[11px] font-semibold shrink-0 transition">감기약</button>
          <button onClick={() => onQuickSampleScan('tylenol')} className="px-2.5 py-1 bg-white/15 hover:bg-white/25 rounded-full text-[11px] font-semibold shrink-0 transition">타이레놀</button>
          <button onClick={() => onQuickSampleScan('digest')} className="px-2.5 py-1 bg-white/15 hover:bg-white/25 rounded-full text-[11px] font-semibold shrink-0 transition">소화제</button>
        </div>
      </div>

      {/* Medicine List */}
      <div>
        <div className="flex items-center justify-between mb-2.5 px-0.5">
          <h3 className="font-bold text-slate-900 text-sm">보관 중인 약 ({meds.length}) <span className="text-[11px] font-normal text-slate-400">· 터치하여 상세보기</span></h3>
          <button onClick={() => onSelectTab('cabinet')} className="text-xs font-semibold text-emerald-600">전체 관리 &gt;</button>
        </div>
        <div className="space-y-2.5">
          {meds.map((m) => {
            const st = getExpirationStatus(m.expDate);
            const meta = getCategoryMeta(m.category);
            const iconBg = st.status === 'red' ? 'bg-rose-50 text-rose-500' : st.status === 'amber' ? 'bg-amber-50 text-amber-500' : 'bg-emerald-50 text-emerald-600';
            const badgeCls =
              st.status === 'red'
                ? 'bg-rose-50 text-rose-600 border-rose-200'
                : st.status === 'amber'
                ? 'bg-amber-50 text-amber-700 border-amber-200'
                : 'bg-emerald-50 text-emerald-700 border-emerald-200';
            return (
              <div key={m.id} className="bg-white rounded-[20px] p-3.5 border border-slate-100 card-pro flex items-center justify-between gap-3">
                <div className={`w-10 h-10 rounded-2xl ${iconBg} flex items-center justify-center shrink-0`}>
                  <i className={`fa-solid ${meta.icon} text-sm`} />
                </div>
                <button onClick={() => setDetailMed(m)} className="min-w-0 flex-1 text-left">
                  <div className="flex items-center gap-1.5">
                    <span className={`px-2 py-0.5 text-[10px] font-bold rounded-full border ${badgeCls}`}>{st.label} · {st.dday}</span>
                    <span className="text-[11px] text-slate-400 truncate">{meta.label}</span>
                  </div>
                  <h4 className="font-bold text-slate-900 text-sm mt-1 truncate">{m.name}</h4>
                  <p className="text-[11px] text-slate-500 mt-0.5 truncate">{m.usage} · 남은 수량 <strong className="text-slate-700">{m.qty}{m.unit}</strong></p>
                </button>
                {st.status === 'red' ? (
                  <button onClick={() => onSelectTab('recycle')} className="shrink-0 px-3 py-2 rounded-xl bg-rose-50 text-rose-600 text-xs font-bold hover:bg-rose-100 transition">수거함</button>
                ) : (
                  <button
                    onClick={() => onDoseMed(m.id)}
                    disabled={m.qty <= 0}
                    className="shrink-0 px-3 py-2 rounded-xl bg-emerald-50 text-emerald-700 text-xs font-bold hover:bg-emerald-100 transition disabled:bg-slate-100 disabled:text-slate-400"
                  >
                    1회 복용
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Medicine Detail Modal */}
      {detailMed && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 w-full max-w-sm space-y-3.5 shadow-2xl animate-slide-up">
            <div className="flex justify-between items-start gap-2">
              <div>
                <span className="px-2 py-0.5 bg-emerald-50 text-emerald-700 rounded-md text-[11px] font-bold">{detailMed.category}</span>
                <h3 className="font-bold text-lg text-slate-900 mt-1">{detailMed.name}</h3>
              </div>
              <button onClick={() => setDetailMed(null)} className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-500">
                <i className="fa-solid fa-xmark" />
              </button>
            </div>
            <div className="space-y-2.5 text-xs bg-slate-50 p-4 rounded-2xl border border-slate-100">
              <div className="flex justify-between"><span className="text-slate-400">유효기간</span><strong className="text-slate-800">{detailMed.expDate}</strong></div>
              <div className="flex justify-between"><span className="text-slate-400">남은 수량</span><strong className="text-slate-800">{detailMed.qty}{detailMed.unit}</strong></div>
              <div className="pt-2 border-t border-slate-200/70"><span className="text-slate-400 block mb-0.5">복용법</span><span className="text-slate-800 font-medium">{detailMed.usage}</span></div>
              <div><span className="text-slate-400 block mb-0.5">보관법</span><span className="text-slate-800 font-medium">{detailMed.storage}</span></div>
              {detailMed.warning && <div className="p-2.5 bg-rose-50 text-rose-700 rounded-xl"><strong>주의사항:</strong> {detailMed.warning}</div>}
            </div>
            <button onClick={() => setDetailMed(null)} className="w-full py-3 bg-slate-900 text-white rounded-2xl text-xs font-bold">확인</button>
          </div>
        </div>
      )}
    </div>
  );
};
