import React from 'react';

interface Props {
  isOpen: boolean;
  nextBillingDate: string;
  onClose: () => void;
  onConfirmCancelNextMonth: () => void;
  onOpenCustomerService: () => void;
}

export const CancelSubscriptionModal: React.FC<Props> = ({
  isOpen,
  nextBillingDate,
  onClose,
  onConfirmCancelNextMonth,
  onOpenCustomerService,
}) => {
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl p-6 w-full max-w-sm space-y-3">
        <h3 className="font-bold text-base">구독을 해지하시겠어요?</h3>
        <p className="text-xs text-slate-600">다음 결제일({nextBillingDate})부터 자동 종료됩니다.</p>
        <button onClick={onConfirmCancelNextMonth} className="w-full py-3 bg-rose-600 text-white rounded-2xl font-bold text-xs">해지 예약하기</button>
        <button onClick={onOpenCustomerService} className="w-full py-3 bg-slate-100 rounded-2xl font-bold text-xs">1:1 환불 문의</button>
        <button onClick={onClose} className="w-full py-2 text-slate-400 text-xs">닫기</button>
      </div>
    </div>
  );
};
