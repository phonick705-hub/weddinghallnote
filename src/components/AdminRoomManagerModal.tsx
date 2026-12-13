import React, { useState, useEffect, useCallback } from 'react';
import {
  X,
  KeyRound,
  Plus,
  Copy,
  Check,
  Link2,
  Trash2,
  ArrowRight,
  RefreshCw,
  Search,
  ShieldCheck,
} from 'lucide-react';
import { RoomSettings } from '../types/wedding';
import {
  adminIssueRoomCode,
  adminListRooms,
  adminDeleteRoom,
} from '../services/firebase';

interface AdminRoomManagerModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentRoomId?: string;
  onEnterRoom: (roomCode: string) => void;
}

export const AdminRoomManagerModal: React.FC<AdminRoomManagerModalProps> = ({
  isOpen,
  onClose,
  currentRoomId,
  onEnterRoom,
}) => {
  const [rooms, setRooms] = useState<RoomSettings[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [customCode, setCustomCode] = useState('');
  const [roomLabel, setRoomLabel] = useState('');
  const [isIssuing, setIsIssuing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [justIssued, setJustIssued] = useState<RoomSettings | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');

  const loadRooms = useCallback(async () => {
    setIsLoading(true);
    setErrorMsg(null);
    try {
      const list = await adminListRooms();
      setRooms(list);
    } catch (err: any) {
      setErrorMsg(err?.message || '방 목록을 불러오는 중 오류가 발생했습니다.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isOpen) {
      setJustIssued(null);
      setErrorMsg(null);
      setConfirmDeleteId(null);
      loadRooms();
    }
  }, [isOpen, loadRooms]);

  if (!isOpen) return null;

  const handleGeneratePreview = () => {
    const code = 'WED-' + Math.floor(1000 + Math.random() * 9000);
    setCustomCode(code);
    setErrorMsg(null);
  };

  const handleIssueSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsIssuing(true);
    setErrorMsg(null);
    try {
      const created = await adminIssueRoomCode({
        customCode: customCode.trim() || undefined,
        name: roomLabel.trim() || undefined,
      });
      setJustIssued(created);
      setCustomCode('');
      setRoomLabel('');
      setRooms((prev) => [created, ...prev.filter((r) => r.id !== created.id)]);
    } catch (err: any) {
      setErrorMsg(err?.message || '방 코드 발급 중 오류가 발생했습니다.');
    } finally {
      setIsIssuing(false);
    }
  };

  const handleCopyCode = (code: string) => {
    navigator.clipboard.writeText(code);
    setCopiedKey(`code-${code}`);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const handleCopyInviteLink = (code: string) => {
    const url = new URL(window.location.href);
    url.searchParams.set('room', code);
    navigator.clipboard.writeText(url.toString());
    setCopiedKey(`link-${code}`);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const handleDeleteRoom = async (roomId: string) => {
    try {
      await adminDeleteRoom(roomId);
      setRooms((prev) => prev.filter((r) => r.id !== roomId));
      if (justIssued?.id === roomId) setJustIssued(null);
      setConfirmDeleteId(null);
    } catch (err: any) {
      setErrorMsg(err?.message || '방 삭제 중 오류가 발생했습니다.');
    }
  };

  const formatCreatedDate = (ts?: number) => {
    if (!ts) return '-';
    const d = new Date(ts);
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    return `${yyyy}.${mm}.${dd}`;
  };

  const filteredRooms = rooms.filter((r) => {
    if (!searchTerm.trim()) return true;
    const q = searchTerm.trim().toLowerCase();
    return (
      r.id.toLowerCase().includes(q) ||
      (r.name && r.name.toLowerCase().includes(q))
    );
  });

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-stone-900/45 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
      <div className="bg-white rounded-3xl border border-[#E7E2D9] max-w-xl w-full shadow-xl overflow-hidden my-6">
        {/* Header */}
        <div className="px-6 py-4 bg-[#FAF8F5] border-b border-[#E7E2D9] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-[#EAF1EC] text-[#284232] flex items-center justify-center">
              <ShieldCheck className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-stone-900">관리자 방 코드 발급 · 관리</h2>
              <p className="text-xs text-stone-500">
                발급된 방 코드만 유효한 방으로 입장할 수 있습니다.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-stone-400 hover:text-stone-700 hover:bg-[#F2EFE8] rounded-xl transition-colors"
            aria-label="닫기"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-5 max-h-[78vh] overflow-y-auto custom-scrollbar">
          {/* Issue New Room Form */}
          <form onSubmit={handleIssueSubmit} className="bg-[#FAF8F5] border border-[#E7E2D9] rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-stone-800 flex items-center gap-1.5">
                <KeyRound className="w-3.5 h-3.5 text-[#4A6B53]" />
                <span>새 방 코드 발급하기</span>
              </span>
              <button
                type="button"
                onClick={handleGeneratePreview}
                className="text-[11px] font-semibold text-[#4A6B53] hover:text-[#284232] hover:underline cursor-pointer"
              >
                랜덤 코드 채우기
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <input
                type="text"
                value={customCode}
                onChange={(e) => {
                  setCustomCode(e.target.value.toUpperCase());
                  if (errorMsg) setErrorMsg(null);
                }}
                placeholder="코드 지정 (비우면 자동 생성)"
                maxLength={32}
                className="px-3 py-2 bg-white border border-[#D9D3C7] rounded-xl text-xs sm:text-sm font-mono font-semibold uppercase placeholder:font-sans placeholder:font-normal placeholder:text-stone-400 focus:outline-hidden focus:ring-2 focus:ring-[#4A6B53]"
              />
              <input
                type="text"
                value={roomLabel}
                onChange={(e) => setRoomLabel(e.target.value)}
                placeholder="사용자 메모 (예: 김철수♥이영희)"
                maxLength={80}
                className="px-3 py-2 bg-white border border-[#D9D3C7] rounded-xl text-xs sm:text-sm placeholder:text-stone-400 focus:outline-hidden focus:ring-2 focus:ring-[#4A6B53]"
              />
            </div>

            {errorMsg && (
              <p className="text-xs text-rose-600 font-medium">{errorMsg}</p>
            )}

            <button
              type="submit"
              disabled={isIssuing}
              className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 bg-[#4A6B53] hover:bg-[#3B5643] text-white text-xs sm:text-sm font-semibold rounded-xl shadow-xs transition-colors cursor-pointer disabled:opacity-60"
            >
              {isIssuing ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>발급 중...</span>
                </>
              ) : (
                <>
                  <Plus className="w-4 h-4" />
                  <span>방 코드 발급하기</span>
                </>
              )}
            </button>
          </form>

          {/* Just Issued Banner */}
          {justIssued && (
            <div className="bg-[#EAF1EC] border border-[#BDD3C2] rounded-2xl p-4 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <span className="text-[11px] font-semibold text-[#3B5643] block">
                    새 방 코드가 발급되었습니다
                  </span>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="text-lg font-mono font-bold text-[#284232] tracking-wider">
                      {justIssued.id}
                    </span>
                    {justIssued.name && (
                      <span className="text-xs text-[#3B5643] font-medium">
                        · {justIssued.name}
                      </span>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleCopyCode(justIssued.id)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-white hover:bg-[#FAF8F5] border border-[#C6DEC9] rounded-lg text-xs font-semibold text-[#284232] cursor-pointer whitespace-nowrap"
                  >
                    {copiedKey === `code-${justIssued.id}` ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                        <span>복사됨</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5 text-[#4A6B53]" />
                        <span>코드</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleCopyInviteLink(justIssued.id)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-white hover:bg-[#FAF8F5] border border-[#C6DEC9] rounded-lg text-xs font-semibold text-[#284232] cursor-pointer whitespace-nowrap"
                  >
                    {copiedKey === `link-${justIssued.id}` ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                        <span>링크 복사됨</span>
                      </>
                    ) : (
                      <>
                        <Link2 className="w-3.5 h-3.5 text-[#4A6B53]" />
                        <span>초대 링크</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Issued Rooms List */}
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-bold text-stone-700">
                발급된 방 목록 ({rooms.length}개)
              </h3>
              <div className="flex items-center gap-2">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-stone-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="코드/메모 검색"
                    className="pl-7 pr-2.5 py-1 bg-[#FAF8F5] border border-[#D9D3C7] rounded-lg text-xs w-36 focus:outline-hidden focus:ring-2 focus:ring-[#4A6B53]"
                  />
                </div>
                <button
                  type="button"
                  onClick={loadRooms}
                  disabled={isLoading}
                  className="p-1.5 text-stone-500 hover:text-stone-800 hover:bg-[#F2EFE8] rounded-lg transition-colors"
                  title="목록 새로고침"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
                </button>
              </div>
            </div>

            {isLoading && rooms.length === 0 ? (
              <div className="py-8 text-center text-xs text-stone-400">
                방 목록을 불러오는 중입니다...
              </div>
            ) : filteredRooms.length === 0 ? (
              <div className="py-8 text-center text-xs text-stone-400 bg-[#FAF8F5] rounded-2xl border border-dashed border-[#E0DCD3]">
                {searchTerm
                  ? '검색 조건에 맞는 방 코드가 없습니다.'
                  : '아직 발급된 방 코드가 없습니다. 위에서 새 방 코드를 발급해보세요.'}
              </div>
            ) : (
              <div className="divide-y divide-[#F0ECE3] border border-[#E7E2D9] rounded-2xl overflow-hidden">
                {filteredRooms.map((room) => {
                  const isCurrent = currentRoomId === room.id;
                  const isConfirmingDelete = confirmDeleteId === room.id;
                  return (
                    <div
                      key={room.id}
                      className={`px-3.5 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 ${
                        isCurrent ? 'bg-[#F4F9F5]' : 'bg-white'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-bold text-sm text-[#284232] tracking-wide">
                            {room.id}
                          </span>
                          {isCurrent && (
                            <span className="text-[10px] font-semibold text-[#4A6B53]">
                              · 현재 접속 중
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-2 text-[11px] text-stone-500 mt-0.5">
                          <span className="truncate">
                            {room.name || '메모 없음'}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums shrink-0">
                            {formatCreatedDate(room.createdAt)}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0 flex-wrap">
                        <button
                          type="button"
                          onClick={() => handleCopyCode(room.id)}
                          className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-stone-700 bg-[#FAF8F5] hover:bg-[#F0ECE3] border border-[#E0DCD3] rounded-lg transition-colors cursor-pointer"
                          title="방 코드 복사"
                        >
                          {copiedKey === `code-${room.id}` ? (
                            <Check className="w-3 h-3 text-emerald-600" />
                          ) : (
                            <Copy className="w-3 h-3 text-stone-400" />
                          )}
                          <span>코드</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleCopyInviteLink(room.id)}
                          className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-stone-700 bg-[#FAF8F5] hover:bg-[#F0ECE3] border border-[#E0DCD3] rounded-lg transition-colors cursor-pointer"
                          title="초대 링크 복사"
                        >
                          {copiedKey === `link-${room.id}` ? (
                            <Check className="w-3 h-3 text-emerald-600" />
                          ) : (
                            <Link2 className="w-3 h-3 text-stone-400" />
                          )}
                          <span>링크</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onEnterRoom(room.id);
                            onClose();
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold text-white bg-[#4A6B53] hover:bg-[#3B5643] rounded-lg transition-colors cursor-pointer"
                        >
                          <span>입장</span>
                          <ArrowRight className="w-3 h-3" />
                        </button>

                        {isConfirmingDelete ? (
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => handleDeleteRoom(room.id)}
                              className="px-2 py-1 text-[11px] font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-lg transition-colors cursor-pointer"
                            >
                              삭제 확인
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="px-2 py-1 text-[11px] font-medium text-stone-600 bg-stone-100 hover:bg-stone-200 rounded-lg transition-colors cursor-pointer"
                            >
                              취소
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(room.id)}
                            className="p-1.5 text-stone-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                            title="방 코드 삭제"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
