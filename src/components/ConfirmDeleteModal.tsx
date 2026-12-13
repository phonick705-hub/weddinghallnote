import React, { useState } from 'react';
import { Trash2, X, Loader2 } from 'lucide-react';
import { WeddingHall } from '../types/wedding';

interface ConfirmDeleteModalProps {
  isOpen: boolean;
  hall: WeddingHall | null;
  onClose: () => void;
  onConfirm: (hall: WeddingHall) => void | Promise<void>;
}

export const ConfirmDeleteModal: React.FC<ConfirmDeleteModalProps> = ({
  isOpen,
  hall,
  onClose,
  onConfirm,
}) => {
  const [isDeleting, setIsDeleting] = useState(false);

  if (!isOpen || !hall) return null;

  const handleConfirm = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (isDeleting) return;
    setIsDeleting(true);
    try {
      await onConfirm(hall);
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-stone-900/40 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl border border-[#E7E2D9] max-w-sm w-full shadow-2xl overflow-hidden animate-fade-in">
        {/* Header */}
        <div className="px-5 py-4 bg-rose-50/70 border-b border-rose-100 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
              <Trash2 className="w-4 h-4" />
            </div>
            <h2 className="text-base font-bold text-stone-900">웨딩홀 삭제</h2>
          </div>
          <button
            onClick={onClose}
            disabled={isDeleting}
            className="p-1.5 text-stone-400 hover:text-stone-700 hover:bg-stone-100 rounded-xl transition-colors cursor-pointer disabled:opacity-50"
            aria-label="닫기"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-4">
          <div className="space-y-2">
            <p className="text-sm font-semibold text-stone-900">
              &lsquo;<span className="text-rose-600 font-bold">{hall.name}</span>&rsquo; 웨딩홀을 삭제하시겠습니까?
            </p>
            <p className="text-xs text-stone-500 leading-relaxed">
              삭제된 웨딩홀의 견적, 방문 일정, 메모 등 모든 정보가 목록에서 완전히 제거되며 복구할 수 없습니다.
            </p>
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={isDeleting}
              className="px-4 py-2 text-xs font-semibold text-stone-600 hover:text-stone-900 bg-stone-100 hover:bg-stone-200 rounded-xl transition-colors cursor-pointer disabled:opacity-50"
            >
              취소
            </button>
            <button
              type="button"
              onClick={handleConfirm}
              disabled={isDeleting}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 active:scale-[0.98] rounded-xl shadow-xs transition-colors cursor-pointer disabled:opacity-50"
            >
              {isDeleting ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>삭제 중...</span>
                </>
              ) : (
                <span>예, 삭제합니다</span>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
