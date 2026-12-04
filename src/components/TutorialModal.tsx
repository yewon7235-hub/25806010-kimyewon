import React from 'react';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onStartScan: () => void;
}

export const TutorialModal: React.FC<Props> = ({ isOpen, onClose, onStartScan }) => {
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl p-6 w-full max-w-sm space-y-4">
        <h3 className="font-bold text-lg">우리집 약상자 사용 가이드</h3>
        <ul className="text-xs text-slate-600 space-y-2">
          <li>1. 약 봉투를 사진 찍으면 AI가 자동으로 등록합니다.</li>
          <li>2. 만료된 약을 수거함에 버리고 포인트로 비타민을 받으세요.</li>
        </ul>
        <div className="flex gap-2">
          <button onClick={onClose} className="flex-1 py-3 rounded-2xl bg-slate-100 text-xs font-bold">둘러보기</button>
          <button onClick={onStartScan} className="flex-1 py-3 rounded-2xl bg-emerald-500 text-white text-xs font-bold">약 스캔하기</button>
        </div>
      </div>
    </div>
  );
};
