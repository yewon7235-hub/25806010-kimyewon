import React, { useState } from 'react';
import { RefundInquiry } from '../types';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onAddRefundInquiry: (data: Omit<RefundInquiry, 'id' | 'inquiryNo' | 'date' | 'status'>) => void;
}

export const CustomerServiceModal: React.FC<Props> = ({ isOpen, onClose, onAddRefundInquiry }) => {
  const [reason, setReason] = useState('');
  const [amount, setAmount] = useState(3900);
  const [bank, setBank] = useState('');
  const [account, setAccount] = useState('');
  const [holder, setHolder] = useState('');

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onAddRefundInquiry({ reason, amount, bank, account, holder });
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl p-6 w-full max-w-sm space-y-3">
        <div className="flex justify-between items-center">
          <h3 className="font-bold text-base">1:1 환불 · 고객센터 문의</h3>
          <button onClick={onClose}><i className="fa-solid fa-xmark" /></button>
        </div>
        <form onSubmit={handleSubmit} className="space-y-2.5 text-xs">
          <textarea required minLength={5} rows={3} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="문의 및 환불 사유 (5자 이상)" className="w-full px-3 py-2 rounded-xl border" />
          <input type="number" value={amount} onChange={(e) => setAmount(Number(e.target.value))} placeholder="환불 요청 금액" className="w-full px-3 py-2 rounded-xl border" />
          <div className="grid grid-cols-2 gap-2">
            <input value={bank} onChange={(e) => setBank(e.target.value)} placeholder="은행명" className="px-3 py-2 rounded-xl border" />
            <input value={holder} onChange={(e) => setHolder(e.target.value)} placeholder="예금주" className="px-3 py-2 rounded-xl border" />
          </div>
          <input value={account} onChange={(e) => setAccount(e.target.value)} placeholder="계좌번호" className="w-full px-3 py-2 rounded-xl border" />
          <button type="submit" className="w-full py-3 bg-slate-900 text-white rounded-2xl font-bold text-sm">문의 접수</button>
        </form>
      </div>
    </div>
  );
};
