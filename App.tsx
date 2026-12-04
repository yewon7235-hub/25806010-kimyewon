import React, { useState, useEffect, useCallback } from 'react';
import {
  Medicine,
  TabType,
  ShopItem,
  DeliveryOrder,
  SubscriptionInfo,
  RefundInquiry,
  PaymentProvider,
} from './types';
import { DEFAULT_MEDS, DEFAULT_PARENT_MEDS } from './data/mockData';
import { Header } from './components/Header';
import { BottomNav } from './components/BottomNav';
import { HomeTab } from './components/HomeTab';
import { SearchTab } from './components/SearchTab';
import { CabinetTab } from './components/CabinetTab';
import { RecycleMapTab } from './components/RecycleMapTab';
import { CurationTab } from './components/CurationTab';
import { MyTab } from './components/MyTab';
import { AddMedModal } from './components/AddMedModal';
import { EasyPaymentModal } from './components/EasyPaymentModal';
import { CancelSubscriptionModal } from './components/CancelSubscriptionModal';
import { CustomerServiceModal } from './components/CustomerServiceModal';
import { LoginModal } from './components/LoginModal';
import { TutorialModal } from './components/TutorialModal';
import { getExpirationStatus, triggerConfetti } from './utils/medUtils';
import { playHapticFeedback } from './utils/haptics';
import { authApi, medsApi, recycleApi, shopApi, subscriptionApi, inquiryApi } from './api/client';

export default function App() {
  const [currentTab, setCurrentTab] = useState<TabType>('home');
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const showToast = (msg: string) => { setToastMsg(msg); setTimeout(() => setToastMsg(null), 3000); };
  const [searchQuery] = useState('');
  const [isLoggedIn, setIsLoggedIn] = useState<boolean>(() => authApi.isLoggedIn());
  const [activeProfile, setActiveProfile] = useState<'me' | 'parent'>(() =>
    localStorage.getItem('ml_active_profile') === 'parent' ? 'parent' : 'me'
  );
  const [points, setPoints] = useState<number>(250);
  const [isPremium, setIsPremium] = useState<boolean>(false);
  const [subscription, setSubscription] = useState<SubscriptionInfo>({
    isActive: false,
    plan: 'monthly',
    amount: 3900,
    startDate: new Date().toISOString().substring(0, 10),
    nextBillingDate: new Date(Date.now() + 30 * 86400000).toISOString().substring(0, 10),
    cancelScheduled: false,
    paymentProvider: 'kakaopay',
    paymentMethodLabel: '카카오페이 간편결제',
  });
  const [myMeds, setMyMeds] = useState<Medicine[]>(DEFAULT_MEDS);
  const [parentMeds, setParentMeds] = useState<Medicine[]>(DEFAULT_PARENT_MEDS);
  const [deliveries, setDeliveries] = useState<DeliveryOrder[]>([]);
  const [refundInquiries, setRefundInquiries] = useState<RefundInquiry[]>([]);

  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [addModalMode, setAddModalMode] = useState<'scan' | 'manual'>('scan');
  const [addModalSampleKey, setAddModalSampleKey] = useState<'cold' | 'tylenol' | 'digest' | null>(null);
  const [isSubModalOpen, setIsSubModalOpen] = useState(false);
  const [isCancelModalOpen, setIsCancelModalOpen] = useState(false);
  const [isCustomerServiceOpen, setIsCustomerServiceOpen] = useState(false);
  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);
  const [isTutorialOpen, setIsTutorialOpen] = useState<boolean>(() => localStorage.getItem('ml_tutorial_seen') !== 'true');

  const refreshAll = useCallback(async () => {
    if (!authApi.isLoggedIn()) return;
    try {
      const [info, meMeds, pMeds, orders, subRes, inquiries] = await Promise.all([
        recycleApi.info(),
        medsApi.list('me'),
        medsApi.list('parent'),
        shopApi.orders(),
        subscriptionApi.me(),
        inquiryApi.list(),
      ]);
      if (typeof info?.currentPoints === 'number') setPoints(info.currentPoints);
      if (Array.isArray(meMeds) && meMeds.length > 0) setMyMeds(meMeds);
      if (Array.isArray(pMeds) && pMeds.length > 0) setParentMeds(pMeds);
      if (Array.isArray(orders)) setDeliveries(orders);
      if (subRes) {
        setIsPremium(Boolean(subRes.isPremium));
        if (subRes.subscription) {
          setSubscription((prev) => ({ ...prev, ...subRes.subscription, isActive: Boolean(subRes.isPremium) }));
        }
      }
      if (Array.isArray(inquiries)) setRefundInquiries(inquiries);
    } catch (e) {
      console.error('동기화 오류:', e);
    }
  }, []);

  useEffect(() => {
    if (isLoggedIn) refreshAll();
  }, [isLoggedIn, refreshAll]);

  useEffect(() => {
    const url = new URL(window.location.href);
    const hashParams = new URLSearchParams(url.hash.replace(/^#/, ''));
    const token = url.searchParams.get('token') || hashParams.get('token');
    if (token) {
      localStorage.setItem('ml_access_token', token);
      setIsLoggedIn(true);
      setIsLoginModalOpen(false);
      window.history.replaceState({}, document.title, '/');
      triggerConfetti();
      showToast('🎉 카카오 로그인이 완료되었습니다!');
      return;
    }

    if (url.pathname === '/payment/redirect') {
      const paymentId = url.searchParams.get('paymentId');
      window.history.replaceState({}, document.title, '/');
      if (paymentId) {
        subscriptionApi.verifyPayment(paymentId).then(() => {
          refreshAll();
          triggerConfetti();
          showToast('🎉 결제가 완료되어 프리미엄이 활성화되었습니다!');
        }).catch((err) => showToast(err?.message || '결제 검증 실패'));
      }
    }
  }, [refreshAll]);

  const activeMeds = activeProfile === 'me' ? myMeds : parentMeds;
  const setActiveMeds = (updater: (prev: Medicine[]) => Medicine[]) => {
    if (activeProfile === 'me') setMyMeds(updater);
    else setParentMeds(updater);
  };

  const handleOpenAddModal = (mode: 'scan' | 'manual' = 'scan', sampleKey: 'cold' | 'tylenol' | 'digest' | null = null) => {
    if (!isLoggedIn) {
      setIsLoginModalOpen(true);
      return;
    }
    setAddModalMode(mode);
    setAddModalSampleKey(sampleKey);
    setIsAddModalOpen(true);
  };

  const handleSaveMed = async (newMedData: Omit<Medicine, 'id'>) => {
    try {
      const created = await medsApi.create({ ...newMedData, profileType: activeProfile });
      setActiveMeds((prev) => [created, ...prev]);
      setIsAddModalOpen(false);
      setCurrentTab('home');
      playHapticFeedback('success');
    } catch (err: any) {
      showToast(err?.message || '약품 등록 실패');
    }
  };

  const handleSaveManyMeds = async (medsList: Omit<Medicine, 'id'>[]) => {
    try {
      const createdList = await Promise.all(
        medsList.map((m) => medsApi.create({ ...m, profileType: activeProfile }))
      );
      setActiveMeds((prev) => [...createdList, ...prev]);
      setIsAddModalOpen(false);
      setCurrentTab('home');
      playHapticFeedback('success');
      triggerConfetti();
    } catch (err: any) {
      showToast(err?.message || '약품 일괄 등록 실패');
    }
  };

  const handleDoseMed = async (id: string) => {
    try {
      if (isLoggedIn && !id.startsWith('med-') && !id.startsWith('pmed-')) {
        await medsApi.dose(id);
      }
      setActiveMeds((prev) => prev.map((m) => (m.id === id ? { ...m, qty: Math.max(0, m.qty - 1) } : m)));
      playHapticFeedback('tap');
    } catch (err: any) {
      showToast(err?.message || '복용 처리 실패');
    }
  };

  const handleEarnPoints = (amount: number) => {
    setPoints((p) => p + amount);
    triggerConfetti();
    showToast(`♻️ ${amount}P 적립되었습니다!`);
  };

  const handleExchangeShopItem = async (item: ShopItem) => {
    if (!isLoggedIn) {
      setIsLoginModalOpen(true);
      return;
    }
    try {
      const res = await shopApi.purchase(item.id);
      if (typeof res?.remainingPoints === 'number') setPoints(res.remainingPoints);
      await refreshAll();
      triggerConfetti();
      showToast(`🎁 [${item.name}] 교환이 완료되었습니다!`);
    } catch (err: any) {
      showToast(err?.message || '상품 교환 실패');
    }
  };

  const handlePaymentSuccess = async (paymentData: {
    plan: 'monthly' | 'yearly';
    amount: number;
    paymentProvider: PaymentProvider;
    paymentMethodLabel: string;
    orderNumber: string;
  }) => {
    try {
      if (paymentData.orderNumber.startsWith('MOCK-')) {
        await subscriptionApi.subscribe({ plan: paymentData.plan, paymentProvider: 'mock' });
      }
      await refreshAll();
      setIsSubModalOpen(false);
      triggerConfetti();
      showToast('🎉 프리미엄 멤버십이 활성화되었습니다!');
    } catch (err: any) {
      showToast(err?.message || '구독 처리 실패');
    }
  };

  const handleConfirmCancelNextMonth = async () => {
    try {
      await subscriptionApi.cancel();
      await refreshAll();
      setIsCancelModalOpen(false);
      showToast('구독 해지가 예약되었습니다.');
    } catch (err: any) {
      showToast(err?.message || '해지 실패');
    }
  };

  const handleResumeSubscription = async () => {
    try {
      await subscriptionApi.resume();
      await refreshAll();
      showToast('구독 해지가 취소되었습니다.');
    } catch (err: any) {
      showToast(err?.message || '재개 실패');
    }
  };

  const handleAddRefundInquiry = async (data: Omit<RefundInquiry, 'id' | 'inquiryNo' | 'date' | 'status'>) => {
    try {
      await inquiryApi.create(data);
      await refreshAll();
      setIsCustomerServiceOpen(false);
      showToast('문의가 정상 접수되었습니다.');
    } catch (err: any) {
      showToast(err?.message || '문의 등록 실패');
    }
  };

  const handleLoginSuccess = async (provider?: string) => {
    try {
      if (!authApi.isLoggedIn()) {
        await authApi.mockLogin();
      }
      setIsLoggedIn(true);
      setIsLoginModalOpen(false);
      triggerConfetti();
      showToast(`🎉 ${provider || '계정'} 로그인이 완료되었습니다!`);
    } catch (err: any) {
      showToast(err?.message || '로그인 실패');
    }
  };

  const handleSwitchProfile = (profile: 'me' | 'parent') => {
    if (profile === 'parent') {
      if (!isLoggedIn) {
        setIsLoginModalOpen(true);
        return;
      }
      if (!isPremium) {
        setIsSubModalOpen(true);
        return;
      }
    }
    setActiveProfile(profile);
    localStorage.setItem('ml_active_profile', profile);
  };

  const expiredCount = activeMeds.filter((m) => getExpirationStatus(m.expDate).status === 'red').length;

  return (
    <div className="min-h-screen bg-[#F2F4F7] flex flex-col font-sans text-slate-900">
      {toastMsg && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-[100] w-[90%] max-w-sm bg-slate-900 text-white px-4 py-3 rounded-2xl shadow-xl text-xs font-medium flex items-center gap-2 animate-slide-up">
          <i className="fa-solid fa-circle-check text-emerald-400" />
          <span className="flex-1">{toastMsg}</span>
        </div>
      )}
      <Header
        points={points}
        isPremium={isPremium}
        isLoggedIn={isLoggedIn}
        activeProfile={activeProfile}
        onSelectTab={setCurrentTab}
        onOpenAddModal={() => handleOpenAddModal('scan')}
        onOpenLoginModal={() => setIsLoginModalOpen(true)}
        onSwitchProfile={handleSwitchProfile}
        onOpenTutorial={() => setIsTutorialOpen(true)}
        onOpenFamilyModal={() => setIsSubModalOpen(true)}
      />

      <main className="flex-1 max-w-md w-full mx-auto px-4 pt-3 pb-24">
        {currentTab === 'home' && (
          <HomeTab
            meds={activeMeds}
            points={points}
            isPremium={isPremium}
            activeProfile={activeProfile}
            onSelectTab={setCurrentTab}
            onOpenAddModal={(mode) => handleOpenAddModal(mode)}
            onDoseMed={handleDoseMed}
            onSwitchProfile={handleSwitchProfile}
            onQuickSampleScan={(key) => handleOpenAddModal('scan', key)}
          />
        )}
        {currentTab === 'curation' && (
          <CurationTab meds={activeMeds} points={points} onEarnPoints={handleEarnPoints} onSelectTab={setCurrentTab} />
        )}
        {currentTab === 'recycle' && (
          <RecycleMapTab isPremium={isPremium} onEarnPoints={handleEarnPoints} onSelectTab={setCurrentTab} />
        )}
        {(currentTab === 'my' || currentTab === 'premium' || currentTab === 'shop') && (
          <MyTab
            points={points}
            isPremium={isPremium}
            subscription={subscription}
            activeProfile={activeProfile}
            onSwitchProfile={handleSwitchProfile}
            onOpenSubscribeModal={() => setIsSubModalOpen(true)}
            onOpenCancelModal={() => setIsCancelModalOpen(true)}
            onOpenCustomerService={() => setIsCustomerServiceOpen(true)}
            onResumeSubscription={handleResumeSubscription}
            onExchangeItem={handleExchangeShopItem}
            deliveries={deliveries}
            refundInquiries={refundInquiries}
            onOpenTutorial={() => setIsTutorialOpen(true)}
          />
        )}
        {currentTab === 'search' && (
          <SearchTab meds={activeMeds} initialQuery={searchQuery} onSelectTab={setCurrentTab} onDoseMed={handleDoseMed} onSaveMed={handleSaveMed} />
        )}
        {currentTab === 'cabinet' && (
          <CabinetTab
            meds={activeMeds}
            onOpenAddModal={() => handleOpenAddModal('scan')}
            onUpdateQty={async (id, newQty) => {
              if (isLoggedIn && !id.startsWith('med-') && !id.startsWith('pmed-')) {
                await medsApi.update(id, { qty: newQty });
              }
              setActiveMeds((prev) => prev.map((m) => (m.id === id ? { ...m, qty: newQty } : m)));
            }}
            onDeleteMed={async (id) => {
              if (isLoggedIn && !id.startsWith('med-') && !id.startsWith('pmed-')) {
                await medsApi.delete(id);
              }
              setActiveMeds((prev) => prev.filter((m) => m.id !== id));
            }}
            onSelectTab={setCurrentTab}
          />
        )}
              <footer className="mt-8 pt-4 border-t border-slate-200/70 text-[10px] text-slate-400 leading-relaxed text-center">
          본 서비스는 의약품 보관 및 일반 정보 제공 도구이며 의학적 진단·처방·복약지도를 대신하지 않습니다. 복용 전 반드시 의사·약사와 상담하세요.
        </footer>
      </main>

      <BottomNav currentTab={currentTab} onSelectTab={setCurrentTab} expiredCount={expiredCount} isPremium={isPremium} />
      <LoginModal isOpen={isLoginModalOpen} onClose={() => setIsLoginModalOpen(false)} onLoginSuccess={handleLoginSuccess} />
      <TutorialModal
        isOpen={isTutorialOpen}
        onClose={() => {
          localStorage.setItem('ml_tutorial_seen', 'true');
          setIsTutorialOpen(false);
        }}
        onStartScan={() => {
          localStorage.setItem('ml_tutorial_seen', 'true');
          setIsTutorialOpen(false);
          handleOpenAddModal('scan');
        }}
      />
      <AddMedModal
        isOpen={isAddModalOpen}
        initialMode={addModalMode}
        initialSampleKey={addModalSampleKey}
        onClose={() => {
          setIsAddModalOpen(false);
          setAddModalSampleKey(null);
        }}
        onSave={handleSaveMed}
        onSaveMany={handleSaveManyMeds}
      />
      <EasyPaymentModal isOpen={isSubModalOpen} onClose={() => setIsSubModalOpen(false)} onPaymentSuccess={handlePaymentSuccess} />
      <CancelSubscriptionModal
        isOpen={isCancelModalOpen}
        nextBillingDate={subscription.nextBillingDate}
        onClose={() => setIsCancelModalOpen(false)}
        onConfirmCancelNextMonth={handleConfirmCancelNextMonth}
        onOpenCustomerService={() => {
          setIsCancelModalOpen(false);
          setIsCustomerServiceOpen(true);
        }}
      />
      <CustomerServiceModal
        isOpen={isCustomerServiceOpen}
        onClose={() => setIsCustomerServiceOpen(false)}
        onAddRefundInquiry={handleAddRefundInquiry}
      />
    </div>
  );
}
