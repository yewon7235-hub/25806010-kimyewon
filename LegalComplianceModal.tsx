import React, { useState } from 'react';

interface Props {
  isOpen: boolean;
  onClose: () => void;
}

export const LegalComplianceModal: React.FC<Props> = ({ isOpen, onClose }) => {
  const [tab, setTab] = useState<'medical' | 'privacy' | 'terms'>('medical');
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl p-6 w-full max-w-sm space-y-4 max-h-[85vh] flex flex-col shadow-2xl">
        <div className="flex justify-between items-center">
          <h3 className="font-bold text-base text-slate-900">법적 고지 · 개인정보처리방침</h3>
          <button onClick={onClose} className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-500">
            <i className="fa-solid fa-xmark" />
          </button>
        </div>

        <div className="grid grid-cols-3 gap-1 bg-slate-100 p-1 rounded-xl text-[11px] font-bold">
          <button onClick={() => setTab('medical')} className={`py-1.5 rounded-lg ${tab === 'medical' ? 'bg-white shadow-sm text-emerald-700' : 'text-slate-500'}`}>의료법 고지</button>
          <button onClick={() => setTab('privacy')} className={`py-1.5 rounded-lg ${tab === 'privacy' ? 'bg-white shadow-sm text-emerald-700' : 'text-slate-500'}`}>개인정보방침</button>
          <button onClick={() => setTab('terms')} className={`py-1.5 rounded-lg ${tab === 'terms' ? 'bg-white shadow-sm text-emerald-700' : 'text-slate-500'}`}>이용약관</button>
        </div>

        <div className="flex-1 overflow-y-auto text-xs text-slate-600 leading-relaxed space-y-2.5 pr-1">
          {tab === 'medical' && (
            <>
              <p className="font-bold text-slate-900">1. 비의료행위 및 복약지도 대체 불가 안내</p>
              <p>우리집 약상자는 가정 내 보관 의약품의 유효기간 관리, 공공데이터포털(식약처 e약은요) 기반 일반 정보 조회, 폐의약품 수거함 위치 안내를 제공하는 생활 관리 도구입니다.</p>
              <p>본 서비스는 의료법상 의료행위(진단·처방·치료) 및 약사법상 전문 복약지도를 대신하지 않습니다. 증상 판단, 용량 조절, 병용 금기 여부는 반드시 의사 또는 약사와 상담하시기 바랍니다.</p>
              <p className="font-bold text-slate-900">2. AI OCR 스캔 한계 안내</p>
              <p>AI 약 봉투·처방전 스캔 결과는 촬영 환경에 따라 오인식될 수 있으므로, 저장 전 반드시 원본 약 봉투 및 처방전과 대조하여 사용자가 직접 확인해야 합니다.</p>
            </>
          )}
          {tab === 'privacy' && (
            <>
              <p className="font-bold text-slate-900">1. 수집 및 처리하는 정보</p>
              <p>회원 식별 정보(소셜 로그인 ID, 닉네임, 이메일), 사용자가 직접 등록한 약품 목록, 포인트 및 구독 이력을 서비스 제공 목적으로만 처리합니다.</p>
              <p className="font-bold text-slate-900">2. 처방전·약 봉투 이미지 즉시 파기</p>
              <p>AI 스캔을 위해 업로드된 사진은 서버 메모리에서 즉시 텍스트 추출 후 파기되며, 서버 디스크나 외부 저장소에 영구 보관하지 않습니다.</p>
              <p className="font-bold text-slate-900">3. 위치정보(GPS) 처리</p>
              <p>폐의약품 수거함 인증 시에만 일시적으로 좌표를 확인하며, 백그라운드 위치 추적을 수행하지 않습니다.</p>
            </>
          )}
          {tab === 'terms' && (
            <>
              <p className="font-bold text-slate-900">1. 서비스 목적 및 책임 제한</p>
              <p>회원은 본인의 책임 하에 의약품 정보를 관리하며, 유통기한 경과 의약품은 복용하지 않고 폐의약품 수거함에 배출해야 합니다.</p>
              <p className="font-bold text-slate-900">2. 유료 멤버십 및 환불</p>
              <p>프리미엄 구독 해지 예약 시 다음 결제일부터 자동 종료되며, 결제 후 미사용 환불은 앱 내 1:1 고객센터 문의를 통해 처리됩니다.</p>
            </>
          )}
        </div>

        <button onClick={onClose} className="w-full py-3 bg-slate-900 text-white rounded-2xl text-xs font-bold">확인</button>
      </div>
    </div>
  );
};
