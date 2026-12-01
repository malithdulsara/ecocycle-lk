// Dates, times and numbers the way people read them

// "08:00:00" -> "8:00 AM"
export function formatTime(time: string): string {
  const [hours, minutes] = time.split(':').map(Number);
  const suffix = hours < 12 ? 'AM' : 'PM';
  const hour12 = hours % 12 === 0 ? 12 : hours % 12;
  return `${hour12}:${String(minutes).padStart(2, '0')} ${suffix}`;
}

export function formatTimeRange(start: string, end: string): string {
  return `${formatTime(start)} - ${formatTime(end)}`;
}

// "2026-12-25" -> Date at local midnight (new Date("2026-12-25") would use UTC)
export function parseDate(date: string): Date {
  const [year, month, day] = date.split('-').map(Number);
  return new Date(year, month - 1, day);
}

// A date N days from today as "2026-12-25" (0 = today, 1 = tomorrow)
export function isoDate(daysFromToday = 0): string {
  const date = new Date();
  date.setDate(date.getDate() + daysFromToday);
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

// "2026-12-25" -> "Fri, 25 Dec"
export function formatShortDate(date: string): string {
  return parseDate(date).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
}

// "2026-12-25" -> "Today", "Tomorrow" or "Friday, 25 December"
export function formatDayHeading(date: string): string {
  const diffDays = Math.round((parseDate(date).getTime() - parseDate(isoDate()).getTime()) / 86_400_000);
  if (diffDays === 0) {
    return 'Today';
  }
  if (diffDays === 1) {
    return 'Tomorrow';
  }
  return parseDate(date).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
}

// "2026-11-26T12:37:31Z" -> "26 Nov, 6:07 pm"
export function formatDateTime(instant: string): string {
  return new Date(instant).toLocaleString('en-GB', {
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
}

const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

// "just now", "5 min ago", "3 h ago", "yesterday", "28 Nov"
export function timeAgo(instant: string): string {
  const diff = Date.now() - new Date(instant).getTime();
  if (diff < MINUTE) {
    return 'just now';
  }
  if (diff < HOUR) {
    return `${Math.floor(diff / MINUTE)} min ago`;
  }
  if (diff < DAY) {
    return `${Math.floor(diff / HOUR)} h ago`;
  }
  if (diff < 2 * DAY) {
    return 'yesterday';
  }
  return new Date(instant).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
}

// 12500 -> "12,500"
export function formatPoints(points: number): string {
  return points.toLocaleString('en-US');
}

// 12.5 -> "12.5 kg"
export function formatKg(kg: number): string {
  return `${Number(kg.toFixed(2))} kg`;
}

// ----- Truck arrival time (the same rough formula as the backend's EtaCalculator) -----

const ROAD_FACTOR = 1.3; // roads are about 30% longer than a straight line
const AVERAGE_SPEED_KMH = 15; // a collection truck stops a lot

export function distanceKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function etaMinutes(km: number): number {
  return Math.ceil(((km * ROAD_FACTOR) / AVERAGE_SPEED_KMH) * 60);
}

// 23 -> "about 23 min", 75 -> "about 1 h 15 min"
export function formatEta(minutes: number): string {
  if (minutes <= 1) {
    return 'arriving now';
  }
  if (minutes < 60) {
    return `about ${minutes} min`;
  }
  const rest = minutes % 60;
  return `about ${Math.floor(minutes / 60)} h${rest > 0 ? ` ${rest} min` : ''}`;
}