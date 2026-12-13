import React, { useState, useRef, useEffect } from 'react';
import {
  ExternalLink,
  Star,
  Edit2,
  Trash2,
  Calendar,
  MapPin,
  Car,
  Award,
  PlusCircle,
  FileText,
  Clock,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { WeddingHall, HallStatus } from '../types/wedding';
import { StatusBadgeDropdown } from './StatusBadgeDropdown';
import { VisitSchedulePicker } from './VisitSchedulePicker';
import {
  calculateTotalCost,
  calculateAdditionalTotal,
  formatKRW,
  formatManwon,
  formatKoreanDate,
  formatVisitDateTime,
  calculateDDay,
} from '../utils/formatters';

interface HallCardViewProps {
  halls: WeddingHall[];
  guestCount: number;
  lowestHallId: string | null;
  onEditHall: (hall: WeddingHall) => void;
  onDeleteHall: (hall: WeddingHall) => void;
  onOpenAddModal: () => void;
  onStatusChange: (hall: WeddingHall, newStatus: HallStatus) => void;
  onPromptRejection: (hall: WeddingHall) => void;
  onUpdateVisitSchedule: (hall: WeddingHall, visitDate: string, visitTime: string) => void;
}

export const HallCardView: React.FC<HallCardViewProps> = ({
  halls,
  guestCount,
  lowestHallId,
  onEditHall,
  onDeleteHall,
  onOpenAddModal,
  onStatusChange,
  onPromptRejection,
  onUpdateVisitSchedule,
}) => {
  const [activeIndex, setActiveIndex] = useState(0);
  const carouselRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<Array<HTMLDivElement | null>>([]);

  useEffect(() => {
    setActiveIndex(0);
    if (carouselRef.current) {
      carouselRef.current.scrollTo({ left: 0 });
    }
  }, [halls.length]);

  const handleScroll = () => {
    const el = carouselRef.current;
    if (!el) return;
    const containerLeft = el.getBoundingClientRect().left;
    let closestIdx = 0;
    let closestDist = Infinity;
    halls.forEach((_, idx) => {
      const card = cardRefs.current[idx];
      if (!card) return;
      const dist = Math.abs(card.getBoundingClientRect().left - containerLeft);
      if (dist < closestDist) {
        closestDist = dist;
        closestIdx = idx;
      }
    });
    setActiveIndex(closestIdx);
  };

  const scrollToIndex = (idx: number) => {
    const el = carouselRef.current;
    const clamped = Math.max(0, Math.min(halls.length - 1, idx));
    const card = cardRefs.current[clamped];
    if (!el || !card) return;
    const targetLeft =
      el.scrollLeft + (card.getBoundingClientRect().left - el.getBoundingClientRect().left);
    el.scrollTo({
      left: Math.max(0, targetLeft),
      behavior: 'smooth',
    });
    setActiveIndex(clamped);
  };

  if (halls.length === 0) {
    return (
      <div className="bg-white rounded-2xl border border-[#E7E2D9] p-8 text-center max-w-sm mx-auto my-8 shadow-xs">
        <div className="w-12 h-12 rounded-full bg-[#EAF1EC] text-[#284232] flex items-center justify-center mx-auto mb-4">
          <Calendar className="w-6 h-6" />
        </div>
        <h3 className="text-base font-bold text-stone-900 mb-1">등록된 웨딩홀이 없습니다</h3>
        <p className="text-xs text-stone-500 mb-5">
          웨딩홀을 등록하고 인원별 견적을 실시간으로 확인해보세요.
        </p>
        <button
          onClick={onOpenAddModal}
          className="inline-flex items-center gap-2 px-4 py-2 bg-[#4A6B53] hover:bg-[#3B5643] text-white text-xs font-semibold rounded-xl shadow-xs transition-colors"
        >
          <PlusCircle className="w-4 h-4" />
          <span>웨딩홀 추가하기</span>
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-2 md:space-y-0">
      {/* Mobile Single-Hall Pagination Bar */}
      {halls.length > 1 && (
        <div className="flex md:hidden items-center justify-between px-1 text-xs text-stone-600">
          <span className="font-medium truncate">
            {activeIndex + 1} / {halls.length} · {halls[activeIndex]?.name}
          </span>
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => scrollToIndex(activeIndex - 1)}
              disabled={activeIndex <= 0}
              className="p-1.5 bg-white border border-[#D9D3C7] rounded-lg text-stone-700 disabled:opacity-40 cursor-pointer"
              aria-label="이전 웨딩홀"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => scrollToIndex(activeIndex + 1)}
              disabled={activeIndex >= halls.length - 1}
              className="p-1.5 bg-white border border-[#D9D3C7] rounded-lg text-stone-700 disabled:opacity-40 cursor-pointer"
              aria-label="다음 웨딩홀"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      <div
        ref={carouselRef}
        onScroll={handleScroll}
        className="flex md:grid md:grid-cols-2 lg:grid-cols-3 overflow-x-auto md:overflow-visible snap-x snap-mandatory md:snap-none gap-3 md:gap-4 pb-2 md:pb-0 custom-scrollbar"
      >
        {halls.map((hall, idx) => {
          const totalCost = calculateTotalCost(hall, guestCount);
          const additionalTotal = calculateAdditionalTotal(hall);
          const isLowest = lowestHallId === hall.id && hall.status !== 'rejected';
          const dDay = calculateDDay(hall.visitDate);

          return (
            <div
              key={hall.id}
              ref={(node) => {
                cardRefs.current[idx] = node;
              }}
              className={`w-full md:w-auto shrink-0 snap-center bg-white rounded-2xl border transition-all shadow-xs flex flex-col justify-between overflow-hidden ${
                isLowest
                  ? 'border-[#7AA686] ring-1 ring-[#7AA686]/40'
                  : 'border-[#E7E2D9] hover:border-[#D1DCD0]'
              }`}
            >
              {/* Card Header */}
              <div className="p-3 sm:p-4 pb-2.5 sm:pb-3 border-b border-[#F4F1EA]">
                <div className="flex items-center justify-between gap-2 mb-1.5 sm:mb-2 flex-wrap">
                  <div className="flex items-center gap-1.5 flex-nowrap">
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

                  <div className="flex items-center gap-2">
                    {isLowest && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-[#4A6B53] text-white text-[10px] sm:text-[11px] font-bold rounded-full shadow-2xs">
                        <Award className="w-3 h-3 text-[#EAF1EC]" />
                        <span>최저 견적</span>
                      </span>
                    )}
                    <div className="flex items-center gap-1 text-amber-500 font-bold text-xs font-mono">
                      <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                      <span>{hall.rating || 0}</span>
                    </div>
                  </div>
                </div>

                <h3 className="text-sm sm:text-base font-bold text-stone-900 tracking-tight">
                  {hall.name}
                </h3>

                {hall.status === 'rejected' && hall.rejectionReason && (
                  <div className="mt-1 px-2.5 py-1 bg-rose-50 border border-rose-200/80 rounded-lg text-[11px] sm:text-xs text-rose-700 font-medium">
                    탈락 사유: {hall.rejectionReason}
                  </div>
                )}

                {hall.location && (
                  <div className="flex items-center gap-1 text-[11px] sm:text-xs text-stone-500 mt-0.5 sm:mt-1">
                    <MapPin className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-stone-400 shrink-0" />
                    <span className="truncate">{hall.location}</span>
                    {hall.mapUrl && (
                      <a
                        href={hall.mapUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[#4A6B53] hover:text-[#284232] inline-flex items-center ml-1 shrink-0"
                        title="지도 링크 열기"
                      >
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                )}
              </div>

              {/* Total Estimated Cost Banner */}
              <div
                className={`px-3 py-2.5 sm:p-4 sm:py-3.5 flex items-center justify-between border-b ${
                  isLowest
                    ? 'bg-[#EBF4EE] border-[#D1E4D6]'
                    : 'bg-[#FAF8F5] border-[#F4F1EA]'
                }`}
              >
                <div>
                  <span className="text-[11px] sm:text-xs font-medium text-stone-500">
                    예상 총액 ({guestCount}명 기준)
                  </span>
                  <div className="flex items-baseline gap-1.5 mt-0.5">
                    <span
                      className={`text-lg sm:text-xl font-bold font-mono tabular-nums ${
                        isLowest ? 'text-[#284232]' : 'text-stone-900'
                      }`}
                    >
                      {formatManwon(totalCost)}
                    </span>
                  </div>
                </div>
                <span className="text-[11px] sm:text-xs text-stone-500 font-mono text-right">
                  {formatKRW(totalCost)}
                </span>
              </div>

              {/* Cost Breakdown Grid */}
              <div className="px-3 py-2 sm:p-4 sm:py-3 grid grid-cols-3 gap-2 text-xs border-b border-[#F4F1EA] bg-white">
                <div className="flex flex-col">
                  <span className="text-stone-400 text-[10px] sm:text-[11px]">대관료</span>
                  <span className="font-semibold text-stone-800 font-mono mt-0.5">
                    {formatManwon(hall.rentalFee)}
                  </span>
                  <span className="text-[10px] text-stone-400 font-mono">
                    {formatKRW(hall.rentalFee)}
                  </span>
                </div>
                <div className="flex flex-col">
                  <span className="text-stone-400 text-[10px] sm:text-[11px]">1인 식대</span>
                  <span className="font-semibold text-stone-800 font-mono mt-0.5">
                    {formatManwon(hall.mealCost)}
                  </span>
                  <span className="text-[10px] text-stone-400 font-mono">
                    {formatKRW(hall.mealCost)}
                  </span>
                </div>
                <div className="flex flex-col">
                  <span className="text-stone-400 text-[10px] sm:text-[11px]">부가비용</span>
                  <span className="font-semibold text-stone-800 font-mono mt-0.5">
                    {additionalTotal > 0 ? `+${formatManwon(additionalTotal)}` : '-'}
                  </span>
                  <span className="text-[10px] text-stone-400 font-mono">
                    {additionalTotal > 0 ? `${hall.additionalCosts?.length}건 포함` : '0원'}
                  </span>
                </div>
              </div>

              {/* Ceremony Duration (예식간격) */}
              <div className="px-3 sm:px-4 py-2 sm:py-2.5 bg-stone-50/80 border-b border-[#F4F1EA] flex items-center justify-between text-xs">
                <div className="flex items-center gap-1.5 text-stone-600 font-medium">
                  <Clock className="w-3.5 h-3.5 text-stone-400" />
                  <span>예식간격</span>
                </div>
                <span className="font-semibold text-stone-800 font-mono">
                  {hall.ceremonyDuration ? `${hall.ceremonyDuration}분` : '미정'}
                </span>
              </div>

              {/* Dates & Schedule */}
              <div className="px-3 py-2.5 sm:p-4 sm:py-3 space-y-1.5 sm:space-y-2 text-[11px] sm:text-xs text-stone-600 border-b border-[#F4F1EA]">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-stone-500">
                    <Calendar className="w-3.5 h-3.5 text-stone-400" />
                    <span>방문 날짜</span>
                  </div>
                  <div className="flex items-center gap-1.5 font-medium">
                    <span>{formatVisitDateTime(hall.visitDate, hall.visitTime) || '-'}</span>
                    {dDay && (
                      <span
                        className={`text-[10px] px-1.5 py-0.2 rounded-sm font-bold font-mono ${
                          dDay.isToday
                            ? 'bg-rose-500 text-white'
                            : dDay.isPast
                            ? 'bg-stone-200 text-stone-600'
                            : 'bg-[#EAF1EC] text-[#284232]'
                        }`}
                      >
                        {dDay.text}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-stone-500">
                    <Calendar className="w-3.5 h-3.5 text-stone-400" />
                    <span>예식 예약일</span>
                  </div>
                  <span className="font-medium">
                    {hall.weddingDate ? formatKoreanDate(hall.weddingDate) : '미정'}
                  </span>
                </div>

                {hall.sameDayBenefit && (
                  <div className="flex items-start gap-1.5 pt-0.5 text-stone-700">
                    <Award className="w-3.5 h-3.5 text-[#4A6B53] shrink-0 mt-0.5" />
                    <span className="line-clamp-2">{hall.sameDayBenefit}</span>
                  </div>
                )}

                {hall.parkingInfo && (
                  <div className="flex items-start gap-1.5 pt-0.5 text-stone-600">
                    <Car className="w-3.5 h-3.5 text-stone-400 shrink-0 mt-0.5" />
                    <span className="line-clamp-2">{hall.parkingInfo}</span>
                  </div>
                )}

                {hall.memo && (
                  <div className="flex items-start gap-1.5 pt-1 text-stone-600 bg-[#FAF8F5] p-2 rounded-lg">
                    <FileText className="w-3.5 h-3.5 text-stone-400 shrink-0 mt-0.5" />
                    <p className="line-clamp-2 sm:line-clamp-3">{hall.memo}</p>
                  </div>
                )}
              </div>

              {/* Card Actions Footer */}
              <div className="p-2.5 sm:p-3 bg-[#FAF8F5] flex items-center justify-end gap-2">
                <button
                  onClick={() => onEditHall(hall)}
                  className="flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-stone-700 hover:text-stone-900 bg-white hover:bg-[#F2EFE8] border border-[#D9D3C7] rounded-lg transition-colors shadow-2xs"
                >
                  <Edit2 className="w-3 h-3" />
                  <span>수정</span>
                </button>
                <button
                  onClick={() => onDeleteHall(hall)}
                  className="flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-rose-600 hover:text-rose-700 bg-white hover:bg-rose-50 border border-rose-200 rounded-lg transition-colors shadow-2xs"
                >
                  <Trash2 className="w-3 h-3" />
                  <span>삭제</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
