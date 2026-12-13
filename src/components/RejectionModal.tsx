import React, { useState, useEffect } from 'react';
import { X, AlertCircle, Ban } from 'lucide-react';
import { WeddingHall } from '../types/wedding';

interface RejectionModalProps {
  isOpen: boolean;
  hall: WeddingHall | null;
  onClose: () => void;
  onConfirm: (hall: WeddingHall, reason: string) => void;
}

const PRESET_REASONS = [
  '💸 식대 / 대관료 예산 초과',
  '📅 원하는 예식 날짜·골든타임 마감',
  '🚗 주차 공간 협소 및 대중교통 불편',
  '⛪ 홀 분위기 / 천고 / 버진로드 아쉬움',
  '⏳ 필수 최소 보증 인원 조건 불일치',
  '🍽️ 식사(뷔페/코스) 퀄리티 또는 후기 아쉬움',
  '📸 본식 스냅/원판 등 필수 연계 옵션 부담',
];

export const RejectionModal: React.FC<RejectionModalProps> = ({
  isOpen,
  hall,
  onClose,
  onConfirm,
}) => {
  const [reason, setReason] = useState('');

  useEffect(() => {
    if (hall) {
      setReason(hall.rejectionReason || '');
    } else {
      setReason('');
    }
  }, [hall, isOpen]);

  if (!isOpen || !hall) return null;

  const handleSelectPreset = (presetText: string) => {
    // If empty, set directly. If not, append neatly.
    if (!reason.trim()) {
      setReason(presetText);
    } else if (!reason.includes(presetText)) {
      setReason(`${reason}, ${presetText}`);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const finalReason = reason.trim() || '사유 미입력';
    onConfirm(hall, finalReason);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-stone-900/40 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
      <div className="bg-white rounded-3xl border border-[#E7E2D9] max-w-lg w-full shadow-2xl overflow-hidden animate-fade-in">
        {/* Header */}
        <div className="px-6 py-4 bg-rose-50/60 border-b border-rose-100 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-rose-100 text-rose-700 flex items-center justify-center shrink-0">
              <Ban className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-stone-900">웨딩홀 탈락 사유 입력</h2>
              <p className="text-xs text-rose-700 font-medium truncate max-w-[280px]">
                {hall.name}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-stone-400 hover:text-stone-700 hover:bg-stone-100 rounded-xl transition-colors"
            aria-label="닫기"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="flex items-start gap-2 p-3 bg-stone-50 border border-stone-200 rounded-xl text-xs text-stone-600">
            <AlertCircle className="w-4 h-4 text-stone-400 shrink-0 mt-0.5" />
            <p className="leading-relaxed">
              후보에서 제외하는 이유를 기록해 두면, 나중에 다른 웨딩홀과 비교하거나 최종 결정할 때 큰 도움이 됩니다.
            </p>
          </div>

          {/* Quick Preset Chips */}
          <div className="space-y-1.5">
            <span className="text-xs font-semibold text-stone-700">자주 쓰는 탈락 사유 선택 (클릭하여 추가):</span>
            <div className="flex flex-wrap gap-1.5 pt-1">
              {PRESET_REASONS.map((preset) => {
                const isIncluded = reason.includes(preset);
                return (
                  <button
                    type="button"
                    key={preset}
                    onClick={() => handleSelectPreset(preset)}
                    className={`px-2.5 py-1 text-xs rounded-lg border transition-colors text-left ${
                      isIncluded
                        ? 'bg-rose-100/70 border-rose-300 text-rose-800 font-medium'
                        : 'bg-white border-stone-200 text-stone-600 hover:bg-stone-50 hover:border-stone-300'
                    }`}
                  >
                    {preset}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Detailed Reason Textarea */}
          <div className="space-y-1.5 pt-1">
            <label className="text-xs font-semibold text-stone-700 block">
              상세 탈락 사유
            </label>
            <textarea
              rows={3}
              required
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="예: 2027년 5월 점심 골든타임이 마감되었고, 식대가 예산보다 1인당 1.5만원 높아서 탈락 결정..."
              className="w-full px-3.5 py-2.5 bg-[#FAF8F5] border border-[#D9D3C7] rounded-xl text-xs sm:text-sm text-stone-800 focus:outline-hidden focus:ring-2 focus:ring-rose-500/50 focus:border-rose-400 transition-all"
            />
          </div>

          {/* Footer Actions */}
          <div className="pt-3 border-t border-[#E7E2D9] flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs sm:text-sm font-semibold text-stone-600 hover:text-stone-900 bg-stone-100 hover:bg-stone-200 rounded-xl transition-colors"
            >
              이전 상태 유지 (취소)
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-xl shadow-xs transition-colors"
            >
              사유 저장 및 탈락으로 변경
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
