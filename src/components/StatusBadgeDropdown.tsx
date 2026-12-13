import React, { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { ChevronDown, Check } from 'lucide-react';
import { WeddingHall, HallStatus, STATUS_CONFIG } from '../types/wedding';

interface StatusBadgeDropdownProps {
  hall: WeddingHall;
  onStatusChange: (hall: WeddingHall, newStatus: HallStatus) => void;
  onPromptRejection: (hall: WeddingHall) => void;
}

const ALL_STATUSES: HallStatus[] = ['reviewing', 'scheduled', 'visited', 'contracted', 'rejected'];

export const StatusBadgeDropdown: React.FC<StatusBadgeDropdownProps> = ({
  hall,
  onStatusChange,
  onPromptRejection,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [coords, setCoords] = useState<{ top: number; left: number } | null>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const cfg = STATUS_CONFIG[hall.status];

  // Update coords when opening or when window resizes/scrolls
  const updatePosition = () => {
    if (!buttonRef.current) return;
    const rect = buttonRef.current.getBoundingClientRect();
    const dropdownWidth = 160;
    const estimatedHeight = 220;

    // Calculate left: default align with button's left, clamp within viewport
    let left = rect.left;
    if (left + dropdownWidth > window.innerWidth - 8) {
      left = window.innerWidth - dropdownWidth - 8;
    }
    if (left < 8) {
      left = 8;
    }

    // Calculate top: if it would overflow bottom of screen, open upwards
    let top = rect.bottom + 6;
    if (top + estimatedHeight > window.innerHeight - 8) {
      top = Math.max(8, rect.top - estimatedHeight - 6);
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
        menuRef.current &&
        !menuRef.current.contains(target) &&
        buttonRef.current &&
        !buttonRef.current.contains(target)
      ) {
        setIsOpen(false);
      }
    };

    const handleScrollOrResize = () => {
      setIsOpen(false);
    };

    document.addEventListener('mousedown', handleOutsideClick);
    window.addEventListener('resize', handleScrollOrResize);
    window.addEventListener('scroll', handleScrollOrResize, true);

    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      window.removeEventListener('resize', handleScrollOrResize);
      window.removeEventListener('scroll', handleScrollOrResize, true);
    };
  }, [isOpen]);

  const handleSelect = (targetStatus: HallStatus) => {
    setIsOpen(false);
    if (targetStatus === hall.status) return;

    if (targetStatus === 'rejected') {
      onPromptRejection(hall);
    } else {
      onStatusChange(hall, targetStatus);
    }
  };

  return (
    <div className="inline-block shrink-0">
      <button
        ref={buttonRef}
        type="button"
        onClick={handleToggle}
        className={`inline-flex items-center gap-0.5 sm:gap-1 px-2 sm:px-2.5 py-0.5 sm:py-1 text-[11px] sm:text-xs font-semibold rounded-md border transition-all cursor-pointer whitespace-nowrap shrink-0 shadow-2xs hover:opacity-90 active:scale-[0.98] ${cfg.bgClass} ${cfg.textClass} ${cfg.borderClass}`}
        title="클릭하여 진행 상태 변경"
      >
        <span>{cfg.label}</span>
        <ChevronDown className={`w-3 h-3 opacity-60 transition-transform shrink-0 ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {/* Portal Dropdown Menu mounted on document.body to prevent clipping by overflow-x-auto or table borders */}
      {isOpen &&
        coords &&
        createPortal(
          <div
            ref={menuRef}
            style={{
              position: 'fixed',
              top: `${coords.top}px`,
              left: `${coords.left}px`,
              zIndex: 9999,
            }}
            className="w-40 bg-white border border-[#E7E2D9] rounded-xl shadow-2xl py-1 text-xs font-medium animate-fade-in"
          >
            <div className="px-2.5 py-1 text-[10px] font-bold text-stone-400 uppercase tracking-wider border-b border-stone-100">
              상태 변경
            </div>
            {ALL_STATUSES.map((st) => {
              const itemCfg = STATUS_CONFIG[st];
              const isCurrent = hall.status === st;
              return (
                <button
                  key={st}
                  type="button"
                  onClick={() => handleSelect(st)}
                  className={`w-full flex items-center justify-between px-2.5 py-2 text-left hover:bg-[#FAF8F5] transition-colors cursor-pointer ${
                    isCurrent ? 'font-bold text-stone-900 bg-stone-50' : 'text-stone-700'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{ backgroundColor: itemCfg.dotColor }}
                    />
                    <span>{itemCfg.label}</span>
                  </div>
                  {isCurrent && <Check className="w-3.5 h-3.5 text-[#4A6B53]" />}
                  {st === 'rejected' && !isCurrent && (
                    <span className="text-[10px] text-rose-500 font-normal">사유 입력</span>
                  )}
                </button>
              );
            })}
          </div>,
          document.body
        )}
    </div>
  );
};
