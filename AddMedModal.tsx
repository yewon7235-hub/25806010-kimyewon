import React, { useEffect, useState } from 'react';
import { Medicine } from '../types';
import { scanApi } from '../api/client';

interface Props {
  isOpen: boolean;
  initialMode: 'scan' | 'manual';
  initialSampleKey: 'cold' | 'tylenol' | 'digest' | null;
  onClose: () => void;
  onSave: (med: Omit<Medicine, 'id'>) => void;
  onSaveMany?: (meds: Omit<Medicine, 'id'>[]) => void;
}

interface ScannedDraft {
  checked: boolean;
  name: string;
  category: string;
  qty: number;
  unit: string;
  expDate: string;
  usage: string;
}

const SAMPLES: Record<'cold' | 'tylenol' | 'digest', Partial<Medicine>> = {
  cold: { name: '콜대원콜드큐 시럽', category: '종합감기약', qty: 5, unit: '포', usage: '1회 1포, 1일 3회', expDate: '2027-10-30' },
  tylenol: { name: '타이레놀정 500mg', category: '해열·진통제', qty: 10, unit: '정', usage: '1회 1~2정', expDate: '2027-09-15' },
  digest: { name: '훼스탈 플러스정', category: '소화제', qty: 10, unit: '정', usage: '1회 1~2정 식후', expDate: '2027-12-20' },
};

export const AddMedModal: React.FC<Props> = ({ isOpen, initialSampleKey, onClose, onSave, onSaveMany }) => {
  const [name, setName] = useState('');
  const [category, setCategory] = useState('상비약');
  const [qty, setQty] = useState(10);
  const [unit, setUnit] = useState('정');
  const [expDate, setExpDate] = useState('2027-12-31');
  const [usage, setUsage] = useState('1회 1정 식후 30분');
  const [scanning, setScanning] = useState(false);
  const [multiDrafts, setMultiDrafts] = useState<ScannedDraft[]>([]);
  const [verifiedOriginal, setVerifiedOriginal] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setMultiDrafts([]);
      setVerifiedOriginal(false);
      if (initialSampleKey && SAMPLES[initialSampleKey]) {
        const s = SAMPLES[initialSampleKey];
        setName(s.name || '');
        setCategory(s.category || '상비약');
        setQty(s.qty || 10);
        setUnit(s.unit || '정');
        setExpDate(s.expDate || '2027-12-31');
        setUsage(s.usage || '');
      }
    }
  }, [initialSampleKey, isOpen]);

  if (!isOpen) return null;

  const normalizeDate = (d: string | null) => {
    if (!d) return '2027-12-31';
    return d.length === 7 ? `${d}-01` : d;
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setScanning(true);
    try {
      const res = await scanApi.analyze(file);
      const items = res.items || [];
      if (items.length > 1) {
        setMultiDrafts(
          items.map((item) => ({
            checked: true,
            name: item.name,
            category: item.category || '처방약',
            qty: item.qty || 1,
            unit: item.unit || '정',
            expDate: normalizeDate(item.expDate),
            usage: item.dosage || '처방 용법 확인',
          }))
        );
      } else if (items.length === 1) {
        const one = items[0];
        setMultiDrafts([]);
      setVerifiedOriginal(false);
        setName(one.name);
        setCategory(one.category || '상비약');
        setExpDate(normalizeDate(one.expDate));
        setUsage(one.dosage || '1회 1정');
        setQty(one.qty || 1);
        setUnit(one.unit || '정');
      }
    } catch (err: any) {
      alert(err?.message || 'AI 스캔에 실패했습니다. 직접 입력해 주세요.');
    } finally {
      setScanning(false);
    }
  };

  const handleSubmitSingle = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({ name, category, qty, unit, expDate, form: 'tablet', usage, storage: '실온 보관' });
  };

  const handleSaveSelected = () => {
    const selected = multiDrafts
      .filter((d) => d.checked && d.name.trim())
      .map((d) => ({
        name: d.name.trim(),
        category: d.category,
        qty: d.qty,
        unit: d.unit,
        expDate: d.expDate,
        form: 'tablet' as const,
        usage: d.usage,
        storage: '처방/스캔 등록',
      }));
    if (!verifiedOriginal) {
      alert('안전한 복약을 위해 원본 약 봉투·처방전과 일치함을 확인 체크해 주세요.');
      return;
    }
    if (selected.length === 0) {
      alert('저장할 약품을 1개 이상 선택해 주세요.');
      return;
    }
    if (onSaveMany) onSaveMany(selected);
    else selected.forEach((m) => onSave(m));
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl p-6 w-full max-w-sm space-y-3 max-h-[90vh] overflow-y-auto">
        <div className="flex justify-between items-center">
          <h3 className="font-bold text-base">AI 약 봉투·처방전 스캔</h3>
          <button onClick={onClose}><i className="fa-solid fa-xmark" /></button>
        </div>

        <label className="block w-full py-3 px-4 rounded-2xl bg-emerald-50 text-emerald-700 text-xs font-bold text-center cursor-pointer border border-emerald-200">
          <i className="fa-solid fa-camera mr-1.5" />
          {scanning ? 'Gemini AI가 모든 약품을 읽는 중...' : '약 봉투 / 처방전 사진 찍기'}
          <input type="file" accept="image/jpeg,image/png,image/webp" onChange={handleFileChange} className="hidden" />
        </label>

        {multiDrafts.length > 1 ? (
          <div className="space-y-2.5">
            <div className="text-xs font-bold text-emerald-700 bg-emerald-50 px-3 py-2 rounded-xl">
              총 {multiDrafts.length}개의 약품이 인식되었습니다!
            </div>
            <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
              {multiDrafts.map((d, idx) => (
                <div key={idx} className="p-3 rounded-2xl border border-slate-200 space-y-1.5 text-xs">
                  <label className="flex items-center gap-2 font-bold text-slate-900">
                    <input
                      type="checkbox"
                      checked={d.checked}
                      onChange={(e) =>
                        setMultiDrafts((prev) =>
                          prev.map((item, i) => (i === idx ? { ...item, checked: e.target.checked } : item))
                        )
                      }
                      className="accent-emerald-500 w-4 h-4"
                    />
                    <input
                      value={d.name}
                      onChange={(e) =>
                        setMultiDrafts((prev) =>
                          prev.map((item, i) => (i === idx ? { ...item, name: e.target.value } : item))
                        )
                      }
                      className="flex-1 font-bold border-b border-slate-200 focus:outline-none"
                    />
                  </label>
                  <div className="flex items-center gap-2 pl-6 text-slate-500">
                    <input
                      type="number"
                      min={1}
                      value={d.qty}
                      onChange={(e) =>
                        setMultiDrafts((prev) =>
                          prev.map((item, i) => (i === idx ? { ...item, qty: Number(e.target.value) } : item))
                        )
                      }
                      className="w-14 px-2 py-1 border rounded-lg text-slate-900"
                    />
                    <span>{d.unit}</span>
                    <span className="truncate">· {d.usage}</span>
                  </div>
                </div>
              ))}
            </div>
            <label className="flex items-start gap-2 p-2.5 bg-amber-50 border border-amber-200 rounded-xl text-[11px] text-amber-900 cursor-pointer">
              <input type="checkbox" checked={verifiedOriginal} onChange={(e) => setVerifiedOriginal(e.target.checked)} className="mt-0.5 accent-emerald-600" />
              <span>AI 인식 결과가 원본 약 봉투·처방전의 약품명 및 용법과 일치함을 직접 확인했습니다.</span>
            </label>
            <button
              onClick={handleSaveSelected}
              className="w-full py-3 bg-emerald-500 text-white rounded-2xl font-bold text-sm"
            >
              선택한 {multiDrafts.filter((d) => d.checked).length}개 한꺼번에 저장하기
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmitSingle} className="space-y-2.5 text-xs">
            <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="약품명" className="w-full px-3 py-2.5 rounded-xl border" />
            <div className="grid grid-cols-2 gap-2">
              <input value={category} onChange={(e) => setCategory(e.target.value)} placeholder="분류" className="px-3 py-2.5 rounded-xl border" />
              <input type="date" value={expDate} onChange={(e) => setExpDate(e.target.value)} className="px-3 py-2.5 rounded-xl border" />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input type="number" min={1} value={qty} onChange={(e) => setQty(Number(e.target.value))} className="px-3 py-2.5 rounded-xl border" />
              <input value={unit} onChange={(e) => setUnit(e.target.value)} placeholder="단위" className="px-3 py-2.5 rounded-xl border" />
            </div>
            <input value={usage} onChange={(e) => setUsage(e.target.value)} placeholder="복용법" className="w-full px-3 py-2.5 rounded-xl border" />
            <button type="submit" className="w-full py-3 bg-emerald-500 text-white rounded-2xl font-bold text-sm">저장하기</button>
          </form>
        )}
      </div>
    </div>
  );
};
