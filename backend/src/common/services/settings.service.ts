import { Injectable, OnModuleInit } from '@nestjs/common';
import { Setting } from '../../database/models/setting.model';

export interface OperatingHours {
  openTime: string;
  closeTime: string;
}

export interface CancellationPolicy {
  hoursBeforeStart: number;
  refundPercent: number;
  noShowRefundPercent: number;
}

export interface VenueSettings {
  operatingHours: OperatingHours;
  slotIntervalMinutes: number;
  minBookingMinutes: number;
  maxBookingMinutes: number;
  holdDurationMinutes: number;
  currency: string;
  cancellationPolicy: CancellationPolicy;
  venue: {
    name: string;
    tagline: string;
    phone: string;
    email: string;
    address: string;
    timezone: string;
  };
}

const DEFAULTS: VenueSettings = {
  operatingHours: { openTime: '08:00', closeTime: '23:00' },
  slotIntervalMinutes: 30,
  minBookingMinutes: 60,
  maxBookingMinutes: 180,
  holdDurationMinutes: 10,
  currency: 'PKR',
  cancellationPolicy: {
    hoursBeforeStart: 4,
    refundPercent: 100,
    noShowRefundPercent: 0,
  },
  venue: {
    name: 'Apex Padel',
    tagline: 'Four courts. One venue.',
    phone: '',
    email: '',
    address: '',
    timezone: 'Asia/Karachi',
  },
};

@Injectable()
export class SettingsService implements OnModuleInit {
  private cache: VenueSettings | null = null;

  onModuleInit(): void {
    this.cache = null;
  }

  async getSettings(): Promise<VenueSettings> {
    if (this.cache) return this.cache;
    const rows = await Setting.findAll();
    const merged: Record<string, unknown> = JSON.parse(JSON.stringify(DEFAULTS));
    for (const row of rows) {
      const key = row.key as keyof VenueSettings;
      if (!(key in merged)) continue;
      try {
        merged[key] = row.getJsonValue<unknown>();
      } catch {
        // ignore malformed settings
      }
    }
    this.cache = merged as unknown as VenueSettings;
    return this.cache;
  }

  async get<K extends keyof VenueSettings>(key: K): Promise<VenueSettings[K]> {
    const settings = await this.getSettings();
    return settings[key];
  }

  async set(key: string, value: unknown): Promise<void> {
    const [row, created] = await Setting.findOrCreate({
      where: { key },
      defaults: { key, value: JSON.stringify(value) },
    });
    if (!created) {
      row.value = JSON.stringify(value);
      await row.save();
    }
    this.cache = null;
  }

  async setMany(values: Record<string, unknown>): Promise<void> {
    for (const [key, value] of Object.entries(values)) {
      if (!(key in DEFAULTS)) continue;
      await this.set(key, value);
    }
  }

  invalidate(): void {
    this.cache = null;
  }
}