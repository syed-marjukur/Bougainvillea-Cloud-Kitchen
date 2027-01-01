'use client';

import dynamic from 'next/dynamic';
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import { cn } from '@/lib/utils';
import { HeroFallback2D } from './HeroFallback2D';
import { WebGLErrorBoundary } from './WebGLErrorBoundary';

const HeroScene3D = dynamic(() => import('./HeroScene3D'), {
  ssr: false,
  loading: () => <HeroFallback2D />,
});

interface NetworkInformationLike {
  saveData?: boolean;
}

interface ExtendedNavigator extends Navigator {
  connection?: NetworkInformationLike;
  deviceMemory?: number;
}

function detectWebGLSupport(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const context =
      canvas.getContext('webgl2') || canvas.getContext('webgl');
    return Boolean(context);
  } catch {
    return false;
  }
}

function shouldUse3D(): boolean {
  if (typeof window === 'undefined') return false;

  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    return false;
  }

  const nav = navigator as ExtendedNavigator;
  if (nav.connection?.saveData === true) {
    return false;
  }

  const isNarrowOrCoarse =
    window.innerWidth < 768 ||
    window.matchMedia('(pointer: coarse)').matches;

  if (isNarrowOrCoarse) {
    const lowCores =
      typeof nav.hardwareConcurrency === 'number' &&
      nav.hardwareConcurrency <= 4;
    const lowMemory =
      typeof nav.deviceMemory === 'number' && nav.deviceMemory <= 4;
    if (lowCores || lowMemory) {
      return false;
    }
  }

  return detectWebGLSupport();
}

function subscribeMotionPreference(callback: () => void): () => void {
  if (typeof window === 'undefined') return () => {};
  const motionMq = window.matchMedia('(prefers-reduced-motion: reduce)');
  motionMq.addEventListener('change', callback);
  return () => {
    motionMq.removeEventListener('change', callback);
  };
}

export function HeroVisualStage({ className }: { className?: string }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [contextLost, setContextLost] = useState(false);
  const [paused, setPaused] = useState(false);

  const capableOf3D = useSyncExternalStore(
    subscribeMotionPreference,
    shouldUse3D,
    () => false
  );

  const use3D = capableOf3D && !contextLost;

  const handleContextLost = useCallback(() => {
    setContextLost(true);
  }, []);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        setPaused(!entry.isIntersecting);
      },
      { threshold: 0.05 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={containerRef}
      data-hero-mode={use3D ? '3d' : 'fallback'}
      data-hero-paused={String(paused)}
      className={cn(
        'relative h-[280px] w-full sm:h-[340px] lg:h-[440px]',
        className
      )}
    >
      {use3D ? (
        <WebGLErrorBoundary
          fallback={<HeroFallback2D />}
          onError={handleContextLost}
        >
          <HeroScene3D paused={paused} onContextLost={handleContextLost} />
        </WebGLErrorBoundary>
      ) : (
        <HeroFallback2D />
      )}
    </div>
  );
}
