import React, { useState } from 'react';
import { User } from 'firebase/auth';
import {
  ArrowRight,
  Info,
  KeyRound,
  LogOut,
  RefreshCw,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { isAdminUser } from '../types/wedding';

interface RoomEntryViewProps {
  currentUser: User | null;
  onEnterRoom: (roomCode: string) => Promise<{ ok: boolean; error?: string }>;
  onLoginGoogle: (preferredRoomCode?: string) => Promise<void>;
  onLogoutGoogle: () => Promise<void>;
  onOpenAdminManager: () => void;
}

const VALID_ROOM_CODE_REGEX = /^[a-zA-Z0-9_-]+$/;

export const RoomEntryView: React.FC<RoomEntryViewProps> = ({
  currentUser,
  onEnterRoom,
  onLoginGoogle,
  onLogoutGoogle,
  onOpenAdminManager,
}) => {
  const [roomInput, setRoomInput] = useState('');
  const [inputError, setInputError] = useState<string | null>(null);
  const [isChecking, setIsChecking] = useState(false);
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  const isAdmin = isAdminUser(currentUser);

  const handleRoomSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = roomInput.trim().toUpperCase();
    if (!cleaned) {
      setInputError('방 코드를 입력해 주세요.');
      return;
    }
    if (!VALID_ROOM_CODE_REGEX.test(cleaned)) {
      setInputError('영문, 숫자, 하이픈(-), 밑줄(_)만 입력할 수 있습니다.');
      return;
    }

    setIsChecking(true);
    setInputError(null);
    try {
      const res = await onEnterRoom(cleaned);
      if (!res.ok) {
        setInputError(
          res.error || '유효하지 않은 방 코드입니다. 관리자에게 발급받은 정확한 코드를 입력해 주세요.'
        );
      }
    } finally {
      setIsChecking(false);
    }
  };

  const handleGoogleClick = async () => {
    setIsLoggingIn(true);
    setInputError(null);
    try {
      const cleaned = roomInput.trim().toUpperCase();
      const preferred =
        cleaned && VALID_ROOM_CODE_REGEX.test(cleaned) ? cleaned : undefined;
      await onLoginGoogle(preferred);
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleEnterSample = async () => {
    setIsChecking(true);
    setInputError(null);
    try {
      await onEnterRoom('SAMPLE');
    } finally {
      setIsChecking(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF8F5] text-stone-800 flex flex-col justify-center items-center px-4 py-10 font-sans">
      <div className="w-full max-w-md space-y-6">
        {/* Brand Header */}
        <div className="text-center space-y-2">
          <div className="w-12 h-12 rounded-2xl bg-[#4A6B53] text-white flex items-center justify-center mx-auto shadow-xs">
            <Sparkles className="w-6 h-6 text-[#EAF1EC]" />
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#284232]">
            웨딩홀 견적 비교
          </h1>
          <p className="text-sm text-stone-500">
            보증인원별 실시간 견적 계산과 둘만의 웨딩홀 비교를 시작해보세요.
          </p>
        </div>

        {/* Main Entry Card */}
        <div className="bg-white rounded-3xl border border-[#E7E2D9] p-6 sm:p-7 shadow-xs space-y-6">
          {/* 1. Room Code Input Form */}
          <form onSubmit={handleRoomSubmit} className="space-y-3">
            <div className="flex items-center justify-between">
              <label
                htmlFor="entry-room-code"
                className="text-sm font-bold text-stone-900 flex items-center gap-1.5"
              >
                <KeyRound className="w-4 h-4 text-[#4A6B53]" />
                <span>방 코드로 입장하기</span>
              </label>
            </div>

            <div className="flex items-stretch gap-2">
              <input
                id="entry-room-code"
                type="text"
                value={roomInput}
                onChange={(e) => {
                  setRoomInput(e.target.value.toUpperCase());
                  if (inputError) setInputError(null);
                }}
                placeholder="발급받은 방 코드 입력"
                maxLength={32}
                autoComplete="off"
                className={`flex-1 min-w-0 px-3.5 py-2.5 bg-[#FAF8F5] border rounded-xl text-sm font-mono font-semibold tracking-wider uppercase text-stone-900 placeholder:font-sans placeholder:font-normal placeholder:tracking-normal placeholder:text-stone-400 focus:outline-hidden focus:ring-2 transition-all ${
                  inputError
                    ? 'border-rose-400 focus:ring-rose-500'
                    : 'border-[#D9D3C7] focus:ring-[#4A6B53] focus:border-transparent'
                }`}
              />
              <button
                type="submit"
                disabled={isChecking}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 bg-[#4A6B53] hover:bg-[#3B5643] active:scale-[0.98] text-white text-sm font-semibold rounded-xl shadow-xs transition-all whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
              >
                {isChecking ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>확인 중</span>
                  </>
                ) : (
                  <>
                    <span>입장하기</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </div>

            {inputError && (
              <p className="text-xs text-rose-600 font-medium leading-relaxed">
                {inputError}
              </p>
            )}
          </form>

          {/* 2. Google Login Recommendation & Action / Admin Panel */}
          {!currentUser ? (
            <div className="bg-[#FAF8F5] border border-[#E5E0D5] rounded-2xl p-4 space-y-3.5">
              <div className="flex items-start gap-2.5">
                <Info className="w-4 h-4 text-[#4A6B53] shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <p className="text-xs font-bold text-stone-800">
                    Google 로그인으로 안전하게 보관하세요
                  </p>
                  <p className="text-xs text-stone-600 leading-relaxed">
                    방 코드로만 진행할 시 브라우저 초기화나 기기 변경 시 내용 유지가 어려울 수 있으니,{' '}
                    <span className="font-semibold text-[#284232]">
                      최대한 Google 로그인으로 진행해 주세요.
                    </span>
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={handleGoogleClick}
                disabled={isLoggingIn}
                className="w-full inline-flex items-center justify-center gap-2.5 px-4 py-2.5 bg-white hover:bg-[#F4F1EA] active:scale-[0.99] text-[#284232] border border-[#D9D3C7] rounded-xl text-sm font-semibold shadow-2xs transition-all cursor-pointer disabled:opacity-60 whitespace-nowrap"
              >
                <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#4285F4"
                    d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.8-2.4 3.66v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.15z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.26v3.15C3.27 21.36 7.33 24 12 24z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.26C.46 8.16 0 9.94 0 12s.46 3.84 1.26 5.42l4.02-3.15z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.33 0 3.27 2.64 1.26 6.58l4.02 3.15c.95-2.83 3.6-4.98 6.72-4.98z"
                  />
                </svg>
                <span>{isLoggingIn ? 'Google 연결 중...' : 'Google 로그인으로 진행하기'}</span>
              </button>
            </div>
          ) : (
            <div className="bg-[#FAF8F5] border border-[#E5E0D5] rounded-2xl p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-xs font-bold text-[#284232] truncate">
                    {currentUser.displayName || currentUser.email}
                  </p>
                  <p className="text-[11px] text-stone-500 truncate">
                    {isAdmin ? '관리자 계정 로그인됨' : 'Google 계정 연결됨'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onLogoutGoogle}
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium text-stone-600 hover:text-stone-900 bg-white border border-[#D9D3C7] rounded-lg transition-colors cursor-pointer shrink-0"
                >
                  <LogOut className="w-3 h-3" />
                  <span>로그아웃</span>
                </button>
              </div>

              {isAdmin ? (
                <button
                  type="button"
                  onClick={onOpenAdminManager}
                  className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 bg-[#EAF1EC] hover:bg-[#DCE8DF] text-[#284232] border border-[#BDD3C2] rounded-xl text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
                >
                  <ShieldCheck className="w-4 h-4 text-[#4A6B53]" />
                  <span>관리자 방 코드 발급 · 관리 열기</span>
                </button>
              ) : (
                <p className="text-xs text-stone-600 leading-relaxed">
                  위 입력창에 관리자에게 발급받은 방 코드를 입력해 입장하면, 내 Google 계정에 해당 방이 자동으로 저장됩니다.
                </p>
              )}
            </div>
          )}

          {/* 3. First-time user guidance */}
          <div className="pt-5 border-t border-[#E7E2D9] space-y-2">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-bold text-stone-800">처음 오셨나요?</p>
              <button
                type="button"
                onClick={handleEnterSample}
                disabled={isChecking}
                className="text-xs font-semibold text-[#4A6B53] hover:text-[#284232] underline underline-offset-2 cursor-pointer whitespace-nowrap"
              >
                샘플 방 둘러보기 (sample)
              </button>
            </div>
            <p className="text-xs text-stone-500 leading-relaxed">
              방 코드가 없다면 관리자에게 방 코드를 발급받은 뒤 위 입력창에 입력해 입장해 주세요. 미리 체험해 보시려면 코드에 <span className="font-mono font-semibold text-[#284232]">sample</span>을 입력해 주세요.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
