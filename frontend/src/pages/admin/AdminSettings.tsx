import { useEffect, useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { api } from '../../lib/api';
import type { Settings } from '../../lib/types';

export function AdminSettings() {
  const [settings, setSettings] = useState<Settings | null>(null);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api.admin.settings().then((r) => setSettings(r.settings)).catch((e) => setError(e.message));
  }, []);

  async function save() {
    if (!settings) return;
    setSaving(true);
    setError('');
    try {
      const res = await api.admin.updateSettings({
        operatingHours: settings.operatingHours,
        slotIntervalMinutes: settings.slotIntervalMinutes,
        minBookingMinutes: settings.minBookingMinutes,
        maxBookingMinutes: settings.maxBookingMinutes,
        holdDurationMinutes: settings.holdDurationMinutes,
        currency: settings.currency,
        cancellationPolicy: settings.cancellationPolicy,
      });
      setSettings(res.settings);
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSaving(false);
    }
  }

  if (!settings && !error) return <p className="muted">Loading settings…</p>;
  if (!settings) return <p className="text-sm text-rose-400">{error}</p>;

  return (
    <div className="max-w-2xl animate-fade-in">
      {error && <p className="mb-4 rounded-lg border border-rose-800/60 bg-rose-500/10 px-4 py-3 text-sm text-rose-300">{error}</p>}
      {saved && (
        <p className="mb-4 flex items-center gap-2 rounded-lg border border-emerald-800/60 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-300">
          <CheckCircle2 size={15} /> Settings saved. Live from the next request.
        </p>
      )}

      <div className="card space-y-5 p-6">
        <div>
          <p className="label">Operating hours (venue local time)</p>
          <div className="grid grid-cols-2 gap-3">
            <input
              className="input"
              type="time"
              value={settings.operatingHours.openTime.slice(0, 5)}
              onChange={(e) => setSettings((s) => ({ ...s!, operatingHours: { ...s!.operatingHours, openTime: e.target.value } }))}
            />
            <input
              className="input"
              type="time"
              value={settings.operatingHours.closeTime.slice(0, 5)}
              onChange={(e) => setSettings((s) => ({ ...s!, operatingHours: { ...s!.operatingHours, closeTime: e.target.value } }))}
            />
          </div>
          <p className="mt-1 text-xs text-slate-500">Everything outside these hours is unbookable — enforced server-side.</p>
        </div>

        <div className="grid grid-cols-3 gap-3">
          <div>
            <label className="label">Slot interval (min)</label>
            <input
              className="input"
              type="number"
              min={15}
              step={15}
              value={settings.slotIntervalMinutes}
              onChange={(e) => setSettings((s) => ({ ...s!, slotIntervalMinutes: Number(e.target.value) }))}
            />
          </div>
          <div>
            <label className="label">Min booking (min)</label>
            <input
              className="input"
              type="number"
              min={30}
              step={30}
              value={settings.minBookingMinutes}
              onChange={(e) => setSettings((s) => ({ ...s!, minBookingMinutes: Number(e.target.value) }))}
            />
          </div>
          <div>
            <label className="label">Max booking (min)</label>
            <input
              className="input"
              type="number"
              min={60}
              step={30}
              value={settings.maxBookingMinutes}
              onChange={(e) => setSettings((s) => ({ ...s!, maxBookingMinutes: Number(e.target.value) }))}
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label">Hold duration (min)</label>
            <input
              className="input"
              type="number"
              min={1}
              value={settings.holdDurationMinutes}
              onChange={(e) => setSettings((s) => ({ ...s!, holdDurationMinutes: Number(e.target.value) }))}
            />
          </div>
          <div>
            <label className="label">Currency</label>
            <input
              className="input"
              value={settings.currency}
              onChange={(e) => setSettings((s) => ({ ...s!, currency: e.target.value.toUpperCase().slice(0, 3) }))}
            />
          </div>
        </div>

        <div>
          <p className="label">Cancellation policy</p>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="label">Refundable until</label>
              <div className="flex items-center gap-2">
                <input
                  className="input"
                  type="number"
                  min={0}
                  value={settings.cancellationPolicy.hoursBeforeStart}
                  onChange={(e) => setSettings((s) => ({ ...s!, cancellationPolicy: { ...s!.cancellationPolicy, hoursBeforeStart: Number(e.target.value) } }))}
                />
                <span className="text-sm text-slate-500">h before start</span>
              </div>
            </div>
            <div>
              <label className="label">On-time refund %</label>
              <input
                className="input"
                type="number"
                min={0}
                max={100}
                value={settings.cancellationPolicy.refundPercent}
                onChange={(e) => setSettings((s) => ({ ...s!, cancellationPolicy: { ...s!.cancellationPolicy, refundPercent: Number(e.target.value) } }))}
              />
            </div>
            <div>
              <label className="label">No-show refund %</label>
              <input
                className="input"
                type="number"
                min={0}
                max={100}
                value={settings.cancellationPolicy.noShowRefundPercent}
                onChange={(e) => setSettings((s) => ({ ...s!, cancellationPolicy: { ...s!.cancellationPolicy, noShowRefundPercent: Number(e.target.value) } }))}
              />
            </div>
          </div>
        </div>

        <button className="btn-primary w-full" onClick={save} disabled={saving}>
          {saving ? 'Saving…' : 'Save settings'}
        </button>
      </div>
    </div>
  );
}