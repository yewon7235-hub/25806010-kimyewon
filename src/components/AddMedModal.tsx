import React, { useEffect, useState } from 'react';
import { Medicine } from '../types';
import { scanApi } from '../api/client';

interface Props {
  isOpen: boolean;
  initialMode: 'scan' | 'manual';
  initialSampleKey: 'cold' | 'tylenol' | 'digest' | null;
  onClose: () => void;
  onSave: (med: Omit<Medicine, 'id'>) => void;
}

const SAMPLES: Record<'cold' | 'tylenol' | 'digest', Partial<Medicine>> = {
  cold: { name: '콜대원콜드큐 시럽', category: '종합감기약', qty: 5, unit: '포', usage: '1회 1포, 1일 3회', expDate: '2027-10-30' },
  tylenol: { name: '타이레놀정 500mg', category: '해열·진통제', qty: 10, unit: '정', usage: '1회 1~2정', expDate: '2027-09-15' },
  digest: { name: '훼스탈 플러스정', category: '소화제', qty: 10, unit: '정', usage: '1회 1~2정 식후', expDate: '2027-12-20' },
};

export const AddMedModal: React.FC<Props> = ({ isOpen, initialSampleKey, onClose, onSave }) => {
  const [name, setName] = useState('');
  const [category, setCategory] = useState('상비약');
  const [qty, setQty] = useState(10);
  const [unit, setUnit] = useState('정');
  const [expDate, setExpDate] = useState('2027-12-31');
  const [usage, setUsage] = useState('1회 1정 식후 30분');
  const [scanning, setScanning] = useState(false);

  useEffect(() => {
    if (initialSampleKey && SAMPLES[initialSampleKey]) {
      const s = SAMPLES[initialSampleKey];
      setName(s.name || '');
      setCategory(s.category || '상비약');
      setQty(s.qty || 10);
      setUnit(s.unit || '정');
      setExpDate(s.expDate || '2027-12-31');
      setUsage(s.usage || '');
    }
  }, [initialSampleKey, isOpen]);

  if (!isOpen) return null;

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setScanning(true);
    try {
      const res = await scanApi.analyze(file);
      if (res.name) setName(res.name);
      if (res.expDate) setExpDate(res.expDate.length === 7 ? `${res.expDate}-01` : res.expDate);
      if (res.dosage) setUsage(res.dosage);
      if (res.qty) setQty(res.qty);
    } catch (err: any) {
      alert(err?.message || 'AI 스캔에 실패했습니다. 직접 입력해 주세요.');
    } finally {
      setScanning(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({ name, category, qty, unit, expDate, form: 'tablet', usage, storage: '실온 보관' });
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl p-6 w-full max-w-sm space-y-3">
        <div className="flex justify-between items-center">
          <h3 className="font-bold text-base">AI 약 봉투 스캔 · 등록</h3>
          <button onClick={onClose}><i className="fa-solid fa-xmark" /></button>
        </div>

        <label className="block w-full py-3 px-4 rounded-2xl bg-emerald-50 text-emerald-700 text-xs font-bold text-center cursor-pointer border border-emerald-200">
          <i className="fa-solid fa-camera mr-1.5" />
          {scanning ? 'Gemini AI가 약 봉투를 읽는 중...' : '약 봉투 / 약 상자 사진 찍기'}
          <input type="file" accept="image/jpeg,image/png,image/webp" onChange={handleFileChange} className="hidden" />
        </label>

        <form onSubmit={handleSubmit} className="space-y-2.5 text-xs">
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
      </div>
    </div>
  );
};
