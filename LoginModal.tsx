import React, { useState } from 'react';
import { authApi } from '../api/client';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onLoginSuccess: (provider: string) => void;
}

export const LoginModal: React.FC<Props> = ({ isOpen, onClose, onLoginSuccess }) => {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [nickname, setNickname] = useState('');
  const [loading, setLoading] = useState(false);
  const [errMsg, setErrMsg] = useState('');

  if (!isOpen) return null;
  const apiUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:4000';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrMsg('');
    try {
      if (mode === 'register') {
        await authApi.register(email, password, nickname);
        onLoginSuccess('이메일 회원가입');
      } else {
        await authApi.login(email, password);
        onLoginSuccess('이메일');
      }
    } catch (err: any) {
      setErrMsg(err?.message || '인증에 실패했습니다.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl p-6 w-full max-w-sm space-y-4 shadow-2xl animate-slide-up">
        <div className="flex justify-between items-center">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-xl bg-emerald-500 text-white flex items-center justify-center text-xs">
              <i className="fa-solid fa-kit-medical" />
            </div>
            <h3 className="font-bold text-base text-slate-900">우리집 약상자 {mode === 'login' ? '로그인' : '회원가입'}</h3>
          </div>
          <button onClick={onClose} className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-500">
            <i className="fa-solid fa-xmark" />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-1 bg-slate-100 p-1 rounded-xl text-xs font-bold">
          <button onClick={() => { setMode('login'); setErrMsg(''); }} className={`py-2 rounded-lg ${mode === 'login' ? 'bg-white shadow-sm text-slate-900' : 'text-slate-500'}`}>로그인</button>
          <button onClick={() => { setMode('register'); setErrMsg(''); }} className={`py-2 rounded-lg ${mode === 'register' ? 'bg-white shadow-sm text-slate-900' : 'text-slate-500'}`}>회원가입</button>
        </div>

        {errMsg && <div className="p-2.5 rounded-xl bg-rose-50 text-rose-600 text-xs font-medium">{errMsg}</div>}

        <form onSubmit={handleSubmit} className="space-y-2.5 text-xs">
          {mode === 'register' && (
            <input required value={nickname} onChange={(e) => setNickname(e.target.value)} placeholder="닉네임 (예: 김예원)" className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200" />
          )}
          <input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="이메일 주소" className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200" />
          <input required type="password" minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="비밀번호 (6자 이상)" className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200" />
          <button type="submit" disabled={loading} className="w-full py-3 rounded-2xl bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-sm transition">
            {loading ? '처리 중...' : mode === 'login' ? '이메일로 로그인' : '가입하고 250P 받기'}
          </button>
        </form>

        <div className="relative flex items-center py-1">
          <div className="flex-grow border-t border-slate-200" />
          <span className="shrink mx-2 text-[11px] text-slate-400">또는</span>
          <div className="flex-grow border-t border-slate-200" />
        </div>

        <div className="space-y-2">
          <button
            onClick={() => window.location.assign(`${apiUrl}/api/auth/kakao`)}
            className="w-full py-2.5 rounded-2xl bg-[#FEE500] text-[#191919] font-bold text-xs flex items-center justify-center gap-1.5"
          >
            <i className="fa-solid fa-comment" /> 카카오로 1초 시작
          </button>
          <button
            onClick={() => onLoginSuccess('테스트')}
            className="w-full py-2.5 rounded-2xl bg-slate-100 text-slate-600 font-semibold text-xs"
          >
            빠른 체험용 로그인 (비회원)
          </button>
        </div>
      </div>
    </div>
  );
};
