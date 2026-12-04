import { LegalComplianceModal } from './LegalComplianceModal';
import React, { useState } from 'react';
import { DeliveryOrder, RefundInquiry, ShopItem, SubscriptionInfo } from '../types';
import { authApi } from '../api/client';

interface Props {
  points: number;
  isPremium: boolean;
  subscription: SubscriptionInfo;
  activeProfile: 'me' | 'parent';
  onSwitchProfile: (profile: 'me' | 'parent') => void;
  onOpenSubscribeModal: () => void;
  onOpenCancelModal: () => void;
  onOpenCustomerService: () => void;
  onResumeSubscription: () => void;
  onExchangeItem: (item: ShopItem) => void;
  deliveries: DeliveryOrder[];
  refundInquiries: RefundInquiry[];
  onOpenTutorial: () => void;
}

const DEFAULT_SHOP_ITEMS: ShopItem[] = [
  { id: 'vitamin-c', name: '유한양행 고함량 비타민 C 1000mg', subtitle: '3개월분', points: 300, originalPrice: 15000, category: 'vitamin', imageUrl: '', description: '무료배송', stock: 99 },
  { id: 'vitamin-b', name: '고함량 비타민 B군', subtitle: '활력 케어', points: 500, originalPrice: 25000, category: 'vitamin', imageUrl: '', description: '무료배송', stock: 99 },
  { id: 'omega-3', name: '오메가3', subtitle: '혈행 개선', points: 800, originalPrice: 35000, category: 'health', imageUrl: '', description: '무료배송', stock: 99 },
];

export const MyTab: React.FC<Props> = ({
  points,
  isPremium,
  subscription,
  onOpenSubscribeModal,
  onOpenCancelModal,
  onOpenCustomerService,
  onResumeSubscription,
  onExchangeItem,
  deliveries,
  refundInquiries,
  onOpenTutorial,
}) => {
  const [subTab, setSubTab] = useState<'membership' | 'shop' | 'history'>('membership');
  const [legalOpen, setLegalOpen] = useState(false);
  const loggedIn = authApi.isLoggedIn();

  const handleLogout = () => {
    authApi.logout();
    window.location.reload();
  };

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-3xl p-4 border border-slate-100 flex items-center justify-between">
        <div>
          <div className="font-bold text-sm">내 포인트</div>
          <div className="text-xl font-extrabold text-emerald-600">{points.toLocaleString()}P</div>
        </div>
        <div className="flex items-center gap-1.5">
          <button onClick={onOpenTutorial} className="px-3 py-1.5 bg-slate-100 rounded-xl text-xs font-semibold">가이드</button>
          {loggedIn && (
            <button onClick={handleLogout} className="px-3 py-1.5 bg-rose-50 text-rose-600 rounded-xl text-xs font-semibold">로그아웃</button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-3 gap-1 bg-slate-200/70 p-1 rounded-2xl">
        <button onClick={() => setSubTab('membership')} className={`py-2 rounded-xl text-xs font-bold ${subTab === 'membership' ? 'bg-white shadow-sm' : 'text-slate-500'}`}>구독</button>
        <button onClick={() => setSubTab('shop')} className={`py-2 rounded-xl text-xs font-bold ${subTab === 'shop' ? 'bg-white shadow-sm' : 'text-slate-500'}`}>포인트샵</button>
        <button onClick={() => setSubTab('history')} className={`py-2 rounded-xl text-xs font-bold ${subTab === 'history' ? 'bg-white shadow-sm' : 'text-slate-500'}`}>배송·문의</button>
      </div>

      {subTab === 'membership' && (
        <div className="space-y-3">
          <div className="bg-slate-900 text-white rounded-3xl p-5 space-y-3">
            <div className="flex justify-between items-center">
              <span className="px-2 py-0.5 bg-amber-400 text-slate-900 rounded-full text-[10px] font-bold">PREMIUM</span>
              <span className="text-xs text-slate-300">{isPremium ? '이용 중' : '미구독'}</span>
            </div>
            <div className="font-bold text-base">우리 가족 약상자 실시간 연동</div>
            {isPremium ? (
              <div className="text-xs text-slate-300 space-y-2">
                <div>다음 결제일: {subscription.nextBillingDate}</div>
                <div className="flex gap-2">
                  {subscription.cancelScheduled ? (
                    <button onClick={onResumeSubscription} className="flex-1 py-2 bg-emerald-500 text-white rounded-xl font-bold">해지 취소</button>
                  ) : (
                    <button onClick={onOpenCancelModal} className="flex-1 py-2 bg-white/15 rounded-xl font-bold">구독 해지</button>
                  )}
                  <button onClick={onOpenCustomerService} className="flex-1 py-2 bg-white/15 rounded-xl font-bold">1:1 문의</button>
                </div>
              </div>
            ) : (
              <button onClick={onOpenSubscribeModal} className="w-full py-3 bg-emerald-500 rounded-2xl font-bold text-sm">월 3,900원 시작하기</button>
            )}
          </div>
          <button onClick={() => setLegalOpen(true)} className="w-full py-3.5 px-4 bg-white rounded-2xl border border-slate-100 text-left text-xs font-semibold flex justify-between items-center">
            <span><i className="fa-solid fa-scale-balanced text-emerald-500 mr-2" />의료법 고지 · 개인정보처리방침 · 약관</span>
            <i className="fa-solid fa-chevron-right text-slate-300" />
          </button>
          <button onClick={onOpenCustomerService} className="w-full py-3.5 px-4 bg-white rounded-2xl border border-slate-100 text-left text-xs font-semibold flex justify-between items-center">
            <span><i className="fa-solid fa-headset text-emerald-500 mr-2" />고객센터 1:1 환불·이용 문의</span>
            <i className="fa-solid fa-chevron-right text-slate-300" />
          </button>
        </div>
      )}

      <LegalComplianceModal isOpen={legalOpen} onClose={() => setLegalOpen(false)} />
      {subTab === 'shop' && (
        <div className="space-y-2.5">
          {DEFAULT_SHOP_ITEMS.map((item) => (
            <div key={item.id} className="bg-white rounded-2xl p-4 border border-slate-100 flex items-center justify-between gap-2">
              <div>
                <div className="font-bold text-sm">{item.name}</div>
                <div className="text-xs text-slate-500">{item.subtitle} · {item.description}</div>
              </div>
              <button onClick={() => onExchangeItem(item)} className="px-3 py-2 bg-slate-900 text-white rounded-xl text-xs font-bold shrink-0">{item.points}P</button>
            </div>
          ))}
        </div>
      )}

      {subTab === 'history' && (
        <div className="space-y-3 text-xs">
          <div className="font-bold text-slate-500">배송 내역 ({deliveries.length})</div>
          {deliveries.map((d) => (
            <div key={d.id} className="bg-white p-3.5 rounded-2xl border border-slate-100">
              <div className="font-bold">{d.itemName}</div>
              <div className="text-slate-500 mt-0.5">{d.orderNo} · {d.status}</div>
            </div>
          ))}
          <div className="font-bold text-slate-500 pt-2">문의 내역 ({refundInquiries.length})</div>
          {refundInquiries.map((r) => (
            <div key={r.id} className="bg-white p-3.5 rounded-2xl border border-slate-100">
              <div className="font-bold">{r.inquiryNo} · {r.status}</div>
              <div className="text-slate-600 mt-0.5">{r.reason}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
