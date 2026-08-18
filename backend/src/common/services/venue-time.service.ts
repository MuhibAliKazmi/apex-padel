/**
 * Venue-timezone helpers. All storage is UTC; venue-local times are converted
 * at this application boundary. The venue timezone is taken from settings
 * (default Asia/Karachi, overridable by VENUE_TIMEZONE).
 */
import { Injectable } from '@nestjs/common';
import { SettingsService } from './settings.service';

function utcDateFromParts(y: number, m: number, d: number, h: number, min: number): Date {
  return new Date(Date.UTC(y, m - 1, d, h, min, 0, 0));
}

@Injectable()
export class VenueTimeService {
  constructor(private readonly settings: SettingsService) {}

  async getTimezone(): Promise<string> {
    const settings = await this.settings.getSettings();
    return settings.venue.timezone || process.env.VENUE_TIMEZONE || 'Asia/Karachi';
  }

  /**
   * The UTC offset (in minutes) observed in `timeZone` at the given UTC instant.
   */
  private offsetMinutesAt(timeZone: string, utcTime: Date): number {
    const dtf = new Intl.DateTimeFormat('en-US', {
      timeZone,
      hour12: false,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
    const parts = dtf.formatToParts(utcTime);
    const get = (type: string) => Number(parts.find((p) => p.type === type)?.value ?? 0);
    const localAsUtc = utcDateFromParts(get('year'), get('month'), get('day'), get('hour'), get('minute'));
    return Math.round((localAsUtc.getTime() - utcTime.getTime()) / 1000 / 60);
  }

  /** "YYYY-MM-DD" in venue tz -> UTC instant for the given venue-local clock time. */
  async localDateToUtc(date: string, time: string): Promise<Date> {
    const timeZone = await this.getTimezone();
    const [y, m, d] = date.split('-').map(Number);
    const [h, min] = time.split(':').map(Number);
    const naive = utcDateFromParts(y, m, d, h ?? 0, min ?? 0);
    const offset = this.offsetMinutesAt(timeZone, naive);
    return new Date(naive.getTime() - offset * 60000);
  }

  /** Convert a UTC instant to its "YYYY-MM-DD" in venue tz. */
  async utcToLocalDate(utc: Date): Promise<string> {
    const timeZone = await this.getTimezone();
    const dtf = new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' });
    return dtf.format(utc);
  }

  /** Localisation of a date like "2026-08-19T08:00:00+05:00" */
  async utcToLocalTimeString(utc: Date): Promise<string> {
    const timeZone = await this.getTimezone();
    const dtf = new Intl.DateTimeFormat('en-GB', {
      timeZone,
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    });
    return dtf.format(utc);
  }

  /** Current venue-local date as YYYY-MM-DD. */
  async today(): Promise<string> {
    return this.utcToLocalDate(new Date());
  }

  /** All venue-local days from `today` (inclusive) to `today + days` (inclusive). */
  async nextDays(count: number): Promise<string[]> {
    const timeZone = await this.getTimezone();
    const days: string[] = [];
    const today = new Date();
    const startOfTodayUtc = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate()));
    const offsetNow = this.offsetMinutesAt(timeZone, startOfTodayUtc);
    const startUtc = new Date(startOfTodayUtc.getTime() - offsetNow * 60000);
    const dtf = new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' });
    for (let i = 0; i < count; i++) {
      days.push(dtf.format(new Date(startUtc.getTime() + i * 86_400_000)));
    }
    return days;
  }

  /** Day of week (0=Sunday..6=Saturday) in venue tz for the given date. */
  async dayOfWeek(date: Date): Promise<number> {
    const timeZone = await this.getTimezone();
    const dtf = new Intl.DateTimeFormat('en-US', { timeZone, weekday: 'short' });
    const names: Record<string, number> = {
      Sun: 0,
      Mon: 1,
      Tue: 2,
      Wed: 3,
      Thu: 4,
      Fri: 5,
      Sat: 6,
    };
    return names[dtf.format(date)] ?? 0;
  }
}