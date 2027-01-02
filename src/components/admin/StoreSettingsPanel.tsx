'use client';

import { useState, type FormEvent } from 'react';
import { Check, Loader2, MapPin, Plus, X } from 'lucide-react';
import type { StoreSettings } from '@/types/database';
import { updateStoreSettingsAction } from '@/lib/actions/settings';
import { useToast } from '@/components/ui/ToastProvider';
import { DEFAULT_DELIVERY_POLICY_NOTE } from '@/lib/constants';
import { cn } from '@/lib/utils';

interface StoreSettingsPanelProps {
  settings: StoreSettings;
  isMockMode: boolean;
  onSettingsUpdated: (nextSettings: StoreSettings) => void;
}

const DELIVERY_NOTE_PRESETS = [
  'Delivery charge (if any) confirmed by kitchen on WhatsApp',
  'Nominal delivery fee based on distance from kitchen',
  'Free delivery across Jorhat Bypass to Dergaon',
] as const;

const CLOSED_NOTICE_PRESETS = [
  'Closed for Rongali Bihu',
  'High order volume — paused briefly',
  'Back in 30 mins',
] as const;

function formatHourOption(hour: number): string {
  if (hour === 0) return '12:00 AM (0)';
  if (hour === 24) return '12:00 AM Midnight (24)';
  if (hour < 12) return `${hour}:00 AM (${hour})`;
  if (hour === 12) return '12:00 PM (12)';
  return `${hour - 12}:00 PM (${hour})`;
}

export function StoreSettingsPanel({
  settings,
  isMockMode,
  onSettingsUpdated,
}: StoreSettingsPanelProps) {
  const { showToast } = useToast();

  const [whatsappNumber, setWhatsappNumber] = useState(settings.whatsapp_number);
  const [openHour, setOpenHour] = useState(String(settings.open_hour_ist));
  const [closeHour, setCloseHour] = useState(String(settings.close_hour_ist));
  const [freeDeliveryThreshold, setFreeDeliveryThreshold] = useState(
    String(settings.free_delivery_threshold)
  );
  const [deliveryPolicyNote, setDeliveryPolicyNote] = useState(
    settings.delivery_policy_note ?? DEFAULT_DELIVERY_POLICY_NOTE
  );
  const [deliveryAreaLabel, setDeliveryAreaLabel] = useState(
    settings.delivery_area_label
  );
  const [closedNotice, setClosedNotice] = useState(settings.closed_notice ?? '');
  const [allowPreorder, setAllowPreorder] = useState(
    settings.allow_after_hours_preorder
  );
  const [forceSunday, setForceSunday] = useState(
    settings.force_show_sunday_special
  );
  const [zones, setZones] = useState<string[]>(settings.delivery_zones);
  const [newZone, setNewZone] = useState('');

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [prevSettings, setPrevSettings] = useState(settings);
  if (prevSettings !== settings) {
    setPrevSettings(settings);
    setWhatsappNumber(settings.whatsapp_number);
    setOpenHour(String(settings.open_hour_ist));
    setCloseHour(String(settings.close_hour_ist));
    setFreeDeliveryThreshold(String(settings.free_delivery_threshold));
    setDeliveryPolicyNote(
      settings.delivery_policy_note ?? DEFAULT_DELIVERY_POLICY_NOTE
    );
    setDeliveryAreaLabel(settings.delivery_area_label);
    setClosedNotice(settings.closed_notice ?? '');
    setAllowPreorder(settings.allow_after_hours_preorder);
    setForceSunday(settings.force_show_sunday_special);
    setZones(settings.delivery_zones);
  }

  const sanitizedWaDigits = whatsappNumber.replace(/\D/g, '');
  const previewWa =
    sanitizedWaDigits.length === 10 && /^[6-9]/.test(sanitizedWaDigits)
      ? `91${sanitizedWaDigits}`
      : sanitizedWaDigits;

  function handleAddZone() {
    const trimmed = newZone.trim();
    if (trimmed.length < 2) return;
    if (zones.some((z) => z.toLowerCase() === trimmed.toLowerCase())) {
      showToast('That delivery zone is already in the list.', 'warning');
      return;
    }
    setZones((prev) => [...prev, trimmed]);
    setNewZone('');
  }

  function handleRemoveZone(index: number) {
    if (zones.length <= 1) {
      showToast('Keep at least one delivery zone in the list.', 'warning');
      return;
    }
    setZones((prev) => prev.filter((_, idx) => idx !== index));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    if (isMockMode) {
      showToast('Read-only demo mode. Connect Supabase to save settings.', 'warning');
      return;
    }

    const openNum = Number(openHour);
    const closeNum = Number(closeHour);
    const thresholdNum = Number(freeDeliveryThreshold);

    if (previewWa.length < 10 || previewWa.length > 15) {
      setError('Enter a valid WhatsApp number (10–15 digits, e.g. 916000828789).');
      return;
    }
    if (!Number.isInteger(openNum) || openNum < 0 || openNum > 23) {
      setError('Open Hour IST must be a whole number between 0 and 23.');
      return;
    }
    if (!Number.isInteger(closeNum) || closeNum < 1 || closeNum > 24) {
      setError('Close Hour IST must be a whole number between 1 and 24.');
      return;
    }
    if (closeNum <= openNum) {
      setError('Close Hour IST must be later than Open Hour IST.');
      return;
    }
    if (!Number.isInteger(thresholdNum) || thresholdNum < 0 || thresholdNum > 10000) {
      setError('Free Delivery Threshold must be a whole rupee amount between ₹0 and ₹10,000.');
      return;
    }
    if (deliveryAreaLabel.trim().length < 3) {
      setError('Please enter a delivery area label.');
      return;
    }
    if (zones.length === 0) {
      setError('Please keep at least one delivery zone.');
      return;
    }

    setSaving(true);
    try {
      const result = await updateStoreSettingsAction({
        whatsapp_number: previewWa,
        open_hour_ist: openNum,
        close_hour_ist: closeNum,
        free_delivery_threshold: thresholdNum,
        delivery_fee_below_threshold: 0,
        delivery_policy_note: deliveryPolicyNote.trim()
          ? deliveryPolicyNote.trim()
          : null,
        delivery_area_label: deliveryAreaLabel.trim(),
        closed_notice: closedNotice.trim() ? closedNotice.trim() : null,
        allow_after_hours_preorder: allowPreorder,
        force_show_sunday_special: forceSunday,
        delivery_zones: zones,
      });

      if (!result.ok || !result.data) {
        setError(result.error || 'Could not save settings.');
        showToast(result.error || 'Could not save settings.', 'error');
        return;
      }

      onSettingsUpdated(result.data);
      showToast('Store settings saved and live menu refreshed.', 'success');
    } catch {
      setError('Network error while saving settings.');
      showToast('Network error while saving settings.', 'error');
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4 pb-24" noValidate>
      {error && (
        <div
          role="alert"
          className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-800"
        >
          {error}
        </div>
      )}

      {/* WhatsApp & Operating Hours */}
      <section className="space-y-3.5 rounded-2xl border border-[#E5DAC2] bg-[#FFFDF7] p-4 shadow-[0_4px_14px_rgba(10,59,44,0.05)]">
        <h2 className="text-sm font-bold text-[#0A3B2C]">
          Ordering &amp; Hours (IST)
        </h2>

        <div className="space-y-1">
          <label htmlFor="setting-whatsapp" className="text-xs font-semibold text-[#1E2622]">
            WhatsApp Number (digits only)
          </label>
          <input
            id="setting-whatsapp"
            type="text"
            inputMode="numeric"
            pattern="[0-9]*"
            value={whatsappNumber}
            onChange={(e) => setWhatsappNumber(e.target.value.replace(/\D/g, '').slice(0, 15))}
            placeholder="916000828789"
            className="tabular-nums min-h-[44px] w-full rounded-xl border border-[#E5DAC2] bg-white px-3 text-sm font-semibold text-[#1E2622] focus:border-[#0A3B2C] focus:outline-none focus:ring-2 focus:ring-[#0A3B2C]/20"
          />
          <p className="text-[11px] text-[#4A554E]">
            Link preview:{' '}
            <code className="rounded bg-[#F3E9D2] px-1.5 py-0.5 font-mono text-[10px]">
              https://wa.me/{previewWa || '916000828789'}
            </code>
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1">
            <label htmlFor="setting-open-hour" className="text-xs font-semibold text-[#1E2622]">
              Open Hour IST (0–23)
            </label>
            <input
              id="setting-open-hour"
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              value={openHour}
              onChange={(e) => setOpenHour(e.target.value.replace(/\D/g, '').slice(0, 2))}
              className="tabular-nums min-h-[44px] w-full rounded-xl border border-[#E5DAC2] bg-white px-3 text-sm font-semibold text-[#1E2622] focus:border-[#0A3B2C] focus:outline-none focus:ring-2 focus:ring-[#0A3B2C]/20"
            />
            <p className="text-[11px] text-[#4A554E]">
              {Number.isInteger(Number(openHour)) && Number(openHour) >= 0 && Number(openHour) <= 23
                ? formatHourOption(Number(openHour))
                : 'Enter 0 to 23'}
            </p>
          </div>

          <div className="space-y-1">
            <label htmlFor="setting-close-hour" className="text-xs font-semibold text-[#1E2622]">
              Close Hour IST (1–24)
            </label>
            <input
              id="setting-close-hour"
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              value={closeHour}
              onChange={(e) => setCloseHour(e.target.value.replace(/\D/g, '').slice(0, 2))}
              className="tabular-nums min-h-[44px] w-full rounded-xl border border-[#E5DAC2] bg-white px-3 text-sm font-semibold text-[#1E2622] focus:border-[#0A3B2C] focus:outline-none focus:ring-2 focus:ring-[#0A3B2C]/20"
            />
            <p className="text-[11px] text-[#4A554E]">
              {Number.isInteger(Number(closeHour)) && Number(closeHour) >= 1 && Number(closeHour) <= 24
                ? formatHourOption(Number(closeHour))
                : 'Enter 1 to 24'}
            </p>
          </div>
        </div>

        {/* Toggles */}
        <div className="space-y-2 pt-1">
          <button
            type="button"
            role="switch"
            aria-checked={allowPreorder}
            onClick={() => setAllowPreorder((prev) => !prev)}
            className={cn(
              'flex min-h-[52px] w-full items-center justify-between gap-3 rounded-xl border px-3.5 py-2 text-left transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0A3B2C]',
              allowPreorder
                ? 'border-[#0A3B2C]/30 bg-[#0A3B2C]/5'
                : 'border-[#E5DAC2] bg-white'
            )}
          >
            <div>
              <p className="text-xs font-bold text-[#1E2622]">After-Hours Pre-Orders</p>
              <p className="text-[11px] text-[#4A554E]">
                Allow customers to schedule orders when outside open hours
              </p>
            </div>
            <span
              aria-hidden="true"
              className={cn(
                'relative inline-flex h-6 w-11 shrink-0 rounded-full transition-colors',
                allowPreorder ? 'bg-[#0A3B2C]' : 'bg-[#D6CCB4]'
              )}
            >
              <span
                className={cn(
                  'mt-0.5 inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform',
                  allowPreorder ? 'translate-x-5.5' : 'translate-x-0.5'
                )}
              />
            </span>
          </button>

          <button
            type="button"
            role="switch"
            aria-checked={forceSunday}
            onClick={() => setForceSunday((prev) => !prev)}
            className={cn(
              'flex min-h-[52px] w-full items-center justify-between gap-3 rounded-xl border px-3.5 py-2 text-left transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0A3B2C]',
              forceSunday
                ? 'border-[#7B2D9E]/40 bg-[#7B2D9E]/8'
                : 'border-[#E5DAC2] bg-white'
            )}
          >
            <div>
              <p className="text-xs font-bold text-[#1E2622]">Sunday Special Override</p>
              <p className="text-[11px] text-[#4A554E]">
                Unlock biryani menu Mon–Sat for special days
              </p>
            </div>
            <span
              aria-hidden="true"
              className={cn(
                'relative inline-flex h-6 w-11 shrink-0 rounded-full transition-colors',
                forceSunday ? 'bg-[#7B2D9E]' : 'bg-[#D6CCB4]'
              )}
            >
              <span
                className={cn(
                  'mt-0.5 inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform',
                  forceSunday ? 'translate-x-5.5' : 'translate-x-0.5'
                )}
              />
            </span>
          </button>
        </div>
      </section>

      {/* Delivery Policy & Area */}
      <section className="space-y-3.5 rounded-2xl border border-[#E5DAC2] bg-[#FFFDF7] p-4 shadow-[0_4px_14px_rgba(10,59,44,0.05)]">
        <h2 className="text-sm font-bold text-[#0A3B2C]">Delivery Policy</h2>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="space-y-1">
            <label htmlFor="setting-threshold" className="text-xs font-semibold text-[#1E2622]">
              Free Delivery Above (₹)
            </label>
            <input
              id="setting-threshold"
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              value={freeDeliveryThreshold}
              onChange={(e) =>
                setFreeDeliveryThreshold(e.target.value.replace(/\D/g, '').slice(0, 5))
              }
              className="tabular-nums min-h-[44px] w-full rounded-xl border border-[#E5DAC2] bg-white px-3 text-sm font-bold text-[#1E2622] focus:border-[#0A3B2C] focus:outline-none focus:ring-2 focus:ring-[#0A3B2C]/20"
            />
          </div>

          <div className="space-y-1">
            <label htmlFor="setting-area" className="text-xs font-semibold text-[#1E2622]">
              Delivery Area Label
            </label>
            <input
              id="setting-area"
              type="text"
              maxLength={80}
              value={deliveryAreaLabel}
              onChange={(e) => setDeliveryAreaLabel(e.target.value)}
              placeholder="Jorhat Bypass to Dergaon"
              className="min-h-[44px] w-full rounded-xl border border-[#E5DAC2] bg-white px-3 text-sm text-[#1E2622] focus:border-[#0A3B2C] focus:outline-none focus:ring-2 focus:ring-[#0A3B2C]/20"
            />
          </div>
        </div>

        <div className="space-y-2">
          <label
            htmlFor="setting-delivery-policy"
            className="text-xs font-semibold text-[#1E2622]"
          >
            Delivery Policy Note (orders below ₹{freeDeliveryThreshold || '350'})
          </label>
          <input
            id="setting-delivery-policy"
            type="text"
            maxLength={160}
            value={deliveryPolicyNote}
            onChange={(e) => setDeliveryPolicyNote(e.target.value)}
            placeholder={DEFAULT_DELIVERY_POLICY_NOTE}
            className="min-h-[44px] w-full rounded-xl border border-[#E5DAC2] bg-white px-3 text-sm text-[#1E2622] focus:border-[#0A3B2C] focus:outline-none focus:ring-2 focus:ring-[#0A3B2C]/20"
          />
          <div className="flex flex-wrap gap-1.5">
            {DELIVERY_NOTE_PRESETS.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setDeliveryPolicyNote(preset)}
                className={cn(
                  'min-h-[36px] cursor-pointer rounded-xl border px-2.5 text-[11px] font-semibold transition',
                  deliveryPolicyNote === preset
                    ? 'border-[#0A3B2C] bg-[#0A3B2C] text-white'
                    : 'border-[#E5DAC2] bg-[#FBF5E6] text-[#1E2622] hover:bg-[#F3E9D2]'
                )}
              >
                {preset}
              </button>
            ))}
          </div>
          <p className="text-[11px] text-[#4A554E]">
            No fee is hardcoded in the cart. Any delivery charge below ₹
            {freeDeliveryThreshold || '350'} is decided directly by you on WhatsApp.
          </p>
        </div>
      </section>

      {/* Custom Closed Notice */}
      <section className="space-y-3 rounded-2xl border border-[#E5DAC2] bg-[#FFFDF7] p-4 shadow-[0_4px_14px_rgba(10,59,44,0.05)]">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-bold text-[#0A3B2C]">Custom Closed Notice</h2>
          {closedNotice && (
            <button
              type="button"
              onClick={() => setClosedNotice('')}
              className="min-h-[44px] rounded-lg px-2.5 text-xs font-semibold text-[#B81462] hover:bg-[#F7B2C4]/30"
            >
              Clear
            </button>
          )}
        </div>

        <div className="flex flex-wrap gap-2">
          {CLOSED_NOTICE_PRESETS.map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => setClosedNotice(preset)}
              className={cn(
                'min-h-[44px] rounded-xl border px-3 text-xs font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0A3B2C]',
                closedNotice === preset
                  ? 'border-[#0A3B2C] bg-[#0A3B2C] text-white'
                  : 'border-[#E5DAC2] bg-[#FBF5E6] text-[#1E2622] hover:bg-[#F3E9D2]'
              )}
            >
              {preset}
            </button>
          ))}
        </div>

        <textarea
          id="setting-closed-notice"
          rows={2}
          maxLength={200}
          value={closedNotice}
          onChange={(e) => setClosedNotice(e.target.value)}
          placeholder="Shown to customers when Kitchen Closed override is ON..."
          className="w-full rounded-xl border border-[#E5DAC2] bg-white px-3 py-2.5 text-sm text-[#1E2622] focus:border-[#0A3B2C] focus:outline-none focus:ring-2 focus:ring-[#0A3B2C]/20"
        />
      </section>

      {/* Delivery Zones Editor */}
      <section className="space-y-3 rounded-2xl border border-[#E5DAC2] bg-[#FFFDF7] p-4 shadow-[0_4px_14px_rgba(10,59,44,0.05)]">
        <div className="flex items-center gap-2">
          <MapPin className="h-4 w-4 text-[#DE1F7B]" aria-hidden="true" />
          <h2 className="text-sm font-bold text-[#0A3B2C]">
            Delivery Zones ({zones.length})
          </h2>
        </div>

        <div className="flex gap-2">
          <input
            type="text"
            value={newZone}
            onChange={(e) => setNewZone(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleAddZone();
              }
            }}
            placeholder="Add locality along NH-37..."
            maxLength={60}
            aria-label="New delivery zone name"
            className="min-h-[44px] flex-1 rounded-xl border border-[#E5DAC2] bg-white px-3 text-sm text-[#1E2622] focus:border-[#0A3B2C] focus:outline-none focus:ring-2 focus:ring-[#0A3B2C]/20"
          />
          <button
            type="button"
            onClick={handleAddZone}
            className="inline-flex min-h-[44px] shrink-0 items-center gap-1 rounded-xl bg-[#0A3B2C] px-4 text-xs font-bold text-white transition hover:bg-[#14533D]"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add
          </button>
        </div>

        <div className="flex flex-wrap gap-2">
          {zones.map((zone, idx) => (
            <span
              key={`${zone}-${idx}`}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#E5DAC2] bg-[#FBF5E6] pl-3 pr-1 text-xs font-semibold text-[#1E2622]"
            >
              <span>{zone}</span>
              <button
                type="button"
                onClick={() => handleRemoveZone(idx)}
                aria-label={`Remove ${zone}`}
                className="flex h-9 w-9 items-center justify-center rounded-lg text-[#4A554E] transition hover:bg-red-100 hover:text-red-700"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </span>
          ))}
        </div>
      </section>

      {/* Sticky Save Button */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-[#E5DAC2] bg-[#FBF5E6]/95 p-3 backdrop-blur-md">
        <div className="mx-auto max-w-3xl">
          <button
            type="submit"
            disabled={saving || isMockMode}
            className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl bg-[#DE1F7B] px-5 text-sm font-bold text-white shadow-[0_8px_20px_rgba(222,31,123,0.28)] transition hover:bg-[#B81462] active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0A3B2C] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {saving ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                Saving Settings...
              </>
            ) : (
              <>
                <Check className="h-4 w-4" aria-hidden="true" />
                Save Settings
              </>
            )}
          </button>
        </div>
      </div>
    </form>
  );
}
