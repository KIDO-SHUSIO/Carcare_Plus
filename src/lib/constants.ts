import type { BookingStatus, CarSize, ServiceCategory, ServicePackage, ShopSettings } from '../types/database';

export const CAR_SIZE_OPTIONS: {
  value: CarSize;
  label: string;
  shortLabel: string;
  examples: string;
}[] = [
  {
    value: 'S',
    label: 'Size S — รถเล็ก / Eco Car',
    shortLabel: 'Size S (เล็ก)',
    examples: 'Yaris, Swift, Mirage, Brio, March',
  },
  {
    value: 'M',
    label: 'Size M — รถเก๋ง / Sedan',
    shortLabel: 'Size M (เก๋ง)',
    examples: 'Civic, Altis, Mazda 3, City, Accord',
  },
  {
    value: 'L',
    label: 'Size L — SUV / กระบะ 4 ประตู',
    shortLabel: 'Size L (SUV/กระบะ)',
    examples: 'CR-V, Fortuner, D-Max, Ranger, HR-V',
  },
  {
    value: 'XL',
    label: 'Size XL — รถตู้ / MPV ใหญ่',
    shortLabel: 'Size XL (รถตู้)',
    examples: 'Alphard, Majesty, Staria, Commuter',
  },
];

export const BOOKING_STATUS_META: Record<
  BookingStatus,
  {
    label: string;
    description: string;
    badgeClass: string;
    dotClass: string;
  }
> = {
  pending: {
    label: 'รอยืนยันคิว',
    description: 'รับคำขอจองแล้ว รอแอดมินตรวจสอบและจัดช่องบริการ',
    badgeClass: 'bg-amber-50 text-amber-700 border-amber-200',
    dotClass: 'bg-amber-500',
  },
  confirmed: {
    label: 'ยืนยันคิวแล้ว',
    description: 'คิวของคุณได้รับการยืนยันแล้ว กรุณานำรถมาตามเวลานัด',
    badgeClass: 'bg-sky-50 text-sky-700 border-sky-200',
    dotClass: 'bg-sky-500',
  },
  in_progress: {
    label: 'กำลังล้าง / ดำเนินการ',
    description: 'รถของคุณกำลังเข้ารับบริการอยู่ในช่องล้าง',
    badgeClass: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    dotClass: 'bg-indigo-500',
  },
  completed: {
    label: 'เสร็จสิ้นแล้ว',
    description: 'บริการเสร็จเรียบร้อย พร้อมรับรถ',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    dotClass: 'bg-emerald-500',
  },
  cancelled: {
    label: 'ยกเลิกแล้ว',
    description: 'รายการจองนี้ถูกยกเลิก',
    badgeClass: 'bg-rose-50 text-rose-700 border-rose-200',
    dotClass: 'bg-rose-500',
  },
};

export const SERVICE_CATEGORY_LABELS: Record<ServiceCategory, string> = {
  wash: 'ล้างสี & เคลือบเงา',
  interior: 'ดูแลภายใน & อบโอโซน',
  detailing: 'ขัดสี & ดีเทลลิ่ง',
  coating: 'เคลือบเซรามิก',
};

export function getServicePriceBySize(service: ServicePackage, size: CarSize): number {
  switch (size) {
    case 'S':
      return Number(service.price_s);
    case 'M':
      return Number(service.price_m);
    case 'L':
      return Number(service.price_l);
    case 'XL':
      return Number(service.price_xl);
  }
}

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('th-TH', {
    style: 'currency',
    currency: 'THB',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatThaiDate(dateStr: string): string {
  if (!dateStr) return '-';
  const [y, m, d] = dateStr.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  return date.toLocaleDateString('th-TH', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function getTodayIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function generateTimeSlots(settings: ShopSettings): string[] {
  const [openH, openM] = settings.open_time.split(':').map(Number);
  const [closeH, closeM] = settings.close_time.split(':').map(Number);
  const startMinutes = openH * 60 + openM;
  const endMinutes = closeH * 60 + closeM;
  const interval = settings.slot_interval_minutes || 60;

  const slots: string[] = [];
  for (let mins = startMinutes; mins < endMinutes; mins += interval) {
    const h = String(Math.floor(mins / 60)).padStart(2, '0');
    const m = String(mins % 60).padStart(2, '0');
    slots.push(`${h}:${m}`);
  }
  return slots;
}
