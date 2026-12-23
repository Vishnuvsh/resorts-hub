import type { RoomType } from '../types/resort';

const DAY_MS = 86_400_000;
const keralaCalendar = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit',
});

export function keralaToday(now = new Date()): string {
  const parts = keralaCalendar.formatToParts(now);
  return ['year', 'month', 'day'].map(key => parts.find(part => part.type === key)?.value).join('-');
}

export function calendarDay(value: string): number | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const time = Date.parse(value + 'T00:00:00Z');
  return Number.isFinite(time) && new Date(time).toISOString().slice(0, 10) === value ? time / DAY_MS : null;
}

export function addDays(date: string, days: number): string {
  const day = calendarDay(date);
  return day === null ? '' : new Date((day + days) * DAY_MS).toISOString().slice(0, 10);
}

export function estimateStay(checkIn: string, checkOut: string, guests: number, room: RoomType | undefined) {
  const start = calendarDay(checkIn);
  const end = calendarDay(checkOut);
  if (start === null || end === null || end <= start || !room ||
      !Number.isInteger(guests) || guests < 1 || !Number.isInteger(room.capacity) || room.capacity < 1 ||
      !Number.isFinite(room.pricePerNight) || room.pricePerNight <= 0) return null;
  const nights = end - start;
  const rooms = Math.ceil(guests / room.capacity);
  return { nights, rooms, total: nights * rooms * room.pricePerNight };
}
