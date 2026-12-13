import React, { useState, useEffect } from 'react';
import { X, Star, Plus, Trash2, MapPin, ExternalLink, Info, Clock, Check } from 'lucide-react';
import {
  WeddingHall,
  HallStatus,
  AdditionalCostItem,
  STATUS_CONFIG,
  SAME_DAY_BENEFIT_OPTIONS,
} from '../types/wedding';
import { formatManwon, formatKRW, formatVisitDateTime } from '../utils/formatters';

interface HallFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (hallData: Omit<WeddingHall, 'id' | 'createdAt' | 'updatedAt'>, id?: string) => void;
  editingHall: WeddingHall | null;
  roomId: string;
}

export const HallFormModal: React.FC<HallFormModalProps> = ({
  isOpen,
  onClose,
  onSave,
  editingHall,
  roomId,
}) => {
  const [name, setName] = useState('');
  const [nameError, setNameError] = useState(false);
  const [status, setStatus] = useState<HallStatus>('reviewing');
  const [visitDate, setVisitDate] = useState('');
  const [visitTime, setVisitTime] = useState('');
  const [weddingDate, setWeddingDate] = useState('');
  const [location, setLocation] = useState('');
  const [mapUrl, setMapUrl] = useState('');
  const [rentalFee, setRentalFee] = useState<number>(5000000);
  const [mealCost, setMealCost] = useState<number>(70000);
  const [ceremonyDuration, setCeremonyDuration] = useState<number | ''>(90);
  const [selectedBenefits, setSelectedBenefits] = useState<string[]>([]);
  const [isOtherBenefitChecked, setIsOtherBenefitChecked] = useState(false);
  const [customBenefits, setCustomBenefits] = useState<string[]>([]);
  const [customBenefitInput, setCustomBenefitInput] = useState('');
  const [parkingInfo, setParkingInfo] = useState('');
  const [memo, setMemo] = useState('');
  const [rating, setRating] = useState<number>(4);
  const [rejectionReason, setRejectionReason] = useState('');
  const [additionalCosts, setAdditionalCosts] = useState<AdditionalCostItem[]>([]);

  // Populate or reset form on open/edit
  useEffect(() => {
    setNameError(false);
    setCustomBenefitInput('');
    if (editingHall) {
      setName(editingHall.name || '');
      setStatus(editingHall.status || 'reviewing');
      setVisitDate(editingHall.visitDate || '');
      setVisitTime(editingHall.visitTime || '');
      setWeddingDate(editingHall.weddingDate || '');
      setLocation(editingHall.location || '');
      setMapUrl(editingHall.mapUrl || '');
      setRentalFee(editingHall.rentalFee || 0);
      setMealCost(editingHall.mealCost || 0);
      setCeremonyDuration(editingHall.ceremonyDuration || 90);

      const rawBenefits = (editingHall.sameDayBenefit || '')
        .split(/[,\n]+/)
        .map((s) => s.trim())
        .filter(Boolean);
      const presetSet = new Set<string>(SAME_DAY_BENEFIT_OPTIONS);
      const presets = rawBenefits.filter((item) => presetSet.has(item));
      const customs = rawBenefits.filter((item) => !presetSet.has(item));
      setSelectedBenefits(presets);
      setCustomBenefits(customs);
      setIsOtherBenefitChecked(customs.length > 0);

      setParkingInfo(editingHall.parkingInfo || '');
      setMemo(editingHall.memo || '');
      setRejectionReason(editingHall.rejectionReason || '');
      setRating(editingHall.rating || 4);
      setAdditionalCosts(editingHall.additionalCosts || []);
    } else {
      setName('');
      setStatus('reviewing');
      setVisitDate(new Date().toISOString().split('T')[0]);
      setVisitTime('');
      setWeddingDate('');
      setLocation('');
      setMapUrl('');
      setRentalFee(6000000);
      setMealCost(75000);
      setCeremonyDuration(90);
      setSelectedBenefits([]);
      setCustomBenefits([]);
      setIsOtherBenefitChecked(false);
      setParkingInfo('');
      setMemo('');
      setRejectionReason('');
      setRating(4);
      setAdditionalCosts([]);
    }
  }, [editingHall, isOpen]);

  if (!isOpen) return null;

  const handleAddCost = () => {
    setAdditionalCosts([
      ...additionalCosts,
      {
        id: `cost-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
        name: '',
        amount: 500000,
      },
    ]);
  };

  const handleRemoveCost = (id: string) => {
    setAdditionalCosts(additionalCosts.filter((c) => c.id !== id));
  };

  const handleCostChange = (id: string, field: 'name' | 'amount', value: any) => {
    setAdditionalCosts(
      additionalCosts.map((c) => {
        if (c.id === id) {
          return { ...c, [field]: value };
        }
        return c;
      })
    );
  };

  const handleToggleBenefit = (benefit: string) => {
    setSelectedBenefits((prev) =>
      prev.includes(benefit) ? prev.filter((item) => item !== benefit) : [...prev, benefit]
    );
  };

  const handleAddCustomBenefit = () => {
    const trimmed = customBenefitInput.trim();
    if (!trimmed) return;
    if (!customBenefits.includes(trimmed)) {
      setCustomBenefits((prev) => [...prev, trimmed]);
    }
    setCustomBenefitInput('');
  };

  const handleRemoveCustomBenefit = (item: string) => {
    setCustomBenefits((prev) => prev.filter((b) => b !== item));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setNameError(true);
      return;
    }
    setNameError(false);

    const orderedPresets = SAME_DAY_BENEFIT_OPTIONS.filter((opt) =>
      selectedBenefits.includes(opt)
    );
    const pendingCustom =
      isOtherBenefitChecked && customBenefitInput.trim()
        ? [customBenefitInput.trim()]
        : [];
    const activeCustoms = isOtherBenefitChecked
      ? Array.from(new Set([...customBenefits, ...pendingCustom]))
      : [];
    const combinedBenefits = [...orderedPresets, ...activeCustoms].join(', ');

    const payload: Omit<WeddingHall, 'id' | 'createdAt' | 'updatedAt'> = {
      roomId,
      name: name.trim(),
      status,
      visitDate: visitDate || '',
      visitTime: visitTime || '',
      weddingDate: weddingDate.trim() || '',
      location: location.trim(),
      mapUrl: mapUrl.trim() || '',
      rentalFee: Number(rentalFee) || 0,
      mealCost: Number(mealCost) || 0,
      ceremonyDuration: Number(ceremonyDuration) || 0,
      sameDayBenefit: combinedBenefits,
      parkingInfo: parkingInfo.trim(),
      memo: memo.trim(),
      rejectionReason: status === 'rejected' ? rejectionReason.trim() : '',
      rating,
      additionalCosts: additionalCosts.filter((c) => c.name.trim() !== ''),
    };

    onSave(payload, editingHall?.id);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-stone-900/40 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
      <div className="bg-white rounded-3xl border border-[#E7E2D9] max-w-2xl w-full shadow-xl overflow-hidden my-6">
        {/* Modal Header */}
        <div className="px-6 py-4 bg-[#FAF8F5] border-b border-[#E7E2D9] flex items-center justify-between">
          <div className="flex flex-col">
            <h2 className="text-base sm:text-lg font-bold text-stone-900">
              {editingHall ? '웨딩홀 정보 수정' : '새로운 웨딩홀 등록'}
            </h2>
            <p className="text-xs text-stone-500">
              견적과 투어 정보를 기록하여 실시간으로 비교해보세요.
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-stone-400 hover:text-stone-700 hover:bg-[#F2EFE8] rounded-xl transition-colors"
            aria-label="닫기"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-5 max-h-[80vh] overflow-y-auto custom-scrollbar">
          {/* Row 1: Name and Rating */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2 space-y-1.5">
              <label className="text-xs font-semibold text-stone-700">
                웨딩홀 이름 <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (nameError) setNameError(false);
                }}
                placeholder="예: 더 채플 앳 논현 (라포레홀)"
                className={`w-full px-3.5 py-2.5 bg-[#FAF8F5] border rounded-xl text-sm focus:outline-hidden focus:ring-2 transition-all ${
                  nameError
                    ? 'border-rose-400 focus:ring-rose-500'
                    : 'border-[#D9D3C7] focus:ring-[#4A6B53] focus:border-transparent'
                }`}
              />
              {nameError && (
                <p className="text-[11px] text-rose-600 font-medium">웨딩홀 이름을 입력해주세요.</p>
              )}
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-stone-700">총평 평점</label>
              <div className="flex items-center gap-1 h-[42px] px-3 bg-[#FAF8F5] border border-[#D9D3C7] rounded-xl">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    type="button"
                    key={star}
                    onClick={() => setRating(star)}
                    className="p-1 focus:outline-hidden"
                  >
                    <Star
                      className={`w-5 h-5 transition-colors ${
                        star <= rating
                          ? 'fill-amber-400 text-amber-400'
                          : 'text-stone-300'
                      }`}
                    />
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Row 2: Status */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-stone-700">진행 상태</label>
            <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
              {(['reviewing', 'scheduled', 'visited', 'contracted', 'rejected'] as HallStatus[]).map(
                (st) => {
                  const cfg = STATUS_CONFIG[st];
                  const isSelected = status === st;
                  return (
                    <button
                      type="button"
                      key={st}
                      onClick={() => setStatus(st)}
                      className={`px-3 py-2 text-xs font-semibold rounded-xl border transition-all text-center ${
                        isSelected
                          ? `${cfg.bgClass} ${cfg.textClass} ${cfg.borderClass} ring-2 ring-stone-900/10 shadow-xs font-bold`
                          : 'bg-white text-stone-600 border-[#D9D3C7] hover:bg-[#FAF8F5]'
                      }`}
                    >
                      {cfg.label}
                    </button>
                  );
                }
              )}
            </div>

            {(status === 'scheduled' || status === 'visited') && (
              <div className="pt-2 animate-fade-in p-3.5 bg-[#FAF8F5] border border-[#E7E2D9] rounded-2xl space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-xs font-semibold text-stone-700">
                    {status === 'scheduled' ? '방문 예정 일시' : '방문 완료 일시'}
                  </label>
                  {visitDate && (
                    <span className="text-[11px] font-medium text-[#4A6B53] tabular-nums">
                      표기: {formatVisitDateTime(visitDate, visitTime)}
                    </span>
                  )}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="date"
                    value={visitDate}
                    onChange={(e) => setVisitDate(e.target.value)}
                    className="w-full px-3.5 py-2 bg-white border border-[#D9D3C7] rounded-xl text-sm focus:outline-hidden focus:ring-2 focus:ring-[#4A6B53] focus:border-transparent"
                  />
                  <input
                    type="time"
                    value={visitTime}
                    onChange={(e) => setVisitTime(e.target.value)}
                    className="w-full px-3.5 py-2 bg-white border border-[#D9D3C7] rounded-xl text-sm focus:outline-hidden focus:ring-2 focus:ring-[#4A6B53] focus:border-transparent"
                  />
                </div>
              </div>
            )}

            {status === 'rejected' && (
              <div className="pt-2 animate-fade-in space-y-1">
                <label className="text-xs font-semibold text-rose-700 block">
                  탈락 사유 <span className="text-stone-400 font-normal">(필수 기록)</span>
                </label>
                <input
                  type="text"
                  required={status === 'rejected'}
                  value={rejectionReason}
                  onChange={(e) => setRejectionReason(e.target.value)}
                  placeholder="예: 식대 예산 초과, 골든타임 마감, 주차 불편 등..."
                  className="w-full px-3.5 py-2 bg-rose-50/60 border border-rose-200 rounded-xl text-xs sm:text-sm text-stone-800 focus:outline-hidden focus:ring-2 focus:ring-rose-500/40"
                />
              </div>
            )}
          </div>

          {/* Row 3: Rental Fee and Meal Cost */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 bg-[#F7F5F0] rounded-2xl border border-[#E7E2D9]">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-stone-800">
                  대관료 (원) <span className="text-rose-500">*</span>
                </label>
                <span className="text-xs font-mono font-bold text-[#4A6B53]">
                  {formatManwon(rentalFee)}
                </span>
              </div>
              <input
                type="number"
                min="0"
                step="100000"
                value={rentalFee || ''}
                onChange={(e) => setRentalFee(Number(e.target.value))}
                placeholder="5000000"
                className="w-full px-3.5 py-2.5 bg-white border border-[#D9D3C7] rounded-xl text-sm font-mono font-medium focus:outline-hidden focus:ring-2 focus:ring-[#4A6B53] focus:border-transparent"
              />
              <p className="text-[11px] text-stone-500 font-mono text-right">
                {rentalFee ? formatKRW(rentalFee) : '0원'}
              </p>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-stone-800">
                  1인 식대(대인기준) (원) <span className="text-rose-500">*</span>
                </label>
                <span className="text-xs font-mono font-bold text-[#4A6B53]">
                  {formatManwon(mealCost)}
                </span>
              </div>
              <input
                type="number"
                min="0"
                step="1000"
                value={mealCost || ''}
                onChange={(e) => setMealCost(Number(e.target.value))}
                placeholder="75000"
                className="w-full px-3.5 py-2.5 bg-white border border-[#D9D3C7] rounded-xl text-sm font-mono font-medium focus:outline-hidden focus:ring-2 focus:ring-[#4A6B53] focus:border-transparent"
              />
              <p className="text-[11px] text-stone-500 font-mono text-right">
                {mealCost ? formatKRW(mealCost) : '0원'}
              </p>
            </div>
          </div>

          {/* Row 4: Dates */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {status !== 'scheduled' && status !== 'visited' && (
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-stone-700">방문 날짜 · 시간</label>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="date"
                    value={visitDate}
                    onChange={(e) => setVisitDate(e.target.value)}
                    className="w-full px-3 py-2.5 bg-[#FAF8F5] border border-[#D9D3C7] rounded-xl text-xs sm:text-sm focus:outline-hidden focus:ring-2 focus:ring-[#4A6B53] focus:border-transparent"
                  />
                  <input
                    type="time"
                    value={visitTime}
                    onChange={(e) => setVisitTime(e.target.value)}
                    className="w-full px-3 py-2.5 bg-[#FAF8F5] border border-[#D9D3C7] rounded-xl text-xs sm:text-sm focus:outline-hidden focus:ring-2 focus:ring-[#4A6B53] focus:border-transparent"
                  />
                </div>
              </div>
            )}

            <div className={`space-y-1.5 ${status === 'scheduled' || status === 'visited' ? 'sm:col-span-2' : ''}`}>
              <label className="text-xs font-semibold text-stone-700">
                예식 예약 날짜 <span className="text-stone-400 font-normal">(선택)</span>
              </label>
              <input
                type="date"
                value={weddingDate}
                onChange={(e) => setWeddingDate(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-[#FAF8F5] border border-[#D9D3C7] rounded-xl text-sm focus:outline-hidden focus:ring-2 focus:ring-[#4A6B53] focus:border-transparent"
              />
            </div>
          </div>

          {/* Row 5: Location and Map URL */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-stone-700">위치 / 주소</label>
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="예: 서울 강남구 논현로 549"
                className="w-full px-3.5 py-2.5 bg-[#FAF8F5] border border-[#D9D3C7] rounded-xl text-sm focus:outline-hidden focus:ring-2 focus:ring-[#4A6B53] focus:border-transparent"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-stone-700">지도 링크 URL</label>
              <input
                type="url"
                value={mapUrl}
                onChange={(e) => setMapUrl(e.target.value)}
                placeholder="https://map.naver.com/..."
                className="w-full px-3.5 py-2.5 bg-[#FAF8F5] border border-[#D9D3C7] rounded-xl text-sm focus:outline-hidden focus:ring-2 focus:ring-[#4A6B53] focus:border-transparent"
              />
            </div>
          </div>

          {/* Row 6: Additional Costs (꽃장식, 연출료, 원판 등) */}
          <div className="space-y-2 p-4 bg-[#FAF8F5] rounded-2xl border border-[#E7E2D9]">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-xs font-bold text-stone-800">선택 부가비용 옵션</span>
                <p className="text-[11px] text-stone-500">
                  꽃장식, 본식스냅, 연출료 등 추가 필수 항목을 입력하세요.
                </p>
              </div>
              <button
                type="button"
                onClick={handleAddCost}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-[#4A6B53] bg-white border border-[#D9D3C7] hover:bg-[#F2EFE8] rounded-lg transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>항목 추가</span>
              </button>
            </div>

            {additionalCosts.length > 0 && (
              <div className="space-y-2 mt-2">
                {additionalCosts.map((item) => (
                  <div key={item.id} className="flex items-center gap-2">
                    <input
                      type="text"
                      placeholder="항목명 (예: 생화 꽃장식)"
                      value={item.name}
                      onChange={(e) => handleCostChange(item.id, 'name', e.target.value)}
                      className="flex-1 px-3 py-1.5 text-xs bg-white border border-[#D9D3C7] rounded-lg focus:outline-hidden focus:ring-1 focus:ring-[#4A6B53]"
                    />
                    <div className="w-32 flex items-center bg-white border border-[#D9D3C7] rounded-lg px-2 py-1.5 focus-within:ring-1 focus-within:ring-[#4A6B53]">
                      <input
                        type="number"
                        min="0"
                        step="10000"
                        value={item.amount || ''}
                        onChange={(e) =>
                          handleCostChange(item.id, 'amount', Number(e.target.value))
                        }
                        className="w-full text-right text-xs font-mono font-bold outline-hidden"
                      />
                      <span className="text-[11px] text-stone-500 ml-1">원</span>
                    </div>
                    <span className="text-xs font-mono text-[#4A6B53] w-20 text-right">
                      {formatManwon(item.amount)}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleRemoveCost(item.id)}
                      className="p-1.5 text-stone-400 hover:text-rose-600 rounded-md"
                      title="항목 삭제"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Row: Ceremony Duration (예식시간) */}
          <div className="space-y-2.5 p-4 bg-[#F7F5F0] rounded-2xl border border-[#E7E2D9]">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-[#4A6B53]" />
                <label className="text-xs font-bold text-stone-800">예식간격</label>
              </div>
              <span className="text-xs font-mono font-bold text-[#4A6B53]">
                {ceremonyDuration ? `${ceremonyDuration}분 간격` : '미정'}
              </span>
            </div>
            <p className="text-[11px] text-stone-500">
              해당 웨딩홀의 예식 간격(분)을 설정하세요.
            </p>
            {/* Quick chips */}
            <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
              {[60, 70, 80, 90, 100, 120, 180].map((mins) => (
                <button
                  type="button"
                  key={mins}
                  onClick={() => setCeremonyDuration(mins)}
                  className={`px-2.5 py-1 text-xs font-semibold rounded-lg border transition-all cursor-pointer ${
                    ceremonyDuration === mins
                      ? 'bg-[#4A6B53] text-white border-[#4A6B53] shadow-xs'
                      : 'bg-white text-stone-600 border-[#D9D3C7] hover:bg-[#FAF8F5]'
                  }`}
                >
                  {mins === 180 ? '180분 (3시간)' : `${mins}분`}
                </button>
              ))}
            </div>
            {/* Direct Input */}
            <div className="flex items-center gap-2 pt-1">
              <span className="text-xs text-stone-500 whitespace-nowrap">직접 입력:</span>
              <div className="flex items-center bg-white border border-[#D9D3C7] rounded-xl px-3 py-1.5 focus-within:ring-2 focus-within:ring-[#4A6B53]">
                <input
                  type="number"
                  min="30"
                  max="360"
                  step="10"
                  value={ceremonyDuration || ''}
                  onChange={(e) => setCeremonyDuration(e.target.value ? Number(e.target.value) : '')}
                  placeholder="90"
                  className="w-20 text-xs sm:text-sm font-mono font-bold text-stone-800 outline-hidden"
                />
                <span className="text-xs text-stone-500 font-medium">분</span>
              </div>
            </div>
          </div>

          {/* Row: Same-day Contract Benefit (당일 계약 서비스) */}
          <div className="space-y-2.5 p-4 bg-[#FAF8F5] rounded-2xl border border-[#E7E2D9]">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-stone-800">당일 계약 서비스</label>
              <span className="text-[11px] font-medium text-[#4A6B53]">
                {selectedBenefits.length + (isOtherBenefitChecked ? customBenefits.length : 0)}개 선택됨
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {SAME_DAY_BENEFIT_OPTIONS.map((option) => {
                const isChecked = selectedBenefits.includes(option);
                return (
                  <label
                    key={option}
                    className={`flex items-center gap-2 px-3 py-2 rounded-xl border text-xs font-medium cursor-pointer transition-all select-none ${
                      isChecked
                        ? 'bg-[#EDF5EF] border-[#7AA686] text-[#284232] font-semibold'
                        : 'bg-white border-[#D9D3C7] text-stone-700 hover:bg-[#F4F1EA]'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={isChecked}
                      onChange={() => handleToggleBenefit(option)}
                      className="sr-only"
                    />
                    <span
                      className={`w-4 h-4 rounded-sm border flex items-center justify-center shrink-0 transition-colors ${
                        isChecked
                          ? 'bg-[#4A6B53] border-[#4A6B53] text-white'
                          : 'bg-white border-stone-300'
                      }`}
                    >
                      {isChecked && <Check className="w-3 h-3 stroke-[3]" />}
                    </span>
                    <span className="truncate">{option}</span>
                  </label>
                );
              })}

              {/* 기타 (추가 기능) checkbox */}
              <label
                className={`flex items-center gap-2 px-3 py-2 rounded-xl border text-xs font-medium cursor-pointer transition-all select-none ${
                  isOtherBenefitChecked
                    ? 'bg-[#EDF5EF] border-[#7AA686] text-[#284232] font-semibold'
                    : 'bg-white border-[#D9D3C7] text-stone-700 hover:bg-[#F4F1EA]'
                }`}
              >
                <input
                  type="checkbox"
                  checked={isOtherBenefitChecked}
                  onChange={(e) => setIsOtherBenefitChecked(e.target.checked)}
                  className="sr-only"
                />
                <span
                  className={`w-4 h-4 rounded-sm border flex items-center justify-center shrink-0 transition-colors ${
                    isOtherBenefitChecked
                      ? 'bg-[#4A6B53] border-[#4A6B53] text-white'
                      : 'bg-white border-stone-300'
                  }`}
                >
                  {isOtherBenefitChecked && <Check className="w-3 h-3 stroke-[3]" />}
                </span>
                <span>기타 (직접 추가)</span>
              </label>
            </div>

            {isOtherBenefitChecked && (
              <div className="pt-2 space-y-2 border-t border-[#E7E2D9]">
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={customBenefitInput}
                    onChange={(e) => setCustomBenefitInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddCustomBenefit();
                      }
                    }}
                    placeholder="추가할 서비스 입력 (예: 대관료 100만원 할인, 시식권 무료)"
                    className="flex-1 px-3 py-2 bg-white border border-[#D9D3C7] rounded-xl text-xs focus:outline-hidden focus:ring-2 focus:ring-[#4A6B53] focus:border-transparent"
                  />
                  <button
                    type="button"
                    onClick={handleAddCustomBenefit}
                    className="inline-flex items-center gap-1 px-3 py-2 text-xs font-semibold text-white bg-[#4A6B53] hover:bg-[#3B5643] rounded-xl transition-colors shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>추가</span>
                  </button>
                </div>

                {customBenefits.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {customBenefits.map((item) => (
                      <span
                        key={item}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-white border border-[#D9D3C7] rounded-lg text-xs text-stone-700"
                      >
                        <span>{item}</span>
                        <button
                          type="button"
                          onClick={() => handleRemoveCustomBenefit(item)}
                          className="text-stone-400 hover:text-rose-600 transition-colors"
                          aria-label={`${item} 삭제`}
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Row 7: Parking Info */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-stone-700">주차 정보</label>
            <input
              type="text"
              value={parkingInfo}
              onChange={(e) => setParkingInfo(e.target.value)}
              placeholder="예: 지하 300대 가능, 하객 2시간 무료 주차 지원"
              className="w-full px-3.5 py-2.5 bg-[#FAF8F5] border border-[#D9D3C7] rounded-xl text-sm focus:outline-hidden focus:ring-2 focus:ring-[#4A6B53] focus:border-transparent"
            />
          </div>

          {/* Row 8: Memo */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-stone-700">기타 메모 / 상담 내용</label>
            <textarea
              rows={3}
              value={memo}
              onChange={(e) => setMemo(e.target.value)}
              placeholder="홀 분위기, 시식 후기, 장단점 등 자유롭게 기록..."
              className="w-full px-3.5 py-2.5 bg-[#FAF8F5] border border-[#D9D3C7] rounded-xl text-sm focus:outline-hidden focus:ring-2 focus:ring-[#4A6B53] focus:border-transparent"
            />
          </div>

          {/* Modal Footer Buttons */}
          <div className="pt-4 border-t border-[#E7E2D9] flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 text-xs sm:text-sm font-semibold text-stone-600 hover:text-stone-900 bg-stone-100 hover:bg-stone-200 rounded-xl transition-colors"
            >
              취소
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 text-xs sm:text-sm font-semibold text-white bg-[#4A6B53] hover:bg-[#3B5643] rounded-xl shadow-xs transition-colors"
            >
              {editingHall ? '수정 완료' : '웨딩홀 저장'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
