'use client';

import { useEffect, useId, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';
import { cn } from '@/lib/utils';

interface SlideDrawerProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: ReactNode;
  footer?: ReactNode;
}

interface CenterModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: ReactNode;
  maxWidthClass?: string;
}

function useOverlayBehavior(open: boolean, onClose: () => void) {
  useEffect(() => {
    if (!open) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, onClose]);
}

export function SlideDrawer({
  open,
  onClose,
  title,
  subtitle,
  children,
  footer,
}: SlideDrawerProps) {
  const titleId = useId();
  useOverlayBehavior(open, onClose);

  return (
    <AnimatePresence>
      {open ? (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center md:items-stretch md:justify-end"
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
        >
          {/* Forest-tinted backdrop */}
          <motion.button
            type="button"
            aria-label="Close panel"
            onClick={onClose}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="absolute inset-0 cursor-default bg-forest/45 backdrop-blur-[2px]"
          />

          {/* Mobile slide-up sheet / Desktop right-side drawer */}
          <motion.div
            initial={{ opacity: 0, y: 48 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 48 }}
            transition={{ type: 'spring', stiffness: 360, damping: 34 }}
            className={cn(
              'relative z-10 flex max-h-[90dvh] w-full flex-col overflow-hidden rounded-t-[24px] border border-border-warm bg-parchment/95 shadow-drawer backdrop-blur-xl',
              'md:max-h-full md:h-full md:max-w-[440px] md:rounded-t-none md:rounded-l-[24px] md:border-y-0 md:border-r-0'
            )}
          >
            {/* Mobile grab handle */}
            <div className="flex justify-center pt-2.5 pb-1 md:hidden" aria-hidden="true">
              <span className="h-1.5 w-12 rounded-full bg-border-strong" />
            </div>

            {/* Header */}
            <div className="flex items-start justify-between gap-3 border-b border-border-warm px-5 py-3.5 sm:px-6">
              <div>
                <h2
                  id={titleId}
                  className="font-sans text-lg font-extrabold tracking-tight text-forest"
                >
                  {title}
                </h2>
                {subtitle ? (
                  <p className="mt-0.5 text-xs font-medium text-ink-muted">
                    {subtitle}
                  </p>
                ) : null}
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close"
                className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-border-warm bg-cream-card text-forest transition-colors hover:bg-parchment-warm"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            {/* Scrollable body */}
            <div className="flex-1 overflow-y-auto px-5 py-4 sm:px-6">
              {children}
            </div>

            {/* Optional sticky footer */}
            {footer ? (
              <div className="border-t border-border-warm bg-cream-card/95 px-5 py-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:px-6">
                {footer}
              </div>
            ) : null}
          </motion.div>
        </div>
      ) : null}
    </AnimatePresence>
  );
}

export function CenterModal({
  open,
  onClose,
  title,
  subtitle,
  children,
  maxWidthClass = 'max-w-lg',
}: CenterModalProps) {
  const titleId = useId();
  useOverlayBehavior(open, onClose);

  return (
    <AnimatePresence>
      {open ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
        >
          {/* Backdrop */}
          <motion.button
            type="button"
            aria-label="Close modal"
            onClick={onClose}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="absolute inset-0 cursor-default bg-forest/50 backdrop-blur-[2px]"
          />

          {/* Centered card */}
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 12 }}
            transition={{ type: 'spring', stiffness: 380, damping: 32 }}
            className={cn(
              'relative z-10 flex max-h-[90dvh] w-full flex-col overflow-hidden rounded-[24px] border border-border-warm bg-cream-card shadow-floating-bar',
              maxWidthClass
            )}
          >
            <div className="flex items-start justify-between gap-3 border-b border-border-warm bg-parchment/70 px-5 py-4 sm:px-6">
              <div>
                <h2
                  id={titleId}
                  className="font-sans text-lg font-extrabold tracking-tight text-forest"
                >
                  {title}
                </h2>
                {subtitle ? (
                  <p className="mt-0.5 text-xs font-medium text-ink-muted">
                    {subtitle}
                  </p>
                ) : null}
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close"
                className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-border-warm bg-cream-card text-forest transition-colors hover:bg-parchment-warm"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-5 py-5 sm:px-6">
              {children}
            </div>
          </motion.div>
        </div>
      ) : null}
    </AnimatePresence>
  );
}
