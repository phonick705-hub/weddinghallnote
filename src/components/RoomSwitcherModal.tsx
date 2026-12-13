import React, { useState } from 'react';
import { X, Users, Copy, Check, ArrowRight, RefreshCw } from 'lucide-react';

interface RoomSwitcherModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentRoomId: string;
  onSwitchRoom: (newRoomId: string) => Promise<{ ok: boolean; error?: string }>;
  onExitToEntry?: () => void;
}

export const RoomSwitcherModal: React.FC<RoomSwitcherModalProps> = ({
  isOpen,
  onClose,
  currentRoomId,
  onSwitchRoom,
  onExitToEntry,
}) => {
  const [inputCode, setInputCode] = useState(currentRoomId);
  const [copied, setCopied] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isChecking, setIsChecking] = useState(false);

  if (!isOpen) return null;

  const handleCopy = () => {
    const url = new URL(window.location.href);
    url.searchParams.set('room', currentRoomId);
    navigator.clipboard.writeText(url.toString());
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = inputCode.trim().toUpperCase();
    if (!clean) {
      setErrorMsg('방 코드를 입력해 주세요.');
      return;
    }
    if (clean === currentRoomId) {
      onClose();
      return;
    }
    setIsChecking(true);
    setErrorMsg(null);
    try {
      const res = await onSwitchRoom(clean);
      if (res.ok) {
        onClose();
      } else {
        setErrorMsg(res.error || '유효하지 않은 방 코드입니다.');
      }
    } finally {
      setIsChecking(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-stone-900/40 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl border border-[#E7E2D9] max-w-md w-full shadow-xl overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 bg-[#FAF8F5] border-b border-[#E7E2D9] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Users className="w-5 h-5 text-[#4A6B53]" />
            <h2 className="text-base font-bold text-stone-900">둘만의 공유 방 관리</h2>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-stone-400 hover:text-stone-700 hover:bg-[#F2EFE8] rounded-xl transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-5">
          {/* Current Room Banner */}
          <div className="p-4 bg-[#FAF8F5] rounded-2xl border border-[#E7E2D9] space-y-2">
            <div className="flex items-center justify-between text-xs text-stone-500">
              <span>현재 접속 중인 방</span>
              <span className="text-emerald-700 font-medium">실시간 동기화 중</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-2xl font-mono font-bold text-[#284232]">
                {currentRoomId}
              </span>
              <button
                onClick={handleCopy}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-white hover:bg-[#F2EFE8] border border-[#D9D3C7] rounded-xl text-xs font-semibold text-[#4A6B53] shadow-2xs transition-colors"
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                    <span>링크 복사됨</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>초대 링크 복사</span>
                  </>
                )}
              </button>
            </div>
            <p className="text-[11px] text-stone-500 leading-relaxed">
              위 링크를 예비 신랑·신부에게 카카오톡 등으로 보내면, 서로 다른 스마트폰이나 PC에서 같은 데이터를 동시에 보고 수정할 수 있습니다.
            </p>
          </div>

          {/* Switch Room Form */}
          <form onSubmit={handleSubmit} className="space-y-3">
            <label className="text-xs font-semibold text-stone-700 block">
              발급받은 다른 방 코드로 이동하기
            </label>
            <input
              type="text"
              value={inputCode}
              onChange={(e) => {
                setInputCode(e.target.value.toUpperCase());
                if (errorMsg) setErrorMsg(null);
              }}
              placeholder="방 코드 입력"
              maxLength={32}
              className="w-full px-3.5 py-2.5 bg-[#FAF8F5] border border-[#D9D3C7] rounded-xl text-sm font-mono font-bold tracking-wide focus:outline-hidden focus:ring-2 focus:ring-[#4A6B53] focus:border-transparent uppercase"
            />
            {errorMsg && (
              <p className="text-xs text-rose-600 font-medium">{errorMsg}</p>
            )}

            <div className="flex items-center justify-between gap-2 pt-2">
              {onExitToEntry ? (
                <button
                  type="button"
                  onClick={() => {
                    onExitToEntry();
                    onClose();
                  }}
                  className="text-xs font-medium text-stone-500 hover:text-stone-800 underline underline-offset-2 transition-colors"
                >
                  처음 화면으로
                </button>
              ) : (
                <span />
              )}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 text-xs font-semibold text-stone-600 hover:text-stone-900 bg-stone-100 rounded-xl transition-colors"
                >
                  취소
                </button>
                <button
                  type="submit"
                  disabled={isChecking}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#4A6B53] hover:bg-[#3B5643] rounded-xl shadow-xs transition-colors disabled:opacity-60"
                >
                  {isChecking ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      <span>확인 중</span>
                    </>
                  ) : (
                    <>
                      <span>방으로 이동</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </>
                  )}
                </button>
              </div>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};
