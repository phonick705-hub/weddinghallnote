export type HallStatus = 'reviewing' | 'scheduled' | 'visited' | 'rejected' | 'contracted';

export interface AdditionalCostItem {
  id: string;
  name: string;
  amount: number;
}

export interface WeddingHall {
  id: string;
  roomId: string;
  name: string;
  status: HallStatus;
  visitDate: string;           // YYYY-MM-DD
  visitTime?: string;          // HH:mm
  weddingDate?: string;        // YYYY-MM-DD
  location: string;
  mapUrl?: string;             // Naver / Kakao / Google Map URL
  rentalFee: number;           // KRW
  mealCost: number;            // KRW
  ceremonyDuration?: number;   // Ceremony duration/interval in minutes (예식간격 e.g. 70, 90, 120, 180)
  sameDayBenefit?: string;     // 당일 계약 서비스
  parkingInfo: string;
  memo: string;
  rejectionReason?: string;
  rating: number;              // 1 ~ 5
  additionalCosts?: AdditionalCostItem[];
  createdAt: number;
  updatedAt: number;
}

export interface RoomSettings {
  id: string;
  name?: string;
  guaranteeGuestCount: number;
  createdBy?: string;
  createdAt?: number;
  updatedAt: number;
}

export const ADMIN_EMAIL = 'phonick705@gmail.com';
export const SAMPLE_ROOM_ID = 'SAMPLE';

export function isSampleRoom(roomId?: string | null): boolean {
  return (roomId || '').trim().toUpperCase() === SAMPLE_ROOM_ID;
}

export function isAdminUser(
  user: { email?: string | null; emailVerified?: boolean } | null | undefined
): boolean {
  if (!user || !user.email) return false;
  return user.email.toLowerCase() === ADMIN_EMAIL && user.emailVerified !== false;
}

export type SortKey = 'totalCost' | 'visitDate' | 'rating' | 'rentalFee' | 'mealCost' | 'name' | 'createdAt' | 'ceremonyDuration';
export type SortOrder = 'asc' | 'desc';

export const SAME_DAY_BENEFIT_OPTIONS = [
  '전문사회자',
  '본식스냅',
  'DVD',
  '포토테이블',
  '웨딩컨시어지',
  '신부대기실 케이터링',
  '축가',
  '청첩장',
] as const;

export interface StatusConfig {
  label: string;
  bgClass: string;
  textClass: string;
  borderClass: string;
  dotColor: string;
  description: string;
}

export const STATUS_CONFIG: Record<HallStatus, StatusConfig> = {
  reviewing: {
    label: '검토중',
    bgClass: 'bg-stone-100',
    textClass: 'text-stone-700',
    borderClass: 'border-stone-200',
    dotColor: '#78716C',
    description: '후보군으로 등록하여 조사 중인 단계',
  },
  scheduled: {
    label: '방문예정',
    bgClass: 'bg-emerald-50',
    textClass: 'text-emerald-800',
    borderClass: 'border-emerald-200',
    dotColor: '#059669',
    description: '상담 및 홀 투어 예약 완료',
  },
  visited: {
    label: '방문완료',
    bgClass: 'bg-amber-50',
    textClass: 'text-amber-800',
    borderClass: 'border-amber-200',
    dotColor: '#D97706',
    description: '직접 방문 후 견적 상담 완료',
  },
  contracted: {
    label: '계약완료',
    bgClass: 'bg-[#EAF1EC]',
    textClass: 'text-[#284232]',
    borderClass: 'border-[#BDD3C2]',
    dotColor: '#284232',
    description: '최종 결정 및 계약 진행',
  },
  rejected: {
    label: '탈락',
    bgClass: 'bg-rose-50/70',
    textClass: 'text-rose-700',
    borderClass: 'border-rose-200',
    dotColor: '#E11D48',
    description: '조건 불일치로 후보 제외',
  },
};
