import React from 'react';
import { Users, Calculator, ArrowDownCircle, ArrowUpCircle } from 'lucide-react';
import { WeddingHall } from '../types/wedding';
import { calculateTotalCost, formatManwon } from '../utils/formatters';

interface GuestCountBarProps {
  guestCount: number;
  onGuestCountChange: (count: number) => void;
  halls: WeddingHall[];
}

export const GuestCountBar: React.FC<GuestCountBarProps> = ({
  guestCount,
  onGuestCountChange,
  halls,
}) => {
  const presets = [150, 200, 250, 300, 350];

  const handleSliderChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    onGuestCountChange(Number(e.target.value));
  };

  const handleNumberChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = parseInt(e.target.value, 10);
    if (!isNaN(val)) {
      onGuestCountChange(Math.max(0, Math.min(1000, val)));
    } else if (e.target.value === '') {
      onGuestCountChange(0);
    }
  };

  // Calculate high-level KPIs based on non-rejected halls
  const activeHalls = halls.filter((h) => h.status !== 'rejected');
  const totals = activeHalls.map((h) => calculateTotalCost(h, guestCount));
  const minTotal = totals.length > 0 ? Math.min(...totals) : 0;
  const maxTotal = totals.length > 0 ? Math.max(...totals) : 0;
  const avgMeal =
    halls.length > 0
      ? Math.round(halls.reduce((sum, h) => sum + h.mealCost, 0) / halls.length)
      : 0;

  return (
    <section className="bg-white border-b border-[#E7E2D9] py-2.5 sm:py-5 px-3 sm:px-6 lg:px-8 shadow-xs">
      <div className="max-w-7xl mx-auto flex flex-col lg:flex-row lg:items-center justify-between gap-2.5 sm:gap-6">
        {/* Left: Guest Count Slider & Direct Input */}
        <div className="flex-1 max-w-2xl">
          <div className="flex items-center justify-between mb-1.5 sm:mb-2">
            <div className="flex items-center gap-1.5 sm:gap-2">
              <span className="p-1 sm:p-1.5 bg-[#EAF1EC] text-[#284232] rounded-lg">
                <Users className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              </span>
              <label htmlFor="guest-input" className="text-xs sm:text-sm font-semibold text-stone-900">
                하객 보증 인원
              </label>
              <span className="text-xs text-stone-500 hidden sm:inline">
                (인원 변경 시 모든 웨딩홀 총 견적이 즉시 다시 계산됩니다)
              </span>
            </div>

            {/* Direct Number Input */}
            <div className="flex items-center gap-1 sm:gap-1.5 bg-[#FAF8F5] border border-[#D9D3C7] rounded-lg px-2 sm:px-2.5 py-0.5 sm:py-1 focus-within:ring-2 focus-within:ring-[#4A6B53] focus-within:border-transparent transition-all">
              <input
                id="guest-input"
                type="number"
                min="0"
                max="1000"
                step="10"
                value={guestCount || ''}
                onChange={handleNumberChange}
                className="w-12 sm:w-16 text-right font-mono font-bold text-sm sm:text-base text-[#284232] bg-transparent outline-none"
              />
              <span className="text-xs sm:text-sm font-medium text-stone-600">명</span>
            </div>
          </div>

          {/* Slider */}
          <div className="flex items-center gap-2.5 sm:gap-4">
            <span className="text-[11px] sm:text-xs font-mono text-stone-400">50명</span>
            <input
              type="range"
              min="50"
              max="600"
              step="10"
              value={guestCount}
              onChange={handleSliderChange}
              aria-label="보증 인원 슬라이더"
              className="flex-1 h-2 sm:h-2.5 bg-[#EAE5DC] rounded-lg appearance-none cursor-pointer accent-[#4A6B53] focus:outline-hidden"
            />
            <span className="text-[11px] sm:text-xs font-mono text-stone-400">600명</span>
          </div>

          {/* Quick Preset Buttons */}
          <div className="flex items-center gap-1 sm:gap-1.5 mt-1.5 sm:mt-2.5 flex-wrap">
            <span className="text-[11px] sm:text-xs text-stone-400 mr-0.5 sm:mr-1 hidden xs:inline">빠른 선택:</span>
            {presets.map((p) => (
              <button
                key={p}
                onClick={() => onGuestCountChange(p)}
                className={`px-2 py-0.5 sm:px-2.5 sm:py-1 text-[11px] sm:text-xs font-medium rounded-md transition-colors ${
                  guestCount === p
                    ? 'bg-[#4A6B53] text-white shadow-xs'
                    : 'bg-[#F4F1EA] text-stone-600 hover:bg-[#EAE5DC]'
                }`}
              >
                {p}명
              </button>
            ))}
          </div>
        </div>

        {/* Right: Live Calculation KPI Summary Cards */}
        <div className="grid grid-cols-3 gap-1.5 sm:gap-3 shrink-0 lg:border-l lg:border-[#E7E2D9] lg:pl-6">
          <div className="bg-[#FAF8F5] border border-[#E7E2D9] rounded-lg sm:rounded-xl p-2 sm:p-3 flex flex-col justify-between">
            <div className="flex items-center gap-1 text-[10px] sm:text-xs text-stone-500 whitespace-nowrap">
              <ArrowDownCircle className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-emerald-600 shrink-0" />
              <span className="truncate">최저 견적</span>
            </div>
            <div className="mt-0.5 sm:mt-1">
              <span className="text-xs sm:text-lg font-bold font-mono text-emerald-700 tabular-nums whitespace-nowrap">
                {formatManwon(minTotal)}
              </span>
              <p className="hidden sm:block text-[11px] text-stone-400 mt-0.5">
                {minTotal.toLocaleString('ko-KR')}원
              </p>
            </div>
          </div>

          <div className="bg-[#FAF8F5] border border-[#E7E2D9] rounded-lg sm:rounded-xl p-2 sm:p-3 flex flex-col justify-between">
            <div className="flex items-center gap-1 text-[10px] sm:text-xs text-stone-500 whitespace-nowrap">
              <ArrowUpCircle className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-stone-400 shrink-0" />
              <span className="truncate">최고 견적</span>
            </div>
            <div className="mt-0.5 sm:mt-1">
              <span className="text-xs sm:text-lg font-bold font-mono text-stone-800 tabular-nums whitespace-nowrap">
                {formatManwon(maxTotal)}
              </span>
              <p className="hidden sm:block text-[11px] text-stone-400 mt-0.5">
                {maxTotal.toLocaleString('ko-KR')}원
              </p>
            </div>
          </div>

          <div className="bg-[#FAF8F5] border border-[#E7E2D9] rounded-lg sm:rounded-xl p-2 sm:p-3 flex flex-col justify-between">
            <div className="flex items-center gap-1 text-[10px] sm:text-xs text-stone-500 whitespace-nowrap">
              <Calculator className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-[#4A6B53] shrink-0" />
              <span className="truncate">평균 식대</span>
            </div>
            <div className="mt-0.5 sm:mt-1">
              <span className="text-xs sm:text-lg font-bold font-mono text-stone-800 tabular-nums whitespace-nowrap">
                {formatManwon(avgMeal)}
              </span>
              <p className="hidden sm:block text-[11px] text-stone-400 mt-0.5">
                {avgMeal.toLocaleString('ko-KR')}원
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
