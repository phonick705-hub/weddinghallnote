import React from 'react';
import { Search, Table, LayoutGrid, ArrowUpDown, X } from 'lucide-react';
import { HallStatus, STATUS_CONFIG, SortKey, SortOrder } from '../types/wedding';

interface FilterBarProps {
  searchQuery: string;
  onSearchChange: (query: string) => void;
  selectedStatus: HallStatus | 'all';
  onStatusChange: (status: HallStatus | 'all') => void;
  statusCounts: Record<HallStatus | 'all', number>;
  sortKey: SortKey;
  sortOrder: SortOrder;
  onSortChange: (key: SortKey, order: SortOrder) => void;
  viewMode: 'table' | 'card';
  onViewModeChange: (mode: 'table' | 'card') => void;
}

export const FilterBar: React.FC<FilterBarProps> = ({
  searchQuery,
  onSearchChange,
  selectedStatus,
  onStatusChange,
  statusCounts,
  sortKey,
  sortOrder,
  onSortChange,
  viewMode,
  onViewModeChange,
}) => {
  const statuses: Array<{ id: HallStatus | 'all'; label: string }> = [
    { id: 'all', label: '전체' },
    { id: 'reviewing', label: STATUS_CONFIG.reviewing.label },
    { id: 'scheduled', label: STATUS_CONFIG.scheduled.label },
    { id: 'visited', label: STATUS_CONFIG.visited.label },
    { id: 'contracted', label: STATUS_CONFIG.contracted.label },
    { id: 'rejected', label: STATUS_CONFIG.rejected.label },
  ];

  const sortOptions: Array<{ key: SortKey; order: SortOrder; label: string }> = [
    { key: 'visitDate', order: 'asc', label: '방문일 가까운 순 (추천)' },
    { key: 'totalCost', order: 'asc', label: '예상 총액 낮은 순' },
    { key: 'totalCost', order: 'desc', label: '예상 총액 높은 순' },
    { key: 'ceremonyDuration', order: 'desc', label: '예식간격 긴 순 (여유로운 순)' },
    { key: 'ceremonyDuration', order: 'asc', label: '예식간격 짧은 순' },
    { key: 'rating', order: 'desc', label: '총평 평점 높은 순' },
    { key: 'mealCost', order: 'asc', label: '1인 식대(대인기준) 낮은 순' },
    { key: 'rentalFee', order: 'asc', label: '대관료 낮은 순' },
    { key: 'name', order: 'asc', label: '이름 가나다순' },
  ];

  const currentSortValue = `${sortKey}-${sortOrder}`;

  return (
    <div className="bg-[#FAF8F5] border-b border-[#E7E2D9] py-2.5 sm:py-4 px-3 sm:px-6 lg:px-8 space-y-2 sm:space-y-3">
      <div className="max-w-7xl mx-auto flex flex-col md:flex-row md:items-center justify-between gap-2 sm:gap-3">
        {/* Left: Search input */}
        <div className="relative flex-1 md:max-w-md">
          <Search className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="웨딩홀 이름, 위치, 메모 검색..."
            className="w-full pl-8 sm:pl-9 pr-8 py-1.5 sm:py-2 bg-white border border-[#D9D3C7] rounded-xl text-xs sm:text-sm text-stone-800 placeholder-stone-400 focus:outline-hidden focus:ring-2 focus:ring-[#4A6B53] focus:border-transparent transition-all"
          />
          {searchQuery && (
            <button
              onClick={() => onSearchChange('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-600 p-0.5"
              aria-label="검색어 지우기"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Right: Sort Dropdown & View Mode Switcher */}
        <div className="flex items-center justify-between md:justify-end gap-2 sm:gap-2.5">
          {/* Sort Selector */}
          <div className="relative flex items-center bg-white border border-[#D9D3C7] rounded-xl px-2.5 sm:px-3 py-1.5 sm:py-2 text-xs sm:text-sm min-w-0 flex-1 md:flex-initial">
            <ArrowUpDown className="w-3.5 h-3.5 text-stone-500 mr-1.5 sm:mr-2 shrink-0" />
            <select
              value={currentSortValue}
              onChange={(e) => {
                const [k, o] = e.target.value.split('-') as [SortKey, SortOrder];
                onSortChange(k, o);
              }}
              className="bg-transparent text-stone-800 text-xs sm:text-sm font-medium focus:outline-hidden cursor-pointer w-full truncate"
            >
              {sortOptions.map((opt) => (
                <option key={`${opt.key}-${opt.order}`} value={`${opt.key}-${opt.order}`}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          {/* View Mode Toggle */}
          <div className="flex items-center p-0.5 sm:p-1 bg-[#EAE5DC] rounded-xl border border-[#D9D3C7] shrink-0">
            <button
              onClick={() => onViewModeChange('table')}
              className={`flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3 py-1 sm:py-1.5 text-[11px] sm:text-xs font-semibold rounded-lg transition-all whitespace-nowrap ${
                viewMode === 'table'
                  ? 'bg-white text-[#284232] shadow-xs'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
              title="표로 보기"
            >
              <Table className="w-3.5 h-3.5" />
              <span>표 보기</span>
            </button>
            <button
              onClick={() => onViewModeChange('card')}
              className={`flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3 py-1 sm:py-1.5 text-[11px] sm:text-xs font-semibold rounded-lg transition-all whitespace-nowrap ${
                viewMode === 'card'
                  ? 'bg-white text-[#284232] shadow-xs'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
              title="카드로 보기"
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span>카드 보기</span>
            </button>
          </div>
        </div>
      </div>

      {/* Status Segmented Filter Bar */}
      <div className="max-w-7xl mx-auto flex items-center gap-1.5 overflow-x-auto pb-0.5 custom-scrollbar">
        {statuses.map((s) => {
          const isSelected = selectedStatus === s.id;
          const count = statusCounts[s.id] || 0;
          return (
            <button
              key={s.id}
              onClick={() => onStatusChange(s.id)}
              className={`flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3 py-1 sm:py-1.5 text-[11px] sm:text-xs font-medium rounded-lg whitespace-nowrap transition-colors shrink-0 ${
                isSelected
                  ? 'bg-[#4A6B53] text-white shadow-xs'
                  : 'bg-white text-stone-600 hover:bg-[#F2EFE8] border border-[#E7E2D9]'
              }`}
            >
              <span>{s.label}</span>
              <span
                className={`text-[10px] sm:text-[11px] px-1.5 py-0.2 rounded-full font-mono ${
                  isSelected ? 'bg-[#3B5643] text-emerald-100' : 'bg-stone-100 text-stone-500'
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
