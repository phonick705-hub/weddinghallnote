import React from 'react';
import { X, CheckCircle2, Share2, Smartphone, Database, RefreshCw, KeyRound } from 'lucide-react';
import { User } from 'firebase/auth';

interface SetupGuideModalProps {
  isOpen: boolean;
  onClose: () => void;
  isCloudConnected: boolean;
  roomId: string;
  currentUser: User | null;
  onLoginGoogle: () => void;
  onManualSync: () => void;
  isSyncing: boolean;
}

export const SetupGuideModal: React.FC<SetupGuideModalProps> = ({
  isOpen,
  onClose,
  isCloudConnected,
  roomId,
  currentUser,
  onLoginGoogle,
  onManualSync,
  isSyncing,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-stone-900/40 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
      <div className="bg-white rounded-3xl border border-[#E7E2D9] max-w-xl w-full shadow-xl overflow-hidden my-6">
        {/* Header */}
        <div className="px-6 py-4 bg-[#FAF8F5] border-b border-[#E7E2D9] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-[#EAF1EC] text-[#284232] flex items-center justify-center">
              <Database className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-stone-900">모바일 ↔ PC 동기화 가이드</h2>
              <p className="text-xs text-stone-500">모바일에서 추가한 웨딩홀을 PC에서 바로 보는 방법</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-stone-400 hover:text-stone-700 hover:bg-[#F2EFE8] rounded-xl transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-6 space-y-5 max-h-[75vh] overflow-y-auto custom-scrollbar text-sm text-stone-700">
          {/* Quick Action: Sync Now Box */}
          <div className="p-4 bg-[#FAF8F5] rounded-2xl border border-[#E7E2D9] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <span className="text-xs font-bold text-stone-800 flex items-center gap-1.5">
                <RefreshCw className="w-3.5 h-3.5 text-[#4A6B53]" />
                로컬 데이터 즉시 클라우드 업로드
              </span>
              <p className="text-[11px] text-stone-500 mt-0.5">
                모바일에서 작성했던 웨딩홀을 클라우드(Firestore)로 즉시 전송합니다.
              </p>
            </div>
            <button
              onClick={onManualSync}
              disabled={isSyncing}
              className="px-3.5 py-2 bg-[#4A6B53] hover:bg-[#3B5643] text-white text-xs font-semibold rounded-xl shadow-xs transition-colors whitespace-nowrap self-start sm:self-auto"
            >
              {isSyncing ? '동기화 진행 중...' : '지금 바로 동기화하기'}
            </button>
          </div>

          {/* Option 1: Google Account Link */}
          <div className="flex items-start gap-3.5">
            <div className="w-7 h-7 rounded-full bg-[#4A6B53] text-white flex items-center justify-center text-xs font-bold shrink-0 mt-0.5">
              1
            </div>
            <div className="space-y-1.5 flex-1">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-stone-900 text-sm flex items-center gap-1.5">
                  <KeyRound className="w-4 h-4 text-[#4A6B53]" />
                  <span>Google 계정으로 자동 연동 (가장 추천)</span>
                </h3>
              </div>
              <p className="text-xs text-stone-600 leading-relaxed">
                모바일과 PC에서 동일한 Google 계정으로 로그인하면, 별도의 링크나 방 코드를 입력할 필요 없이 <strong>내 계정에 연결된 동일한 웨딩홀 목록이 자동으로 열립니다.</strong>
              </p>
              {!currentUser ? (
                <button
                  onClick={onLoginGoogle}
                  className="mt-2 inline-flex items-center gap-2 px-3 py-1.5 bg-white border border-[#D9D3C7] rounded-xl text-xs font-semibold text-[#284232] hover:bg-[#FAF8F5] shadow-2xs transition-colors"
                >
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
                  <span>Google 계정 로그인하여 연동하기</span>
                </button>
              ) : (
                <div className="mt-1 flex items-center gap-1.5 text-xs text-emerald-700 bg-[#EAF1EC] px-2.5 py-1 rounded-lg w-fit">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>현재 <strong>{currentUser.email}</strong> 계정으로 연동 중입니다.</span>
                </div>
              )}
            </div>
          </div>

          {/* Option 2: Room Link Sharing */}
          <div className="flex items-start gap-3.5">
            <div className="w-7 h-7 rounded-full bg-[#4A6B53] text-white flex items-center justify-center text-xs font-bold shrink-0 mt-0.5">
              2
            </div>
            <div className="space-y-1.5 flex-1">
              <div className="flex items-center gap-2">
                <Share2 className="w-4 h-4 text-[#4A6B53]" />
                <h3 className="font-bold text-stone-900 text-sm">
                  동일한 방 코드(URL)로 접속하기
                </h3>
              </div>
              <p className="text-xs text-stone-600 leading-relaxed">
                로그인 없이 이용하실 경우, 모바일에서 사용 중인 방 코드(<span className="font-mono font-bold text-[#4A6B53]">{roomId}</span>)와 PC의 방 코드가 같아야 합니다.
              </p>
              <div className="p-3 bg-[#FAF8F5] rounded-xl border border-[#E7E2D9] text-xs space-y-1">
                <p className="font-medium text-stone-800">
                  모바일 화면 상단의 <strong>[링크 공유]</strong> 버튼을 누른 후, 카카오톡 '나에게 보내기' 등으로 PC에 링크를 전달하여 열어주세요.
                </p>
                <p className="text-stone-500 font-mono text-[11px] break-all">
                  예: {window.location.origin}/?room={roomId}
                </p>
              </div>
            </div>
          </div>

          {/* Option 3: Status Check */}
          <div className="flex items-start gap-3.5">
            <div className="w-7 h-7 rounded-full bg-[#4A6B53] text-white flex items-center justify-center text-xs font-bold shrink-0 mt-0.5">
              3
            </div>
            <div className="space-y-1.5 flex-1">
              <div className="flex items-center gap-2">
                <Database className="w-4 h-4 text-[#4A6B53]" />
                <h3 className="font-bold text-stone-900 text-sm">
                  실시간 Firestore 클라우드 상태
                </h3>
              </div>
              <div
                className={`p-3 rounded-xl border text-xs flex items-center gap-2.5 ${
                  isCloudConnected
                    ? 'bg-[#EAF1EC] text-[#284232] border-[#CDE0D2]'
                    : 'bg-amber-50 text-amber-800 border-amber-200'
                }`}
              >
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>
                  {isCloudConnected
                    ? 'Firebase Firestore 데이터베이스와 실시간 양방향 동기화 중입니다.'
                    : '현재 오프라인 로컬 캐시 모드입니다. 네트워크가 연결되면 자동으로 업로드됩니다.'}
                </span>
              </div>
            </div>
          </div>

          {/* Option 4: Mobile Home Screen Tip */}
          <div className="flex items-start gap-3.5">
            <div className="w-7 h-7 rounded-full bg-[#4A6B53] text-white flex items-center justify-center text-xs font-bold shrink-0 mt-0.5">
              4
            </div>
            <div className="space-y-1.5 flex-1">
              <div className="flex items-center gap-2">
                <Smartphone className="w-4 h-4 text-[#4A6B53]" />
                <h3 className="font-bold text-stone-900 text-sm">
                  모바일 투어 팁 (홈 화면에 추가)
                </h3>
              </div>
              <p className="text-xs text-stone-600 leading-relaxed">
                모바일 사파리/크롬 브라우저에서 <span className="font-semibold text-stone-900">[홈 화면에 추가]</span>를 해두시면 투어 당일 홀에 도착하자마자 원터치로 앱처럼 열어 상담 메모를 기록할 수 있습니다.
              </p>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 bg-[#FAF8F5] border-t border-[#E7E2D9] flex justify-end">
          <button
            onClick={onClose}
            className="px-5 py-2 text-xs sm:text-sm font-semibold text-white bg-[#4A6B53] hover:bg-[#3B5643] rounded-xl transition-colors"
          >
            확인 및 닫기
          </button>
        </div>
      </div>
    </div>
  );
};
