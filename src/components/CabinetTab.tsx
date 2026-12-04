import React from 'react';
import { Medicine, TabType } from '../types';
import { getExpirationStatus } from '../utils/medUtils';

interface Props {
  meds: Medicine[];
  onOpenAddModal: () => void;
  onUpdateQty: (id: string, newQty: number) => void;
  onDeleteMed: (id: string) => void;
  onSelectTab: (tab: TabType) => void;
}

export const CabinetTab: React.FC<Props> = ({ meds, onOpenAddModal, onUpdateQty, onDeleteMed, onSelectTab }) => {
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <button onClick={() => onSelectTab('home')} className="w-8 h-8 rounded-full bg-white border border-slate-200 flex items-center justify-center">
            <i className="fa-solid fa-arrow-left text-xs" />
          </button>
          <h2 className="font-bold text-base">약상자 전체 관리</h2>
        </div>
        <button onClick={onOpenAddModal} className="px-3 py-1.5 bg-emerald-500 text-white rounded-xl text-xs font-bold">+ 약 추가</button>
      </div>

      <div className="space-y-2.5">
        {meds.map((m) => {
          const st = getExpirationStatus(m.expDate);
          return (
            <div key={m.id} className="bg-white rounded-2xl p-4 border border-slate-100 shadow-sm space-y-2">
              <div className="flex items-start justify-between">
                <div>
                  <span className="text-[11px] font-bold text-emerald-600">{st.label} ({st.dday}) · {m.expDate}</span>
                  <h3 className="font-bold text-sm text-slate-900 mt-0.5">{m.name}</h3>
                  <p className="text-xs text-slate-500">{m.usage}</p>
                </div>
                <button onClick={() => onDeleteMed(m.id)} className="w-8 h-8 rounded-xl bg-rose-50 text-rose-500 flex items-center justify-center">
                  <i className="fa-regular fa-trash-can text-xs" />
                </button>
              </div>
              <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                <span className="text-xs text-slate-500">남은 수량</span>
                <div className="flex items-center gap-2">
                  <button onClick={() => onUpdateQty(m.id, Math.max(0, m.qty - 1))} className="w-7 h-7 rounded-lg bg-slate-100 font-bold">-</button>
                  <span className="text-sm font-bold w-12 text-center">{m.qty}{m.unit}</span>
                  <button onClick={() => onUpdateQty(m.id, m.qty + 1)} className="w-7 h-7 rounded-lg bg-slate-100 font-bold">+</button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
