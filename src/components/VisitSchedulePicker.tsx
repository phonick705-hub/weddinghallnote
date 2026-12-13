import React, { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Calendar } from 'lucide-react';
import { WeddingHall } from '../types/wedding';
import { formatVisitDateTime } from '../utils/formatters';

interface VisitSchedulePickerProps {
  hall: WeddingHall;
  onUpdateVisitSchedule: (hall: WeddingHall, visitDate: string, visitTime: string) => void;
}

export const VisitSchedulePicker: React.FC<VisitSchedulePickerProps> = ({
  hall,
  onUpdateVisitSchedule,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [coords, setCoords] = useState<{ top: number; left: number } | null>(null);
  const [draftDate, setDraftDate] = useState(hall.visitDate || '');
  const [draftTime, setDraftTime] = useState(hall.visitTime || '');
  const buttonRef = useRef<HTMLButtonElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setDraftDate(hall.visitDate || '');
    setDraftTime(hall.visitTime || '');
  }, [hall.visitDate, hall.visitTime, isOpen]);

  const updatePosition = () => {
    if (!buttonRef.current) return;
    const rect = buttonRef.current.getBoundingClientRect();
    const width = 250;
    const height = 210;

    let left = rect.left;
    if (left + width > window.innerWidth - 8) {
      left = window.innerWidth - width - 8;
    }
    if (left < 8) left = 8;

    let top = rect.bottom + 6;
    if (top + height > window.innerHeight - 8) {
      top = Math.max(8, rect.top - height - 6);
    }

    setCoords({ top, left });
  };

  const handleToggle = () => {
    if (!isOpen) {
      updatePosition();
      setIsOpen(true);
    } else {
      setIsOpen(false);
    }
  };

  useEffect(() => {
    if (!isOpen) return;

    const handleOutsideClick = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        popoverRef.current &&
        !popoverRef.current.contains(target) &&
        buttonRef.current &&
        !buttonRef.current.contains(target)
      ) {
        setIsOpen(false);
      }
    };

    const handleResizeOrScroll = (e: Event) => {
      if (popoverRef.current && popoverRef.current.contains(e.target as Node)) return;
      setIsOpen(false);
    };

    document.addEventListener('mousedown', handleOutsideClick);
    window.addEventListener('resize', handleResizeOrScroll);
    window.addEventListener('scroll', handleResizeOrScroll, true);

    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      window.removeEventListener('resize', handleResizeOrScroll);
      window.removeEventListener('scroll', handleResizeOrScroll, true);
    };
  }, [isOpen]);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateVisitSchedule(hall, draftDate, draftTime);
    setIsOpen(false);
  };

  const formatted = formatVisitDateTime(hall.visitDate, hall.visitTime);

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        onClick={handleToggle}
        className={`inline-flex items-center gap-1 text-[10px] sm:text-[11px] font-medium tracking-tight tabular-nums transition-colors cursor-pointer whitespace-nowrap shrink-0 rounded-md px-0.5 sm:px-1 py-0.5 ${
          formatted
            ? 'text-stone-700 hover:bg-[#EAE5DC] hover:text-stone-900'
            : 'text-[#4A6B53] hover:bg-[#EAF1EC]'
        }`}
        title="클릭하여 방문 날짜·시간 설정"
      >
        {!formatted && <Calendar className="w-3 h-3 shrink-0" />}
        <span>{formatted || '날짜 선택'}</span>
      </button>

      {isOpen &&
        coords &&
        createPortal(
          <div
            ref={popoverRef}
            style={{
              position: 'fixed',
              top: `${coords.top}px`,
              left: `${coords.left}px`,
              zIndex: 9999,
            }}
            className="w-[250px] bg-white border border-[#E7E2D9] rounded-xl shadow-2xl p-3 text-xs animate-fade-in"
          >
            <form onSubmit={handleSave} className="space-y-2.5">
              <div className="font-bold text-stone-800 pb-1 border-b border-stone-100">
                방문 일시 설정
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-medium text-stone-500 block">
                  날짜
                </label>
                <input
                  type="date"
                  value={draftDate}
                  onChange={(e) => setDraftDate(e.target.value)}
                  className="w-full px-2.5 py-1.5 bg-[#FAF8F5] border border-[#D9D3C7] rounded-lg text-xs text-stone-800 focus:outline-hidden focus:ring-2 focus:ring-[#4A6B53]"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-medium text-stone-500 block">
                  시간 <span className="text-stone-400 font-normal">(선택)</span>
                </label>
                <input
                  type="time"
                  value={draftTime}
                  onChange={(e) => setDraftTime(e.target.value)}
                  className="w-full px-2.5 py-1.5 bg-[#FAF8F5] border border-[#D9D3C7] rounded-lg text-xs text-stone-800 focus:outline-hidden focus:ring-2 focus:ring-[#4A6B53]"
                />
              </div>

              <div className="flex items-center justify-end gap-1.5 pt-1">
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="px-2.5 py-1.5 text-[11px] font-medium text-stone-600 hover:bg-stone-100 rounded-lg transition-colors"
                >
                  취소
                </button>
                <button
                  type="submit"
                  className="px-3 py-1.5 text-[11px] font-semibold text-white bg-[#4A6B53] hover:bg-[#3B5643] rounded-lg transition-colors"
                >
                  적용
                </button>
              </div>
            </form>
          </div>,
          document.body
        )}
    </>
  );
};
