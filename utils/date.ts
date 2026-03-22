import dayjs from 'dayjs';

export function localDateString(d = new Date()): string {
  return dayjs(d).format('YYYY-MM-DD');
}

export function parseLocalDate(s: string): dayjs.Dayjs {
  return dayjs(s, 'YYYY-MM-DD');
}

export function minutesToHm(total: number): string {
  const h = Math.floor(total / 60);
  const m = total % 60;
  return `${h}h ${m}m`;
}
