'use client';

import { motion, AnimatePresence } from 'framer-motion';
import { ArrowRight, ShoppingBag } from 'lucide-react';
import { formatINR } from '@/lib/utils';
import type { PricingSummary } from '@/types/database';

interface FloatingCartBarProps {
  visible: boolean;
  pricing: PricingSummary;
  onOpenCart: () => void;
}

export function FloatingCartBar({
  visible,
  pricing,
  onOpenCart,
}: FloatingCartBarProps) {
  return (
    <AnimatePresence>
      {visible && pricing.itemCount > 0 && (
        <motion.div
          initial={{ y: 100, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 100, opacity: 0 }}
          transition={{ type: 'spring', stiffness: 360, damping: 30 }}
          className="pointer-events-none fixed inset-x-0 bottom-0 z-40 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-6"
        >
          <div className="pointer-events-auto mx-auto max-w-2xl overflow-hidden rounded-full bg-forest text-white shadow-[0_14px_36px_-6px_rgba(10,59,44,0.42)] ring-1 ring-white/15">
            {/* Mini live free-delivery progress strip along top edge */}
            <div className="h-1 w-full bg-white/15">
              <motion.div
                className={
                  pricing.isFreeDeliveryUnlocked ? 'h-full bg-saffron' : 'h-full bg-magenta-vivid'
                }
                initial={false}
                animate={{ width: `${pricing.progressPercent}%` }}
                transition={{ duration: 0.35, ease: 'easeOut' }}
              />
            </div>

            <div className="flex items-center justify-between gap-3 px-4 py-2.5 sm:px-5 sm:py-3">
              <div className="flex min-w-0 items-center gap-3">
                <span className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/12 text-saffron">
                  <ShoppingBag className="h-5 w-5" aria-hidden="true" />
                  <motion.span
                    key={pricing.itemCount}
                    initial={{ scale: 0.7 }}
                    animate={{ scale: 1 }}
                    transition={{ type: 'spring', stiffness: 500, damping: 20 }}
                    className="tabular-price absolute -top-1 -right-1 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-saffron px-1 text-[11px] font-extrabold text-forest"
                  >
                    {pricing.itemCount}
                  </motion.span>
                </span>

                <div className="min-w-0 leading-tight">
                  <p className="flex items-baseline gap-1.5 text-sm font-extrabold sm:text-base">
                    <span className="tabular-price">{formatINR(pricing.subtotal)}</span>
                    <span className="text-xs font-medium text-parchment/80">
                      • {pricing.itemCount}{' '}
                      {pricing.itemCount === 1 ? 'item' : 'items'}
                    </span>
                  </p>
                  <p className="truncate text-[11px] font-semibold text-saffron sm:text-xs">
                    {pricing.isFreeDeliveryUnlocked
                      ? 'Free Delivery Unlocked!'
                      : `Add ${formatINR(pricing.amountRemainingForFreeDelivery)} more for free delivery`}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={onOpenCart}
                data-testid="open-cart-btn"
                className="inline-flex min-h-[42px] shrink-0 cursor-pointer items-center gap-1.5 rounded-full bg-magenta px-4 py-2 text-xs font-extrabold text-white shadow-sm transition-colors hover:bg-magenta-hover sm:px-5 sm:text-sm"
              >
                <span>View Bag</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
