'use client';

import { useRef, useState, type ChangeEvent, type DragEvent } from 'react';
import {
  AlertCircle,
  Camera,
  CheckCircle2,
  Loader2,
  Trash2,
  UploadCloud,
} from 'lucide-react';
import { compressImageToWebP } from '@/lib/image-compress';
import {
  deleteStorageImageAction,
  uploadDishImageAction,
} from '@/lib/actions/menu';
import { useToast } from '@/components/ui/ToastProvider';
import { cn, slugify } from '@/lib/utils';

interface ImageUploaderProps {
  value: string | null;
  slug: string;
  disabled?: boolean;
  onChange: (nextUrl: string | null) => void;
  onUploadingChange?: (uploading: boolean) => void;
}

const ACCEPTED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
]);
const MAX_SOURCE_BYTES = 10 * 1024 * 1024; // 10 MB

function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 KB';
  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

export function ImageUploader({
  value,
  slug,
  disabled = false,
  onChange,
  onUploadingChange,
}: ImageUploaderProps) {
  const { showToast } = useToast();
  const inputRef = useRef<HTMLInputElement | null>(null);

  const [isDragging, setIsDragging] = useState(false);
  const [status, setStatus] = useState<'idle' | 'compressing' | 'uploading' | 'removing'>('idle');
  const [error, setError] = useState<string | null>(null);
  const [compressionStats, setCompressionStats] = useState<{
    originalBytes: number;
    compressedBytes: number;
    width: number;
    height: number;
    formatLabel: string;
  } | null>(null);

  const isBusy = status !== 'idle';

  function setBusyState(next: 'idle' | 'compressing' | 'uploading' | 'removing') {
    setStatus(next);
    onUploadingChange?.(next === 'compressing' || next === 'uploading');
  }

  async function processFile(file: File) {
    if (disabled || isBusy) return;
    setError(null);

    if (!ACCEPTED_MIME_TYPES.has(file.type)) {
      setError('Please select a JPEG, PNG, or WebP image.');
      return;
    }

    if (file.size > MAX_SOURCE_BYTES) {
      setError('Source image is larger than 10 MB. Please choose a smaller photo.');
      return;
    }

    const previousUrl = value;

    try {
      setBusyState('compressing');
      const compressed = await compressImageToWebP(file);
      const formatLabel = compressed.mimeType === 'image/webp' ? 'WebP' : 'JPEG';

      setCompressionStats({
        originalBytes: compressed.originalSizeBytes,
        compressedBytes: compressed.sizeBytes,
        width: compressed.width,
        height: compressed.height,
        formatLabel,
      });

      setBusyState('uploading');
      const formData = new FormData();
      formData.append('file', compressed.file);
      formData.append('slug', slugify(slug || 'dish') || 'dish');

      const uploadResult = await uploadDishImageAction(formData);
      if (!uploadResult.ok || !uploadResult.data?.publicUrl) {
        setError(uploadResult.error || 'Upload failed. Please try again.');
        showToast(uploadResult.error || 'Could not upload dish photo.', 'error');
        return;
      }

      onChange(uploadResult.data.publicUrl);
      showToast(
        `Photo uploaded (${formatBytes(compressed.originalSizeBytes)} → ${formatBytes(compressed.sizeBytes)} ${formatLabel}).`,
        'success'
      );

      // Best-effort cleanup of replaced image if it was in storage
      if (previousUrl && previousUrl !== uploadResult.data.publicUrl && previousUrl.includes('/menu-images/')) {
        void deleteStorageImageAction(previousUrl);
      }
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Failed to process image. Please try another photo.';
      setError(message);
      showToast(message, 'error');
    } finally {
      setBusyState('idle');
      if (inputRef.current) {
        inputRef.current.value = '';
      }
    }
  }

  function handleInputChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (file) {
      void processFile(file);
    }
  }

  function handleDragOver(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    if (!disabled && !isBusy) setIsDragging(true);
  }

  function handleDragLeave(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setIsDragging(false);
  }

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setIsDragging(false);
    if (disabled || isBusy) return;
    const file = event.dataTransfer.files?.[0];
    if (file) {
      void processFile(file);
    }
  }

  async function handleRemove() {
    if (!value || disabled || isBusy) return;
    setError(null);
    setBusyState('removing');

    try {
      if (value.includes('/menu-images/')) {
        const res = await deleteStorageImageAction(value);
        if (!res.ok) {
          showToast('Removed from dish form (old file cleanup can be retried later).', 'warning');
        }
      }
      onChange(null);
      setCompressionStats(null);
      showToast('Dish photo removed.', 'info');
    } catch {
      onChange(null);
      setCompressionStats(null);
    } finally {
      setBusyState('idle');
    }
  }

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <label className="text-sm font-semibold text-[#1E2622]">
          Dish Photo <span className="font-normal text-[#4A554E]">(optional)</span>
        </label>
        <span className="text-[11px] font-medium text-[#4A554E]">
          Auto-compressed to WebP
        </span>
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        capture="environment"
        onChange={handleInputChange}
        disabled={disabled || isBusy}
        className="sr-only"
        aria-label="Upload dish photo"
      />

      {value ? (
        <div className="flex flex-col gap-3 rounded-2xl border border-[#E5DAC2] bg-white p-3 sm:flex-row sm:items-center">
          <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-xl border border-[#E5DAC2] bg-[#F3E9D2]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={value}
              alt="Dish preview"
              className="h-full w-full object-cover"
            />
          </div>

          <div className="min-w-0 flex-1 space-y-2">
            {compressionStats ? (
              <div className="inline-flex items-center gap-1.5 rounded-full bg-[#0A3B2C]/10 px-2.5 py-1 text-xs font-semibold text-[#0A3B2C]">
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>
                  {formatBytes(compressionStats.originalBytes)} →{' '}
                  {formatBytes(compressionStats.compressedBytes)} {compressionStats.formatLabel}
                </span>
              </div>
            ) : (
              <p className="truncate text-xs font-medium text-[#4A554E]">
                Current dish photo attached
              </p>
            )}

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => inputRef.current?.click()}
                disabled={disabled || isBusy}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#E5DAC2] bg-[#FBF5E6] px-3.5 text-xs font-semibold text-[#0A3B2C] transition hover:bg-[#F3E9D2] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0A3B2C] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {status === 'compressing' || status === 'uploading' ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Camera className="h-4 w-4" aria-hidden="true" />
                )}
                Replace Photo
              </button>

              <button
                type="button"
                onClick={handleRemove}
                disabled={disabled || isBusy}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-3.5 text-xs font-semibold text-red-700 transition hover:bg-red-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {status === 'removing' ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                )}
                Remove
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          className={cn(
            'rounded-2xl border-2 border-dashed p-4 text-center transition',
            isDragging
              ? 'border-[#DE1F7B] bg-[#DE1F7B]/5'
              : 'border-[#E5DAC2] bg-white hover:border-[#0A3B2C]/40',
            (disabled || isBusy) && 'opacity-60'
          )}
        >
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            disabled={disabled || isBusy}
            className="flex min-h-[88px] w-full flex-col items-center justify-center gap-1.5 rounded-xl px-3 py-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0A3B2C] disabled:cursor-not-allowed"
          >
            {status === 'compressing' ? (
              <>
                <Loader2 className="h-6 w-6 animate-spin text-[#DE1F7B]" aria-hidden="true" />
                <span className="text-sm font-semibold text-[#1E2622]">
                  Compressing to WebP...
                </span>
              </>
            ) : status === 'uploading' ? (
              <>
                <Loader2 className="h-6 w-6 animate-spin text-[#0A3B2C]" aria-hidden="true" />
                <span className="text-sm font-semibold text-[#1E2622]">
                  Uploading photo...
                </span>
              </>
            ) : (
              <>
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#F3E9D2] text-[#0A3B2C]">
                  <UploadCloud className="h-5 w-5" aria-hidden="true" />
                </div>
                <span className="text-sm font-semibold text-[#0A3B2C]">
                  Tap to take a photo or choose image
                </span>
                <span className="text-xs text-[#4A554E]">
                  JPEG, PNG, or WebP (max 10 MB) • or drag &amp; drop here
                </span>
              </>
            )}
          </button>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-800"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}
    </div>
  );
}
