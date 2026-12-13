import { WeddingHall } from '../types/wedding';

/**
 * Format a number to Korean Won string with commas (e.g. 1,200,000원)
 */
export function formatKRW(amount: number): string {
  if (isNaN(amount) || amount === null || amount === undefined) return '0원';
  return `${amount.toLocaleString('ko-KR')}원`;
}

/**
 * Format amount into Korean '만원' unit representation
 * e.g. 1,200,000 -> "120만원"
 * e.g. 35,500,000 -> "3,550만원"
 * e.g. 105,000,000 -> "1억 500만원"
 */
export function formatManwon(amount: number): string {
  if (isNaN(amount) || amount === null || amount === undefined || amount === 0) {
    return '0원';
  }

  const isNegative = amount < 0;
  const absAmount = Math.abs(amount);

  if (absAmount < 10000) {
    const raw = `${absAmount.toLocaleString('ko-KR')}원`;
    return isNegative ? `-${raw}` : raw;
  }

  const eok = Math.floor(absAmount / 100000000);
  const remainderAfterEok = absAmount % 100000000;
  const manwonValue = remainderAfterEok / 10000;

  let result = '';

  if (eok > 0) {
    result += `${eok}억 `;
  }

  if (manwonValue > 0) {
    const rounded = Math.round(manwonValue * 100) / 100;
    const parts = rounded.toString().split('.');
    const integerPart = Number(parts[0]).toLocaleString('ko-KR');
    const decimalPart = parts[1] ? `.${parts[1]}` : '';
    result += `${integerPart}${decimalPart}만`;
  }

  result = result.trim() + '원';

  return isNegative ? `-${result}` : result;
}

/**
 * Combined display for money: e.g. "1,200,000원 (120만원)"
 */
export function formatCurrencyDetailed(amount: number): {
  raw: string;
  manwon: string;
  combined: string;
} {
  const raw = formatKRW(amount);
  const manwon = formatManwon(amount);
  return {
    raw,
    manwon,
    combined: `${raw} (${manwon})`,
  };
}

/**
 * Calculate total cost of a wedding hall given guarantee guest count:
 * Total = rentalFee + (mealCost * guestCount) + sum(additionalCosts)
 */
export function calculateTotalCost(hall: WeddingHall, guestCount: number): number {
  const rental = Number(hall.rentalFee) || 0;
  const mealUnit = Number(hall.mealCost) || 0;
  const guests = Math.max(0, Number(guestCount) || 0);

  const mealTotal = mealUnit * guests;
  
  const additionalTotal = (hall.additionalCosts || []).reduce((acc, item) => {
    return acc + (Number(item.amount) || 0);
  }, 0);

  return rental + mealTotal + additionalTotal;
}

/**
 * Calculate meal cost only for guest count
 */
export function calculateMealTotal(hall: WeddingHall, guestCount: number): number {
  const mealUnit = Number(hall.mealCost) || 0;
  const guests = Math.max(0, Number(guestCount) || 0);
  return mealUnit * guests;
}

/**
 * Calculate total of additional costs
 */
export function calculateAdditionalTotal(hall: WeddingHall): number {
  return (hall.additionalCosts || []).reduce((acc, item) => {
    return acc + (Number(item.amount) || 0);
  }, 0);
}

function parseLocalDate(dateStr?: string): Date | null {
  if (!dateStr) return null;
  const parts = dateStr.split('-').map(Number);
  if (parts.length === 3 && !parts.some(isNaN)) {
    const [y, m, d] = parts;
    const date = new Date(y, m - 1, d);
    return isNaN(date.getTime()) ? null : date;
  }
  const fallback = new Date(dateStr);
  return isNaN(fallback.getTime()) ? null : fallback;
}

/**
 * Format date string (YYYY-MM-DD) into readable Korean format
 * e.g., "2026.11.14(토)"
 */
export function formatKoreanDate(dateStr?: string): string {
  if (!dateStr) return '-';
  try {
    const date = parseLocalDate(dateStr);
    if (!date) return dateStr;

    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');

    const dayNames = ['일', '월', '화', '수', '목', '금', '토'];
    const dayName = dayNames[date.getDay()];

    return `${year}.${month}.${day}(${dayName})`;
  } catch {
    return dateStr;
  }
}

/**
 * Format time string (HH:mm) into readable Korean AM/PM format
 * e.g., "08:00" -> "오전 8시", "13:00" -> "오후 1시", "13:30" -> "오후 1시 30분"
 */
export function formatKoreanTime(timeStr?: string): string {
  if (!timeStr) return '';
  const parts = timeStr.split(':').map(Number);
  if (parts.length < 2 || isNaN(parts[0]) || isNaN(parts[1])) return '';
  const [hour24, minute] = parts;
  const period = hour24 < 12 ? '오전' : '오후';
  const hour12 = hour24 % 12 === 0 ? 12 : hour24 % 12;
  return minute === 0 ? `${period} ${hour12}시` : `${period} ${hour12}시 ${minute}분`;
}

/**
 * Format visit date & time into e.g. "2026.12.13(일) 오후 1시"
 */
export function formatVisitDateTime(dateStr?: string, timeStr?: string): string {
  if (!dateStr) return '';
  const datePart = formatKoreanDate(dateStr);
  const timePart = formatKoreanTime(timeStr);
  return timePart ? `${datePart} ${timePart}` : datePart;
}

/**
 * Calculate D-Day for a given date string (YYYY-MM-DD)
 */
export function calculateDDay(dateStr?: string): {
  text: string;
  isPast: boolean;
  isToday: boolean;
  days: number;
} | null {
  if (!dateStr) return null;

  try {
    const target = parseLocalDate(dateStr);
    if (!target) return null;

    const today = new Date();
    // Normalize to midnight
    const tMidnight = new Date(target.getFullYear(), target.getMonth(), target.getDate()).getTime();
    const nowMidnight = new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime();

    const diffDays = Math.round((tMidnight - nowMidnight) / (1000 * 60 * 60 * 24));

    if (diffDays === 0) {
      return { text: 'D-Day', isPast: false, isToday: true, days: 0 };
    } else if (diffDays > 0) {
      return { text: `D-${diffDays}`, isPast: false, isToday: false, days: diffDays };
    } else {
      return { text: `D+${Math.abs(diffDays)}`, isPast: true, isToday: false, days: diffDays };
    }
  } catch {
    return null;
  }
}
