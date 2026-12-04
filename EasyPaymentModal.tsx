import React, { useState } from 'react';
import * as PortOne from '@portone/browser-sdk/v2';
import { PaymentProvider } from '../types';
import { subscriptionApi } from '../api/client';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onPaymentSuccess: (data: {
    plan: 'monthly' | 'yearly';
    amount: number;
    paymentProvider: PaymentProvider;
    paymentMethodLabel: string;
    orderNumber: string;
  }) => void;
}

export const EasyPaymentModal: React.FC<Props> = ({ isOpen, onClose, onPaymentSuccess }) => {
  const [plan, setPlan] = useState<'monthly' | 'yearly'>('monthly');
  const [isPaying, setIsPaying] = useState(false);

  if (!isOpen) return null;

  const amount = plan === 'monthly' ? 3900 : 39000;

  const handlePayment = async () => {
    setIsPaying(true);
    try {
      const storeId = import.meta.env.VITE_PORTONE_STORE_ID;
      const channelKey = import.meta.env.VITE_PORTONE_CHANNEL_KEY;

      if (!storeId || !channelKey) {
        onPaymentSuccess({
          plan,
          amount,
          paymentProvider: 'kakaopay',
          paymentMethodLabel: '테스트 간편결제',
          orderNumber: `MOCK-${Date.now()}`,
        });
        return;
      }

      const prepared = await subscriptionApi.preparePayment(plan);
      const res = await PortOne.requestPayment({
        storeId,
        channelKey,
        paymentId: prepared.paymentId,
        orderName: prepared.orderName,
        totalAmount: prepared.amount,
        currency: 'CURRENCY_KRW',
        payMethod: 'CARD',
        customData: prepared.customData,
        redirectUrl: `${window.location.origin}/payment/redirect`,
      });

      if (res?.code) throw new Error(res.message || '결제가 취소되었습니다.');
      if (res?.paymentId) {
        await subscriptionApi.verifyPayment(res.paymentId);
        onPaymentSuccess({
          plan,
          amount,
          paymentProvider: 'card',
          paymentMethodLabel: '포트원 결제',
          orderNumber: res.paymentId,
        });
      }
    } catch (err: any) {
      alert(err?.message || '결제 처리 중 오류가 발생했습니다.');
    } finally {
      setIsPaying(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl p-6 w-full max-w-sm space-y-4">
        <div className="flex justify-between items-center">
          <h3 className="font-bold text-base">프리미엄 멤버십 결제</h3>
          <button onClick={onClose}><i className="fa-solid fa-xmark" /></button>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <button onClick={() => setPlan('monthly')} className={`p-3 rounded-2xl border text-left ${plan === 'monthly' ? 'border-emerald-500 bg-emerald-50' : ''}`}>
            <div className="text-xs font-bold">월간</div>
            <div className="text-sm font-extrabold text-emerald-600">3,900원</div>
          </button>
          <button onClick={() => setPlan('yearly')} className={`p-3 rounded-2xl border text-left ${plan === 'yearly' ? 'border-emerald-500 bg-emerald-50' : ''}`}>
            <div className="text-xs font-bold">연간</div>
            <div className="text-sm font-extrabold text-emerald-600">39,000원</div>
          </button>
        </div>
        <button onClick={handlePayment} disabled={isPaying} className="w-full py-3.5 bg-emerald-500 text-white rounded-2xl font-bold text-sm">
          {isPaying ? '결제 진행 중...' : `${amount.toLocaleString()}원 결제하기`}
        </button>
      </div>
    </div>
  );
};
