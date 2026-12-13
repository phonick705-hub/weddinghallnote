import React, { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  ExternalLink,
  Star,
  Edit2,
  Trash2,
  Calendar,
  MapPin,
  ChevronDown,
  ChevronUp,
  Award,
  PlusCircle,
  ArrowUpDown,
  Check,
} from 'lucide-react';
import { WeddingHall, SortKey, SortOrder, HallStatus } from '../types/wedding';
import { StatusBadgeDropdown } from './StatusBadgeDropdown';
import { VisitSchedulePicker } from './VisitSchedulePicker';
import {
  calculateTotalCost,
  calculateMealTotal,
  calculateAdditionalTotal,
  formatKRW,
  formatManwon,
} from '../utils/formatters';

interface HallTableViewProps {
  halls: WeddingHall[];
  guestCount: number;
  lowestHallId: string | null;
  sortKey: SortKey;
  sortOrder: SortOrder;
  onSortChange: (key: SortKey, order: SortOrder) => void;
  onEditHall: (hall: WeddingHall) => void;
  onDeleteHall: (hall: WeddingHall) => void;
  onOpenAddModal: () => void;
  onStatusChange: (hall: WeddingHall, newStatus: HallStatus) => void;
  onPromptRejection: (hall: WeddingHall) => void;
  onUpdateVisitSchedule: (hall: WeddingHall, visitDate: string, visitTime: string) => void;
}

const TABLE_SORT_OPTIONS: Array<{ key: SortKey; order: SortOrder; label: string }> = [
  { key: 'name', order: 'asc', label: '이름순' },
  { key: 'totalCost', order: 'asc', label: '견적낮은순' },
  { key: 'totalCost', order: 'desc', label: '견적높은순' },
  { key: 'visitDate', order: 'asc', label: '방문날짜순' },
];

export const HallTableView: React.FC<HallTableViewProps> = ({
  halls,
  guestCount,
  lowestHallId,
  sortKey,
  sortOrder,
  onSortChange,
  onEditHall,
  onDeleteHall,
  onOpenAddModal,
  onStatusChange,
  onPromptRejection,
  onUpdateVisitSchedule,
}) => {
  const [isSortOpen, setIsSortOpen] = useState(false);
  const [sortCoords, setSortCoords] = useState<{ top: number; left: number } | null>(null);
  const [activeMobileIndex, setActiveMobileIndex] = useState(0);
  const sortBtnRef = useRef<HTMLButtonElement>(null);
  const sortMenuRef = useRef<HTMLDivElement>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const hallHeaderRefs = useRef<Array<HTMLTableCellElement | null>>([]);

  useEffect(() => {
    setActiveMobileIndex(0);
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTo({ left: 0 });
    }
  }, [halls.length, sortKey, sortOrder]);

  const handleTableScroll = () => {
    const container = scrollContainerRef.current;
    if (!container) return;
    const stickyOffset = 96;
    const containerLeft = container.getBoundingClientRect().left + stickyOffset;

    let closestIdx = 0;
    let closestDist = Infinity;
    halls.forEach((_, idx) => {
      const th = hallHeaderRefs.current[idx];
      if (!th) return;
      const dist = Math.abs(th.getBoundingClientRect().left - containerLeft);
      if (dist < closestDist) {
        closestDist = dist;
        closestIdx = idx;
      }
    });
    setActiveMobileIndex(closestIdx);
  };

  const scrollToHallIndex = (idx: number) => {
    const container = scrollContainerRef.current;
    const clamped = Math.max(0, Math.min(halls.length - 1, idx));
    const th = hallHeaderRefs.current[clamped];
    if (!container || !th) return;
    const stickyOffset = 96;
    const targetLeft =
      container.scrollLeft +
      (th.getBoundingClientRect().left - container.getBoundingClientRect().left - stickyOffset);
    container.scrollTo({
      left: Math.max(0, targetLeft),
      behavior: 'smooth',
    });
    setActiveMobileIndex(clamped);
  };

  const updateSortPosition = () => {
    if (!sortBtnRef.current) return;
    const rect = sortBtnRef.current.getBoundingClientRect();
    const menuWidth = 152;
    const estimatedHeight = 190;

    let left = rect.left;
    if (left + menuWidth > window.innerWidth - 8) {
      left = window.innerWidth - menuWidth - 8;
    }
    if (left < 8) left = 8;

    let top = rect.bottom + 6;
    if (top + estimatedHeight > window.innerHeight - 8) {
      top = Math.max(8, rect.top - estimatedHeight - 6);
    }

    setSortCoords({ top, left });
  };

  const handleToggleSortMenu = () => {
    if (!isSortOpen) {
      updateSortPosition();
      setIsSortOpen(true);
    } else {
      setIsSortOpen(false);
    }
  };

  useEffect(() => {
    if (!isSortOpen) return;

    const handleOutsideClick = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        sortMenuRef.current &&
        !sortMenuRef.current.contains(target) &&
        sortBtnRef.current &&
        !sortBtnRef.current.contains(target)
      ) {
        setIsSortOpen(false);
      }
    };

    const handleScrollOrResize = () => {
      setIsSortOpen(false);
    };

    document.addEventListener('mousedown', handleOutsideClick);
    window.addEventListener('resize', handleScrollOrResize);
    window.addEventListener('scroll', handleScrollOrResize, true);

    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      window.removeEventListener('resize', handleScrollOrResize);
      window.removeEventListener('scroll', handleScrollOrResize, true);
    };
  }, [isSortOpen]);

  const getActiveSortLabel = () => {
    const matched = TABLE_SORT_OPTIONS.find(
      (opt) => opt.key === sortKey && opt.order === sortOrder
    );
    if (matched) return matched.label;
    switch (sortKey) {
      case 'name':
        return '이름 역순';
      case 'visitDate':
        return '방문날짜 역순';
      case 'rating':
        return '총평순';
      case 'ceremonyDuration':
        return '예식간격순';
      case 'rentalFee':
        return '대관료순';
      case 'mealCost':
        return '1인 식대순';
      default:
        return '정렬';
    }
  };
  const handleHeaderClick = (key: SortKey) => {
    if (sortKey === key) {
      onSortChange(key, sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      const defaultOrder = key === 'rating' ? 'desc' : 'asc';
      onSortChange(key, defaultOrder);
    }
  };

  const renderSortIndicator = (key: SortKey) => {
    if (sortKey !== key) return null;
    return sortOrder === 'asc' ? (
      <ChevronUp className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-[#4A6B53] inline ml-0.5 sm:ml-1 shrink-0" />
    ) : (
      <ChevronDown className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-[#4A6B53] inline ml-0.5 sm:ml-1 shrink-0" />
    );
  };

  const renderRowHeader = (
    label: string,
    sortField?: SortKey,
    subLabel?: string
  ) => {
    const isSortable = Boolean(sortField);
    return (
      <th
        scope="row"
        onClick={sortField ? () => handleHeaderClick(sortField) : undefined}
        className={`sticky left-0 z-20 bg-[#FAF8F5] py-0.5 sm:py-2 pr-1 sm:pr-3 pl-0 sm:pl-1 text-left align-middle w-[88px] sm:w-[164px] min-w-[88px] sm:min-w-[164px] ${
          isSortable ? 'cursor-pointer group' : ''
        }`}
      >
        <div className="flex flex-col gap-0.5 py-1 sm:py-2 px-1.5 sm:px-2.5 rounded-lg sm:rounded-xl transition-colors group-hover:bg-[#F0ECE3]">
          <div className="flex items-center gap-0.5 text-[11px] sm:text-xs font-semibold text-stone-700 leading-tight break-keep">
            <span>{label}</span>
            {sortField && renderSortIndicator(sortField)}
          </div>
          {subLabel && (
            <span className="text-[10px] sm:text-[11px] font-normal text-stone-500 leading-tight">{subLabel}</span>
          )}
        </div>
      </th>
    );
  };

  const getCardColClasses = (
    isLowest: boolean,
    position: 'header' | 'middle' | 'footer'
  ) => {
    const borderColor = isLowest ? 'border-[#86AE91]' : 'border-[#E5E1D8]';
    const base = `bg-white border-x ${borderColor} w-[calc(100vw-124px)] min-w-[232px] max-w-[320px] sm:w-auto sm:min-w-[292px] sm:max-w-none px-2.5 sm:px-4 snap-start sm:snap-align-none`;
    if (position === 'header') {
      return `${base} border-t rounded-t-[18px] sm:rounded-t-[22px] pt-2.5 pb-1.5 sm:pt-4 sm:pb-3 align-top`;
    }
    if (position === 'footer') {
      return `${base} border-b rounded-b-[18px] sm:rounded-b-[22px] pt-0.5 pb-2.5 sm:pt-1.5 sm:pb-4 align-top`;
    }
    return `${base} py-0.5 sm:py-1.5 align-middle`;
  };

  if (halls.length === 0) {
    return (
      <div className="bg-white rounded-2xl border border-[#E7E2D9] p-12 text-center max-w-xl mx-auto my-12 shadow-xs">
        <div className="w-12 h-12 rounded-full bg-[#EAF1EC] text-[#284232] flex items-center justify-center mx-auto mb-4">
          <Calendar className="w-6 h-6" />
        </div>
        <h3 className="text-base font-bold text-stone-900 mb-1">등록된 웨딩홀이 없습니다</h3>
        <p className="text-sm text-stone-500 mb-6">
          마음에 드는 웨딩홀을 추가하고 보증 인원에 따른 실시간 총액을 비교해보세요.
        </p>
        <button
          onClick={onOpenAddModal}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#4A6B53] hover:bg-[#3B5643] text-white text-sm font-semibold rounded-xl shadow-xs transition-colors"
        >
          <PlusCircle className="w-4 h-4" />
          <span>첫 번째 웨딩홀 추가하기</span>
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-1.5 sm:space-y-0">
      {/* Mobile Single-Hall Pagination Helper */}
      {halls.length > 1 && (
        <div className="flex sm:hidden items-center justify-between px-1 text-[11px] text-stone-500">
          <span className="font-medium truncate">
            좌우로 밀어 한 눈에 비교 ({activeMobileIndex + 1} / {halls.length})
          </span>
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => scrollToHallIndex(activeMobileIndex - 1)}
              disabled={activeMobileIndex <= 0}
              className="px-2 py-1 bg-white border border-[#D9D3C7] rounded-lg text-stone-700 disabled:opacity-40 cursor-pointer"
              aria-label="이전 웨딩홀"
            >
              이전
            </button>
            <button
              type="button"
              onClick={() => scrollToHallIndex(activeMobileIndex + 1)}
              disabled={activeMobileIndex >= halls.length - 1}
              className="px-2 py-1 bg-white border border-[#D9D3C7] rounded-lg text-stone-700 disabled:opacity-40 cursor-pointer"
              aria-label="다음 웨딩홀"
            >
              다음
            </button>
          </div>
        </div>
      )}

      <div
        ref={scrollContainerRef}
        onScroll={handleTableScroll}
        className="overflow-x-auto custom-scrollbar pb-2 sm:pb-4 snap-x snap-mandatory sm:snap-none scroll-pl-[96px] sm:scroll-pl-0"
      >
        <table className="w-full text-left border-separate border-spacing-x-2 sm:border-spacing-x-3.5 border-spacing-y-0">
        {/* Top Header: Sticky Left Corner + Standalone Card Headers */}
        <thead>
          <tr>
            <th
              scope="col"
              className="sticky left-0 z-20 bg-[#FAF8F5] py-2 sm:py-4 pr-1 sm:pr-3 pl-0 sm:pl-1 w-[88px] sm:w-[164px] min-w-[88px] sm:min-w-[164px] align-bottom"
            >
              <div className="px-1 sm:px-2 py-1.5 sm:py-2 rounded-xl space-y-1.5 sm:space-y-2">
                <div>
                  <div className="text-[11px] sm:text-xs font-semibold text-stone-700 leading-tight break-keep">
                    웨딩홀 비교 항목
                  </div>
                  <p className="text-[10px] sm:text-[11px] font-normal text-stone-400 mt-0.5">
                    총 {halls.length}곳
                    <span className="hidden sm:inline"> 비교 중</span>
                  </p>
                </div>

                <div>
                  <button
                    ref={sortBtnRef}
                    type="button"
                    onClick={handleToggleSortMenu}
                    className="w-full inline-flex items-center justify-between gap-0.5 sm:gap-1 px-1.5 sm:px-2.5 py-1 sm:py-1.5 bg-white hover:bg-[#F3F0EA] border border-[#D9D3C7] rounded-lg text-[10px] sm:text-[11px] font-semibold text-stone-700 shadow-2xs transition-colors cursor-pointer whitespace-nowrap"
                    title="비교표 정렬 기준 선택"
                  >
                    <span className="inline-flex items-center gap-0.5 sm:gap-1 min-w-0">
                      <ArrowUpDown className="w-2.5 h-2.5 sm:w-3 sm:h-3 text-[#4A6B53] shrink-0" />
                      <span className="truncate">{getActiveSortLabel()}</span>
                    </span>
                    <ChevronDown
                      className={`w-2.5 h-2.5 sm:w-3 sm:h-3 text-stone-400 shrink-0 transition-transform ${
                        isSortOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>

                  {isSortOpen &&
                    sortCoords &&
                    createPortal(
                      <div
                        ref={sortMenuRef}
                        style={{
                          position: 'fixed',
                          top: `${sortCoords.top}px`,
                          left: `${sortCoords.left}px`,
                          zIndex: 9999,
                        }}
                        className="w-[152px] bg-white border border-[#E7E2D9] rounded-xl shadow-2xl py-1 text-xs font-medium animate-fade-in"
                      >
                        <div className="px-2.5 py-1 text-[10px] font-bold text-stone-400 uppercase tracking-wider border-b border-stone-100">
                          정렬 기준
                        </div>
                        {TABLE_SORT_OPTIONS.map((opt) => {
                          const isCurrent = sortKey === opt.key && sortOrder === opt.order;
                          return (
                            <button
                              key={`${opt.key}-${opt.order}`}
                              type="button"
                              onClick={() => {
                                onSortChange(opt.key, opt.order);
                                setIsSortOpen(false);
                              }}
                              className={`w-full flex items-center justify-between px-2.5 py-2 text-left hover:bg-[#FAF8F5] transition-colors cursor-pointer ${
                                isCurrent
                                  ? 'font-bold text-[#284232] bg-[#EAF1EC]/60'
                                  : 'text-stone-700'
                              }`}
                            >
                              <span>{opt.label}</span>
                              {isCurrent && <Check className="w-3.5 h-3.5 text-[#4A6B53]" />}
                            </button>
                          );
                        })}
                      </div>,
                      document.body
                    )}
                </div>
              </div>
            </th>

            {halls.map((hall, idx) => {
              const totalCost = calculateTotalCost(hall, guestCount);
              const isLowest = lowestHallId === hall.id && hall.status !== 'rejected';
              return (
                <th
                  key={hall.id}
                  ref={(el) => {
                    hallHeaderRefs.current[idx] = el;
                  }}
                  scope="col"
                  className={getCardColClasses(isLowest, 'header')}
                >
                  <div className="flex flex-col justify-between gap-2 sm:gap-3 pb-2.5 sm:pb-3.5 border-b border-dashed border-[#DCD7CD] h-full">
                    <div className="flex items-start justify-between gap-1.5 sm:gap-2">
                      <div className="min-w-0 flex-1">
                        {isLowest && (
                          <div className="inline-flex items-center gap-1 text-[10px] sm:text-[11px] font-bold text-[#284232] mb-0.5 sm:mb-1">
                            <Award className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-[#4A6B53] shrink-0" />
                            <span>최저 견적</span>
                          </div>
                        )}
                        <h3 className="text-sm sm:text-base font-bold text-stone-900 leading-snug break-keep">
                          {hall.name}
                        </h3>

                        {/* Location & Map directly under Hall Name in small text */}
                        {(hall.location || hall.mapUrl) && (
                          <div className="mt-0.5 sm:mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[10px] sm:text-[11px] font-normal text-stone-500 leading-snug">
                            {hall.location && (
                              <span className="inline-flex items-center sm:items-start gap-1 min-w-0 max-w-full" title={hall.location}>
                                <MapPin className="w-2.5 h-2.5 sm:w-3 sm:h-3 text-stone-400 shrink-0 sm:mt-0.5" />
                                <span className="truncate sm:whitespace-normal">{hall.location}</span>
                              </span>
                            )}
                            {hall.mapUrl && (
                              <a
                                href={hall.mapUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-0.5 text-[10px] sm:text-[11px] font-medium text-[#4A6B53] hover:text-[#284232] hover:underline shrink-0"
                                title="지도에서 보기 (새 창)"
                              >
                                <span>지도</span>
                                <ExternalLink className="w-2.5 h-2.5" />
                              </a>
                            )}
                          </div>
                        )}
                      </div>

                      <div className="flex items-center gap-0.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => onEditHall(hall)}
                          className="p-1 sm:p-1.5 text-stone-400 hover:text-[#284232] hover:bg-[#F3F0EA] rounded-lg transition-colors"
                          title="수정"
                          aria-label={`${hall.name} 수정`}
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteHall(hall)}
                          className="p-1 sm:p-1.5 text-stone-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                          title="삭제"
                          aria-label={`${hall.name} 삭제`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Expected Total Cost summary */}
                    <div
                      className={`rounded-xl px-2.5 sm:px-3 py-1.5 sm:py-2 flex items-baseline justify-between gap-2 tabular-nums font-mono ${
                        isLowest ? 'bg-[#EDF5EF]' : 'bg-[#F8F7F4]'
                      }`}
                    >
                      <span className="text-[10px] sm:text-[11px] font-sans font-medium text-stone-500 whitespace-nowrap">
                        예상 총액 ({guestCount}명)
                      </span>
                      <div className="text-right">
                        <span
                          className={`text-xs sm:text-sm font-bold ${
                            isLowest ? 'text-[#284232]' : 'text-stone-900'
                          }`}
                        >
                          {formatManwon(totalCost)}
                        </span>
                        <span className="block text-[9px] sm:text-[10px] font-normal text-stone-400">
                          {formatKRW(totalCost)}
                        </span>
                      </div>
                    </div>
                  </div>
                </th>
              );
            })}
          </tr>
        </thead>

        <tbody className="text-xs sm:text-sm">
          {/* 1. 진행 상태 */}
          <tr>
            {renderRowHeader('진행 상태')}
            {halls.map((hall) => {
              const isLowest = lowestHallId === hall.id && hall.status !== 'rejected';
              return (
                <td key={hall.id} className={getCardColClasses(isLowest, 'middle')}>
                  <div className="bg-[#F8F7F4] border border-[#E7E3DA] rounded-xl px-2 sm:px-2.5 py-1.5 sm:py-2 flex flex-col gap-1 sm:gap-1.5 items-start">
                    <div className="flex items-center justify-between gap-1 sm:gap-1.5 flex-nowrap w-full">
                      <StatusBadgeDropdown
                        hall={hall}
                        onStatusChange={onStatusChange}
                        onPromptRejection={onPromptRejection}
                      />
                      {(hall.status === 'scheduled' || hall.status === 'visited') && (
                        <VisitSchedulePicker
                          hall={hall}
                          onUpdateVisitSchedule={onUpdateVisitSchedule}
                        />
                      )}
                    </div>
                    {hall.status === 'rejected' && hall.rejectionReason && (
                      <span className="text-[10px] sm:text-[11px] text-rose-700 bg-rose-50 border border-rose-200/80 px-2 py-0.5 rounded-md font-medium">
                        탈락 사유: {hall.rejectionReason}
                      </span>
                    )}
                  </div>
                </td>
              );
            })}
          </tr>

          {/* 2. 총평 */}
          <tr>
            {renderRowHeader('총평', 'rating')}
            {halls.map((hall) => {
              const isLowest = lowestHallId === hall.id && hall.status !== 'rejected';
              return (
                <td key={hall.id} className={getCardColClasses(isLowest, 'middle')}>
                  <div className="bg-[#F8F7F4] border border-[#E7E3DA] rounded-xl px-2.5 sm:px-3.5 py-1.5 sm:py-2.5 flex items-center justify-between">
                    <Star className="w-3 h-3 sm:w-3.5 sm:h-3.5 fill-amber-400 text-amber-400 shrink-0" />
                    <div className="inline-flex items-baseline gap-1 font-mono tabular-nums">
                      <span className="text-amber-600 font-semibold text-xs sm:text-sm">
                        {hall.rating || 0}
                      </span>
                      <span className="text-[10px] sm:text-[11px] text-stone-400">/ 5점</span>
                    </div>
                  </div>
                </td>
              );
            })}
          </tr>

          {/* 3. 예식간격 */}
          <tr>
            {renderRowHeader('예식간격', 'ceremonyDuration')}
            {halls.map((hall) => {
              const isLowest = lowestHallId === hall.id && hall.status !== 'rejected';
              return (
                <td key={hall.id} className={getCardColClasses(isLowest, 'middle')}>
                  <div className="bg-[#F8F7F4] border border-[#E7E3DA] rounded-xl px-2.5 sm:px-3.5 py-1.5 sm:py-2.5 flex items-baseline justify-end gap-1 tabular-nums font-mono">
                    {hall.ceremonyDuration ? (
                      <>
                        <span className="text-stone-900 font-medium text-xs sm:text-sm">
                          {hall.ceremonyDuration}
                        </span>
                        <span className="text-[11px] sm:text-xs font-sans text-stone-400">분</span>
                      </>
                    ) : (
                      <span className="text-[11px] sm:text-xs font-sans text-stone-400">미정</span>
                    )}
                  </div>
                </td>
              );
            })}
          </tr>

          {/* 4. 대관료 */}
          <tr>
            {renderRowHeader('대관료', 'rentalFee')}
            {halls.map((hall) => {
              const isLowest = lowestHallId === hall.id && hall.status !== 'rejected';
              return (
                <td key={hall.id} className={getCardColClasses(isLowest, 'middle')}>
                  <div className="bg-[#F8F7F4] border border-[#E7E3DA] rounded-xl px-2.5 sm:px-3.5 py-1.5 sm:py-2.5 flex items-baseline justify-between gap-2 tabular-nums font-mono">
                    <span className="text-stone-900 font-medium text-xs sm:text-sm">
                      {formatManwon(hall.rentalFee)}
                    </span>
                    <span className="text-[10px] sm:text-[11px] text-stone-400">
                      {formatKRW(hall.rentalFee)}
                    </span>
                  </div>
                </td>
              );
            })}
          </tr>

          {/* 5. 1인 식대(대인기준) */}
          <tr>
            {renderRowHeader('1인 식대(대인기준)', 'mealCost')}
            {halls.map((hall) => {
              const isLowest = lowestHallId === hall.id && hall.status !== 'rejected';
              return (
                <td key={hall.id} className={getCardColClasses(isLowest, 'middle')}>
                  <div className="bg-[#F8F7F4] border border-[#E7E3DA] rounded-xl px-2.5 sm:px-3.5 py-1.5 sm:py-2.5 flex items-baseline justify-between gap-2 tabular-nums font-mono">
                    <span className="text-stone-900 font-medium text-xs sm:text-sm">
                      {formatManwon(hall.mealCost)}
                    </span>
                    <span className="text-[10px] sm:text-[11px] text-stone-400">
                      {formatKRW(hall.mealCost)}
                    </span>
                  </div>
                </td>
              );
            })}
          </tr>

          {/* 6. 식대 소계 */}
          <tr>
            {renderRowHeader('식대 소계', undefined, `${guestCount}명 기준`)}
            {halls.map((hall) => {
              const mealTotal = calculateMealTotal(hall, guestCount);
              const isLowest = lowestHallId === hall.id && hall.status !== 'rejected';
              return (
                <td key={hall.id} className={getCardColClasses(isLowest, 'middle')}>
                  <div className="bg-[#F8F7F4] border border-[#E7E3DA] rounded-xl px-2.5 sm:px-3.5 py-1.5 sm:py-2.5 flex items-baseline justify-between gap-2 tabular-nums font-mono">
                    <span className="text-stone-900 font-medium text-xs sm:text-sm">
                      {formatManwon(mealTotal)}
                    </span>
                    <span className="text-[10px] sm:text-[11px] text-stone-400">
                      {formatKRW(mealTotal)}
                    </span>
                  </div>
                </td>
              );
            })}
          </tr>

          {/* 7. 부가비용 */}
          <tr>
            {renderRowHeader('부가비용')}
            {halls.map((hall) => {
              const additionalTotal = calculateAdditionalTotal(hall);
              const isLowest = lowestHallId === hall.id && hall.status !== 'rejected';
              return (
                <td key={hall.id} className={getCardColClasses(isLowest, 'middle')}>
                  <div className="bg-[#F8F7F4] border border-[#E7E3DA] rounded-xl px-2.5 sm:px-3.5 py-1.5 sm:py-2.5">
                    {additionalTotal > 0 ? (
                      <div className="flex flex-col gap-1">
                        <div className="flex items-baseline justify-between gap-2 tabular-nums font-mono">
                          <span className="text-stone-900 font-medium text-xs sm:text-sm">
                            +{formatManwon(additionalTotal)}
                          </span>
                          <span className="text-[10px] sm:text-[11px] font-sans text-stone-400">
                            {hall.additionalCosts?.length}건
                          </span>
                        </div>
                        {hall.additionalCosts && hall.additionalCosts.length > 0 && (
                          <ul className="space-y-0.5 pt-1 border-t border-[#E7E3DA] text-[10px] sm:text-[11px] text-stone-500">
                            {hall.additionalCosts.map((c) => (
                              <li key={c.id} className="flex items-center justify-between gap-2">
                                <span className="truncate">{c.name}</span>
                                <span className="font-mono tabular-nums shrink-0">
                                  {formatManwon(c.amount)}
                                </span>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    ) : (
                      <span className="text-[11px] sm:text-xs text-stone-400">없음</span>
                    )}
                  </div>
                </td>
              );
            })}
          </tr>

          {/* 8. 당일 계약 서비스 */}
          <tr>
            {renderRowHeader('당일 계약 서비스')}
            {halls.map((hall) => {
              const isLowest = lowestHallId === hall.id && hall.status !== 'rejected';
              return (
                <td key={hall.id} className={getCardColClasses(isLowest, 'middle')}>
                  <div className="bg-[#F8F7F4] border border-[#E7E3DA] rounded-xl px-2.5 sm:px-3.5 py-1.5 sm:py-2.5">
                    <p className="text-[11px] sm:text-xs text-stone-700 leading-snug sm:leading-relaxed whitespace-pre-wrap break-words">
                      {hall.sameDayBenefit || '-'}
                    </p>
                  </div>
                </td>
              );
            })}
          </tr>

          {/* 9. 주차 정보 */}
          <tr>
            {renderRowHeader('주차 정보')}
            {halls.map((hall) => {
              const isLowest = lowestHallId === hall.id && hall.status !== 'rejected';
              return (
                <td key={hall.id} className={getCardColClasses(isLowest, 'middle')}>
                  <div className="bg-[#F8F7F4] border border-[#E7E3DA] rounded-xl px-2.5 sm:px-3.5 py-1.5 sm:py-2.5">
                    <p className="text-[11px] sm:text-xs text-stone-700 leading-snug sm:leading-relaxed break-words">
                      {hall.parkingInfo || '-'}
                    </p>
                  </div>
                </td>
              );
            })}
          </tr>

          {/* 10. 메모 */}
          <tr>
            {renderRowHeader('메모')}
            {halls.map((hall) => {
              const isLowest = lowestHallId === hall.id && hall.status !== 'rejected';
              return (
                <td key={hall.id} className={getCardColClasses(isLowest, 'footer')}>
                  <div className="bg-[#F8F7F4] border border-[#E7E3DA] rounded-xl px-2.5 sm:px-3.5 py-1.5 sm:py-2.5">
                    <p className="text-[11px] sm:text-xs text-stone-700 leading-snug sm:leading-relaxed whitespace-pre-wrap break-words">
                      {hall.memo || '-'}
                    </p>
                  </div>
                </td>
              );
            })}
          </tr>
        </tbody>
        </table>
      </div>
    </div>
  );
};
