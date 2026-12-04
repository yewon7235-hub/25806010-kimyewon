import React from 'react';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onLoginSuccess: (provider: string) => void;
}

export const LoginModal: React.FC<Props> = ({ isOpen, onClose, onLoginSuccess }) => {
  if (!isOpen) return null;
  const apiUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:4000';

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl p-6 w-full max-w-sm space-y-3">
        <div className="flex justify-between items-center">
          <h3 className="font-bold text-base">간편 로그인</h3>
          <button onClick={onClose}><i className="fa-solid fa-xmark" /></button>
        </div>
        <p className="text-xs text-slate-500">안전한 약상자 저장을 위해 로그인해 주세요.</p>
        <button
          onClick={() => window.location.assign(`${apiUrl}/api/auth/kakao`)}
          className="w-full py-3 rounded-2xl bg-[#FEE500] text-[#191919] font-bold text-sm"
        >
          카카오로 시작하기 (실제 OAuth)
        </button>
        <button
          onClick={() => onLoginSuccess('테스트')}
          className="w-full py-3 rounded-2xl bg-slate-900 text-white font-bold text-sm"
        >
          개발용 1초 테스트 로그인
        </button>
      </div>
    </div>
  );
};
