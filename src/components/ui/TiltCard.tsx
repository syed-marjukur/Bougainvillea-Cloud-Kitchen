'use client';

import {
  useRef,
  useState,
  useSyncExternalStore,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from 'react';
import { cn } from '@/lib/utils';

interface TiltCardProps {
  children: ReactNode;
  className?: string;
  disabled?: boolean;
  maxTilt?: number;
}

function subscribeTiltCapability(callback: () => void): () => void {
  if (typeof window === 'undefined') return () => {};
  const hoverMq = window.matchMedia('(hover: hover) and (pointer: fine)');
  const motionMq = window.matchMedia('(prefers-reduced-motion: reduce)');
  hoverMq.addEventListener('change', callback);
  motionMq.addEventListener('change', callback);
  return () => {
    hoverMq.removeEventListener('change', callback);
    motionMq.removeEventListener('change', callback);
  };
}

function getTiltCapability(): boolean {
  if (typeof window === 'undefined') return false;
  const hoverOk = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  return hoverOk && !reduceMotion;
}

export function TiltCard({
  children,
  className,
  disabled = false,
  maxTilt = 5,
}: TiltCardProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const supportsTilt = useSyncExternalStore(
    subscribeTiltCapability,
    getTiltCapability,
    () => false
  );
  const canTilt = !disabled && supportsTilt;
  const [hovered, setHovered] = useState(false);
  const [transform, setTransform] = useState(
    'perspective(1000px) rotateX(0deg) rotateY(0deg)'
  );
  const [glare, setGlare] = useState({ x: 50, y: 50 });

  const handlePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!canTilt || !cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;

    const px = (event.clientX - rect.left) / rect.width;
    const py = (event.clientY - rect.top) / rect.height;
    const clampedX = Math.max(0, Math.min(1, px));
    const clampedY = Math.max(0, Math.min(1, py));

    const rotateY = (clampedX - 0.5) * (maxTilt * 2);
    const rotateX = -(clampedY - 0.5) * (maxTilt * 2);

    setTransform(
      `perspective(1000px) rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg)`
    );
    setGlare({ x: clampedX * 100, y: clampedY * 100 });
    setHovered(true);
  };

  const handlePointerLeave = () => {
    setHovered(false);
    setTransform('perspective(1000px) rotateX(0deg) rotateY(0deg)');
  };

  return (
    <div
      ref={cardRef}
      onPointerMove={handlePointerMove}
      onPointerEnter={() => {
        if (canTilt) setHovered(true);
      }}
      onPointerLeave={handlePointerLeave}
      style={{
        transform: canTilt ? transform : undefined,
        transformStyle: canTilt ? 'preserve-3d' : undefined,
        transition: hovered
          ? 'transform 110ms ease-out'
          : 'transform 340ms cubic-bezier(0.22, 1, 0.36, 1)',
      }}
      className={cn(
        'relative will-change-transform active:scale-[0.988] sm:active:scale-100',
        className
      )}
    >
      {children}

      {/* Specular warm highlight glare on hover-capable desktops */}
      {canTilt ? (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-[inherit] transition-opacity duration-200"
          style={{
            opacity: hovered ? 1 : 0,
            background: `radial-gradient(circle at ${glare.x}% ${glare.y}%, rgba(255, 253, 245, 0.44), transparent 58%)`,
          }}
        />
      ) : null}
    </div>
  );
}
