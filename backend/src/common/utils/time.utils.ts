import { BadRequestException } from '@nestjs/common';

export const MINUTE_MS = 60_000;

export function parseTimeToMinutes(time: string): number {
  const match = /^(\d{1,2}):(\d{2})$/.exec(time);
  if (!match) {
    throw new BadRequestException(`Invalid time "${time}". Use HH:MM format.`);
  }
  const h = Number(match[1]);
  const m = Number(match[2]);
  if (h > 23 || m > 59) {
    throw new BadRequestException(`Invalid time "${time}".`);
  }
  return h * 60 + m;
}

export function minutesToTime(minutes: number): string {
  const h = Math.floor(minutes / 60) % 24;
  const m = minutes % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

/** Next slot interval boundary after (or at) `minutes`. */
export function roundUpToSlot(minutes: number, interval: number): number {
  const remainder = minutes % interval;
  return remainder === 0 ? minutes : minutes + (interval - remainder);
}

export function roundDownToSlot(minutes: number, interval: number): number {
  return minutes - (minutes % interval);
}

export function isTimeWithin(start: string, end: string, time: string): boolean {
  return parseTimeToMinutes(start) <= parseTimeToMinutes(time) && parseTimeToMinutes(time) < parseTimeToMinutes(end);
}

export function overlaps(
  aStart: Date,
  aEnd: Date,
  bStart: Date,
  bEnd: Date,
): boolean {
  return aStart.getTime() < bEnd.getTime() && bStart.getTime() < aEnd.getTime();
}

/** Overlap check where an immediately-adjacent slot (end == start) is NOT an overlap. */
export function strictOverlaps(aStart: Date, aEnd: Date, bStart: Date, bEnd: Date): boolean {
  return overlaps(aStart, aEnd, bStart, bEnd);
}

export function addMinutes(date: Date, minutes: number): Date {
  return new Date(date.getTime() + minutes * MINUTE_MS);
}

export function addHours(date: Date, hours: number): Date {
  return addMinutes(date, hours * 60);
}

export function isSameMinute(a: Date, b: Date): boolean {
  return Math.abs(a.getTime() - b.getTime()) < MINUTE_MS / 2;
}