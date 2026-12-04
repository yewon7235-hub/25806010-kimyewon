import React, { useState } from 'react';
import { Medicine, TabType } from '../types';
import { medsApi } from '../api/client';

interface Props {
  meds: Medicine[];
  initialQuery: string;
  onSelectTab: (tab: TabType) => void;
  onDoseMed: (id: string) => void;
  onSaveMed?: (med: Omit<Medicine, 'id'>) => void;
}

export const SearchTab: React.FC<Props> = ({ meds, initialQuery, onSelectTab, onDoseMed, onSaveMed }) => {
  const [query, setQuery] = useState(initialQuery);
  const [mode, setMode] = useState<'local' | 'public'>('local');
  const [publicResults, setPublicResults] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const filtered = meds.filter(
    (m) =>
      !query.trim() ||
      m.name.toLowerCase().includes(query.toLowerCase()) ||
      m.category.toLowerCase().includes(query.toLowerCase())
  );

  const handlePublicSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    setLoading(true);
    setErrorMsg('');
    try {
      const res = await medsApi.publicSearch(query.trim());
      setPublicResults(res.items || []);
    } catch (err: any) {
      setErrorMsg(err?.message || '식약처 의약품 검색에 실패했습니다.');
    } finally {
      setLoading(false);
    }
  };

  const handleQuickAddFromPublic = (item: any) => {
    if (!onSaveMed) return;
    onSaveMed({
      name: item.itemName || '등록 의약품',
      brandName: item.entpName || undefined,
      category: (item.efcyQesitm || '일반의약품').slice(0, 40),
      qty: 10,
      unit: '정',
      expDate: new Date(Date.now() + 365 * 86400000).toISOString().substring(0, 10),
      form: 'tablet',
      usage: (item.useMethodQesitm || '용법 확인').slice(0, 120),
      storage: (item.depositMethodQesitm || '실온 보관').slice(0, 120),
      warning: item.atpnQesitm ? item.atpnQesitm.slice(0, 200) : undefined,
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <button onClick={() => onSelectTab('home')} className="w-8 h-8 rounded-full bg-white border border-slate-200 flex items-center justify-center">
          <i className="fa-solid fa-arrow-left text-xs" />
        </button>
        <h2 className="font-bold text-base">의약품 검색 · 식약처 정보 등록</h2>
      </div>

      <div className="grid grid-cols-2 gap-1 bg-slate-200/70 p-1 rounded-2xl">
        <button onClick={() => setMode('local')} className={`py-2 rounded-xl text-xs font-bold ${mode === 'local' ? 'bg-white shadow-sm' : 'text-slate-500'}`}>내 약상자 검색</button>
        <button onClick={() => setMode('public')} className={`py-2 rounded-xl text-xs font-bold ${mode === 'public' ? 'bg-white shadow-sm' : 'text-slate-500'}`}>식약처 e약은요</button>
      </div>

      <form onSubmit={handlePublicSearch} className="flex gap-2">
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={mode === 'local' ? '증상이나 보관약 검색' : '식약처 등록 약품명 검색 (예: 타이레놀)'}
          className="flex-1 px-4 py-2.5 bg-white border border-slate-200 rounded-2xl text-sm"
        />
        {mode === 'public' && (
          <button type="submit" disabled={loading} className="px-4 py-2.5 bg-emerald-500 text-white rounded-2xl text-xs font-bold">
            {loading ? '검색중' : '조회'}
          </button>
        )}
      </form>

      {mode === 'local' ? (
        <div className="space-y-2.5">
          {filtered.map((m) => (
            <div key={m.id} className="bg-white rounded-2xl p-4 border border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="font-bold text-sm">{m.name}</h3>
                <p className="text-xs text-slate-500">{m.category} · {m.usage}</p>
              </div>
              <button onClick={() => onDoseMed(m.id)} className="px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-700 text-xs font-bold">
                1회 복용 ({m.qty}{m.unit})
              </button>
            </div>
          ))}
        </div>
      ) : (
        <div className="space-y-2.5">
          {errorMsg && <div className="p-3 rounded-xl bg-rose-50 text-rose-600 text-xs">{errorMsg}</div>}
          {publicResults.map((item, idx) => (
            <div key={item.itemSeq || idx} className="bg-white rounded-2xl p-4 border border-slate-100 space-y-2 text-xs">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="font-bold text-sm text-slate-900">{item.itemName}</div>
                  <div className="text-slate-400">{item.entpName}</div>
                </div>
                {onSaveMed && (
                  <button
                    onClick={() => handleQuickAddFromPublic(item)}
                    className="shrink-0 px-3 py-1.5 bg-emerald-500 text-white rounded-xl font-bold text-[11px]"
                  >
                    + 약상자에 등록
                  </button>
                )}
              </div>
              {item.efcyQesitm && <p className="text-slate-700"><strong>효능:</strong> {item.efcyQesitm}</p>}
              {item.useMethodQesitm && <p className="text-slate-700"><strong>사용법:</strong> {item.useMethodQesitm}</p>}
              {item.depositMethodQesitm && <p className="text-slate-600"><strong>보관법:</strong> {item.depositMethodQesitm}</p>}
              {item.atpnQesitm && <p className="text-rose-700"><strong>주의사항:</strong> {item.atpnQesitm}</p>}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
