import React, { useState } from 'react';
import { Copy, Check, Users, Sparkles, HelpCircle, Plus, RefreshCw, LogOut, ShieldCheck } from 'lucide-react';
import { User } from 'firebase/auth';

interface TopNavProps {
  roomId: string;
  isCloudConnected: boolean;
  currentUser: User | null;
  isAdmin?: boolean;
  onLoginGoogle: () => void;
  onLogoutGoogle: () => void;
  onOpenAddModal: () => void;
  onOpenRoomModal: () => void;
  onOpenGuideModal: () => void;
  onOpenAdminModal?: () => void;
  onManualSync: () => void;
  isSyncing: boolean;
}

export const TopNav: React.FC<TopNavProps> = ({
  roomId,
  isCloudConnected,
  currentUser,
  isAdmin,
  onLoginGoogle,
  onLogoutGoogle,
  onOpenAddModal,
  onOpenRoomModal,
  onOpenGuideModal,
  onOpenAdminModal,
  onManualSync,
  isSyncing,
}) => {
  const [copied, setCopied] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);

  const handleCopyLink = () => {
    const url = new URL(window.location.href);
    url.searchParams.set('room', roomId);
    navigator.clipboard.writeText(url.toString());
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <header className="sticky top-0 z-30 bg-[#FAF8F5]/95 backdrop-blur-md border-b border-[#E7E2D9]">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-13 sm:h-16 flex items-center justify-between gap-2 sm:gap-3">
        {/* Zone 1: Single text element wordmark */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0 min-w-0">
          <div className="w-7 h-7 sm:w-9 sm:h-9 rounded-lg sm:rounded-xl bg-[#4A6B53] text-white flex items-center justify-center shadow-xs shrink-0">
            <Sparkles className="w-4 h-4 sm:w-5 sm:h-5 text-[#EAF1EC]" />
          </div>
          <span className="text-sm sm:text-lg font-bold tracking-tight text-[#284232] whitespace-nowrap">
            웨딩홀 견적 비교
          </span>
        </div>

        {/* Zone 2: Room Code Badge & Collaborative Sharing */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <div className="flex items-center gap-1 sm:gap-1.5 px-2 sm:px-3 py-1 sm:py-1.5 bg-[#F0EDE6] hover:bg-[#EAE5DC] rounded-lg border border-[#E0DCD3] transition-colors text-[11px] sm:text-sm">
            <Users className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-[#4A6B53] shrink-0" />
            <span className="text-stone-500 hidden sm:inline">방 코드:</span>
            <button
              onClick={onOpenRoomModal}
              title="방 코드 변경하기"
              className="font-mono font-bold text-[#284232] hover:underline whitespace-nowrap"
            >
              {roomId}
            </button>
            <div className="w-px h-3 sm:h-3.5 bg-stone-300 mx-0.5 sm:mx-1" />
            <button
              onClick={handleCopyLink}
              title="공유 링크 복사"
              className="flex items-center gap-1 text-[#4A6B53] font-medium hover:text-[#284232] transition-colors"
            >
              {copied ? (
                <>
                  <Check className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-emerald-600" />
                  <span className="text-xs text-emerald-600 hidden sm:inline">복사됨</span>
                </>
              ) : (
                <>
                  <Copy className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                  <span className="text-xs hidden sm:inline">링크 공유</span>
                </>
              )}
            </button>
          </div>

          {/* Sync indicator with one-click manual sync trigger */}
          <button
            onClick={onManualSync}
            disabled={isSyncing}
            className={`hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 text-xs rounded-lg border transition-colors ${
              isCloudConnected
                ? 'bg-[#EAF1EC] text-[#284232] border-[#CDE0D2] hover:bg-[#DCEAE0]'
                : 'bg-amber-50 text-amber-800 border-amber-200 hover:bg-amber-100'
            }`}
            title="클릭 시 로컬 데이터를 클라우드에 즉시 동기화합니다"
          >
            <RefreshCw className={`w-3 h-3 ${isSyncing ? 'animate-spin text-[#4A6B53]' : ''}`} />
            <span>{isSyncing ? '동기화 중...' : '클라우드 동기화'}</span>
          </button>
        </div>

        {/* Zone 3: Google Account & Actions */}
        <div className="flex items-center gap-1 sm:gap-2 shrink-0">
          {/* Google Login / Account Status */}
          {currentUser ? (
            <div className="relative">
              <button
                onClick={() => setShowUserMenu(!showUserMenu)}
                className="flex items-center gap-1.5 p-1 sm:px-2.5 sm:py-1 bg-white hover:bg-[#F2EFE8] border border-[#D9D3C7] rounded-xl text-xs transition-colors"
                title={`${currentUser.email} (연동됨)`}
              >
                {currentUser.photoURL ? (
                  <img
                    src={currentUser.photoURL}
                    alt={currentUser.displayName || 'Google User'}
                    className="w-5 h-5 rounded-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <div className="w-5 h-5 rounded-full bg-[#4A6B53] text-white flex items-center justify-center font-bold text-[10px]">
                    {(currentUser.displayName || currentUser.email || 'G')[0].toUpperCase()}
                  </div>
                )}
                <span className="hidden md:inline font-medium text-stone-700 max-w-[100px] truncate">
                  {currentUser.displayName || currentUser.email?.split('@')[0]}
                </span>
              </button>

              {/* User Dropdown */}
              {showUserMenu && (
                <div className="absolute right-0 mt-2 w-56 bg-white border border-[#E7E2D9] rounded-2xl shadow-xl py-2 z-50 animate-fade-in text-xs">
                  <div className="px-3 py-2 border-b border-[#F4F1EA]">
                    <p className="font-semibold text-stone-900 truncate">
                      {currentUser.displayName || 'Google 사용자'}
                    </p>
                    <p className="text-stone-500 text-[11px] truncate">{currentUser.email}</p>
                    <span className="inline-block mt-1 px-1.5 py-0.5 bg-[#EAF1EC] text-[#284232] rounded text-[10px] font-medium">
                      모든 기기 자동 동기화 활성화됨
                    </span>
                  </div>
                  <button
                    onClick={() => {
                      setShowUserMenu(false);
                      onLogoutGoogle();
                    }}
                    className="w-full text-left px-3 py-2 hover:bg-stone-50 text-stone-700 flex items-center gap-2"
                  >
                    <LogOut className="w-3.5 h-3.5 text-stone-400" />
                    <span>로그아웃</span>
                  </button>
                </div>
              )}
            </div>
          ) : (
            <button
              onClick={onLoginGoogle}
              className="flex items-center gap-1.5 p-1.5 sm:px-3 sm:py-2 bg-white hover:bg-[#F4F1EA] text-[#284232] border border-[#D9D3C7] rounded-lg sm:rounded-xl text-xs font-semibold shadow-2xs transition-colors whitespace-nowrap"
              title="Google 계정으로 로그인하여 모바일과 PC를 자동 동기화하세요"
            >
              {/* Google G icon */}
              <svg className="w-3.5 h-3.5" viewBox="0 0 24 24">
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
              <span className="hidden sm:inline">Google 연동</span>
            </button>
          )}

          {isAdmin && onOpenAdminModal && (
            <button
              onClick={onOpenAdminModal}
              className="flex items-center gap-1.5 p-1.5 sm:px-2.5 sm:py-2 text-xs font-semibold text-[#284232] bg-[#EAF1EC] hover:bg-[#DCE8DF] border border-[#BDD3C2] rounded-lg sm:rounded-xl transition-colors whitespace-nowrap shrink-0"
              title="관리자 방 코드 발급 및 관리"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-[#4A6B53]" />
              <span className="hidden sm:inline">코드 발급</span>
            </button>
          )}

          <button
            onClick={onOpenGuideModal}
            className="hidden sm:inline-flex p-2 text-stone-600 hover:text-stone-900 hover:bg-[#F0EDE6] rounded-xl transition-colors"
            title="동기화 및 사용 안내"
            aria-label="설정 안내"
          >
            <HelpCircle className="w-5 h-5" />
          </button>

          <button
            onClick={onOpenAddModal}
            className="flex items-center gap-1 sm:gap-1.5 px-2.5 py-1.5 sm:px-3.5 sm:py-2 text-xs sm:text-sm font-semibold text-white bg-[#4A6B53] hover:bg-[#3B5643] active:scale-[0.98] rounded-lg sm:rounded-xl shadow-xs transition-all whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            <span className="sm:hidden">추가</span>
            <span className="hidden sm:inline">웨딩홀 추가</span>
          </button>
        </div>
      </div>
    </header>
  );
};
