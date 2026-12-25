import React, { useEffect, useRef, useState } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { soundEngine } from '../utils/sound';

interface Dice3DProps {
  values: [number, number];
  rollId: number;
  rolling: boolean;
  doubleBanner: 'none' | 'turn' | 'escape';
  size?: 'sm' | 'md';
}

const FACE_ROTATIONS: Record<number, { x: number; y: number }> = {
  1: { x: 0, y: 0 },
  2: { x: 0, y: -90 },
  3: { x: -90, y: 0 },
  4: { x: 90, y: 0 },
  5: { x: 0, y: 90 },
  6: { x: 180, y: 0 },
};

const PIP_LAYOUTS: Record<number, Array<[number, number]>> = {
  1: [[50, 50]],
  2: [
    [28, 28],
    [72, 72],
  ],
  3: [
    [28, 28],
    [50, 50],
    [72, 72],
  ],
  4: [
    [28, 28],
    [72, 28],
    [28, 72],
    [72, 72],
  ],
  5: [
    [28, 28],
    [72, 28],
    [50, 50],
    [28, 72],
    [72, 72],
  ],
  6: [
    [28, 24],
    [72, 24],
    [28, 50],
    [72, 50],
    [28, 76],
    [72, 76],
  ],
};

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

/**
 * Multi-bounce parabolic vertical height (negative px = airborne above table felt)
 * Phase 1 (0..0.48): Launch arc up to -maxLift and drop to table impact #1
 * Phase 2 (0.48..0.78): Bounce #1 rebound and impact #2
 * Phase 3 (0.78..1.00): Final micro settle hop
 */
function computeBounceHeight(t: number, maxLift: number): number {
  if (t <= 0 || t >= 1) return 0;
  if (t < 0.48) {
    const p = t / 0.48;
    return -4 * p * (1 - p) * maxLift;
  }
  if (t < 0.78) {
    const p = (t - 0.48) / 0.3;
    return -4 * p * (1 - p) * (maxLift * 0.34);
  }
  const p = (t - 0.78) / 0.22;
  return -4 * p * (1 - p) * (maxLift * 0.11);
}

function getRestingTransform(value: number, dieIndex: number): string {
  const face = FACE_ROTATIONS[value] ?? FACE_ROTATIONS[1];
  const rx = face.x + (dieIndex === 0 ? -9 : -7);
  const ry = face.y + (dieIndex === 0 ? 8 : -9);
  const rz = dieIndex === 0 ? -4 : 5;
  return `translate3d(0px, 0px, 0px) scale(1) rotateX(${rx}deg) rotateY(${ry}deg) rotateZ(${rz}deg)`;
}

function DieFace({ value, transform }: { value: number; transform: string }) {
  const pips = PIP_LAYOUTS[value] ?? [];
  const isOne = value === 1;
  return (
    <div className="dice-face" style={{ transform }}>
      {pips.map(([cx, cy], idx) => (
        <span
          key={idx}
          className="dice-pip absolute rounded-full"
          style={{
            left: `${cx}%`,
            top: `${cy}%`,
            width: isOne ? '28%' : '18.5%',
            height: isOne ? '28%' : '18.5%',
            transform: 'translate(-50%, -50%)',
            background: isOne
              ? 'radial-gradient(circle at 38% 36%, #fb7185 0%, #e11d48 52%, #881337 100%)'
              : 'radial-gradient(circle at 38% 36%, #334155 0%, #1e293b 52%, #090d16 100%)',
          }}
        />
      ))}
    </div>
  );
}

const SingleDieCube = React.forwardRef<
  HTMLDivElement,
  {
    initialTransform: string;
    pxSize: number;
  }
>(function SingleDieCube({ initialTransform, pxSize }, ref) {
  const half = pxSize / 2;
  return (
    <div
      className="dice-scene flex items-center justify-center"
      style={{ width: pxSize + 10, height: pxSize + 10 }}
    >
      <div
        ref={ref}
        className="dice-cube"
        style={{
          width: pxSize,
          height: pxSize,
          transform: initialTransform,
        }}
      >
        {/* Solid opaque ivory core prevents seam gaps through rounded corners */}
        <div className="dice-core" />
        <div className="dice-core" style={{ transform: 'rotateY(90deg)' }} />
        <div className="dice-core" style={{ transform: 'rotateX(90deg)' }} />
        <DieFace value={1} transform={`translateZ(${half}px)`} />
        <DieFace value={2} transform={`rotateY(90deg) translateZ(${half}px)`} />
        <DieFace value={3} transform={`rotateX(90deg) translateZ(${half}px)`} />
        <DieFace value={4} transform={`rotateX(-90deg) translateZ(${half}px)`} />
        <DieFace value={5} transform={`rotateY(-90deg) translateZ(${half}px)`} />
        <DieFace value={6} transform={`rotateY(180deg) translateZ(${half}px)`} />
      </div>
    </div>
  );
});

export function Dice3D({ values, rollId, rolling, doubleBanner, size = 'md' }: Dice3DProps) {
  const { t } = useLanguage();
  const pxSize = size === 'sm' ? 42 : 56;
  const maxLift = size === 'sm' ? 36 : 50;

  const cube0Ref = useRef<HTMLDivElement | null>(null);
  const cube1Ref = useRef<HTMLDivElement | null>(null);
  const shadow0Ref = useRef<HTMLDivElement | null>(null);
  const shadow1Ref = useRef<HTMLDivElement | null>(null);
  const prevValuesRef = useRef<[number, number]>(values);
  // Strictly initialized to current rollId on mount so Dice3D NEVER auto-spins on mount/remount
  const lastAnimatedRollIdRef = useRef<number>(rollId);
  const activeRafRef = useRef<number | null>(null);
  const [settledBadgeKey, setSettledBadgeKey] = useState<number>(0);

  const lockRestingFaces = (d0: number, d1: number) => {
    if (cube0Ref.current) {
      cube0Ref.current.style.transition = 'none';
      cube0Ref.current.style.transform = getRestingTransform(d0, 0);
    }
    if (cube1Ref.current) {
      cube1Ref.current.style.transition = 'none';
      cube1Ref.current.style.transform = getRestingTransform(d1, 1);
    }
    if (shadow0Ref.current) {
      shadow0Ref.current.style.transition = 'none';
      shadow0Ref.current.style.transform = 'scale(1.04, 1)';
      shadow0Ref.current.style.opacity = '0.56';
    }
    if (shadow1Ref.current) {
      shadow1Ref.current.style.transition = 'none';
      shadow1Ref.current.style.transform = 'scale(1.04, 1)';
      shadow1Ref.current.style.opacity = '0.56';
    }
  };

  useEffect(() => {
    // Always cancel any running rAF before deciding whether to animate or snap statically
    if (activeRafRef.current !== null) {
      cancelAnimationFrame(activeRafRef.current);
      activeRafRef.current = null;
    }

    // Hard lock: ONLY run 3D roll animation when rolling === true AND rollId strictly advanced
    if (!rolling || rollId <= lastAnimatedRollIdRef.current) {
      // Keep last rolled faces displayed statically with no transition/spin
      lockRestingFaces(values[0], values[1]);
      prevValuesRef.current = values;
      return;
    }

    // Consume this rollId immediately so it can NEVER replay on re-render or remount
    lastAnimatedRollIdRef.current = rollId;
    setSettledBadgeKey(0);

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (reducedMotion) {
      lockRestingFaces(values[0], values[1]);
      prevValuesRef.current = values;
      setSettledBadgeKey(rollId);
      return;
    }

    const startFace0 = FACE_ROTATIONS[prevValuesRef.current[0]] ?? FACE_ROTATIONS[1];
    const startFace1 = FACE_ROTATIONS[prevValuesRef.current[1]] ?? FACE_ROTATIONS[1];
    const endFace0 = FACE_ROTATIONS[values[0]] ?? FACE_ROTATIONS[1];
    const endFace1 = FACE_ROTATIONS[values[1]] ?? FACE_ROTATIONS[1];

    const startX0 = startFace0.x - 9;
    const startY0 = startFace0.y + 8;
    const startZ0 = -4;

    const startX1 = startFace1.x - 7;
    const startY1 = startFace1.y - 9;
    const startZ1 = 5;

    // 2.5 to 3.5 full rotations per roll so dice tumble cleanly in 3D space
    const targetX0 = endFace0.x - 9 + (rollId % 2 === 0 ? 720 : 1080);
    const targetY0 = endFace0.y + 8 + 720;
    const targetZ0 = -4 + 360;

    const targetX1 = endFace1.x - 7 + 720;
    const targetY1 = endFace1.y - 9 + (rollId % 2 === 0 ? 1080 : 720);
    const targetZ1 = 5 - 360;

    const durationMs = 750;
    const startTime = performance.now();
    let bounced1 = false;
    let bounced2 = false;

    if (cube0Ref.current) cube0Ref.current.style.transition = 'none';
    if (cube1Ref.current) cube1Ref.current.style.transition = 'none';

    const applyFrame = (now: number) => {
      const rawT = Math.min(1, (now - startTime) / durationMs);
      const ease = easeOutCubic(rawT);

      if (rawT >= 0.48 && !bounced1) {
        bounced1 = true;
        soundEngine.playDiceBounce(1);
      }
      if (rawT >= 0.78 && !bounced2) {
        bounced2 = true;
        soundEngine.playDiceBounce(2);
      }

      const h0 = computeBounceHeight(rawT, maxLift);
      const h1 = computeBounceHeight(Math.min(1, rawT * 1.03), maxLift * 0.94);

      const s0 = 1 + (Math.abs(h0) / maxLift) * 0.22;
      const s1 = 1 + (Math.abs(h1) / maxLift) * 0.2;

      // Subtle lateral scatter that converges cleanly back to center on landing
      const scatter = Math.sin(rawT * Math.PI) * (1 - rawT) * 14;

      const rx0 = startX0 + (targetX0 - startX0) * ease;
      const ry0 = startY0 + (targetY0 - startY0) * ease;
      const rz0 = startZ0 + (targetZ0 - startZ0) * ease;

      const rx1 = startX1 + (targetX1 - startX1) * ease;
      const ry1 = startY1 + (targetY1 - startY1) * ease;
      const rz1 = startZ1 + (targetZ1 - startZ1) * ease;

      if (cube0Ref.current) {
        cube0Ref.current.style.transform = `translate3d(${-scatter.toFixed(1)}px, ${h0.toFixed(
          1
        )}px, 0px) scale(${s0.toFixed(3)}) rotateX(${rx0.toFixed(1)}deg) rotateY(${ry0.toFixed(
          1
        )}deg) rotateZ(${rz0.toFixed(1)}deg)`;
      }
      if (cube1Ref.current) {
        cube1Ref.current.style.transform = `translate3d(${scatter.toFixed(1)}px, ${h1.toFixed(
          1
        )}px, 0px) scale(${s1.toFixed(3)}) rotateX(${rx1.toFixed(1)}deg) rotateY(${ry1.toFixed(
          1
        )}deg) rotateZ(${rz1.toFixed(1)}deg)`;
      }

      // Dynamic floor shadows shrink & fade as dice gain altitude, widen & darken at impact
      const lift0 = Math.min(1, Math.abs(h0) / maxLift);
      const lift1 = Math.min(1, Math.abs(h1) / maxLift);
      if (shadow0Ref.current) {
        shadow0Ref.current.style.transform = `translateX(${-scatter.toFixed(1)}px) scale(${(
          1.08 -
          lift0 * 0.45
        ).toFixed(2)}, ${(1 - lift0 * 0.35).toFixed(2)})`;
        shadow0Ref.current.style.opacity = (0.58 - lift0 * 0.36).toFixed(2);
      }
      if (shadow1Ref.current) {
        shadow1Ref.current.style.transform = `translateX(${scatter.toFixed(1)}px) scale(${(
          1.08 -
          lift1 * 0.45
        ).toFixed(2)}, ${(1 - lift1 * 0.35).toFixed(2)})`;
        shadow1Ref.current.style.opacity = (0.58 - lift1 * 0.36).toFixed(2);
      }

      if (rawT < 1) {
        activeRafRef.current = requestAnimationFrame(applyFrame);
      } else {
        activeRafRef.current = null;
        lockRestingFaces(values[0], values[1]);
        prevValuesRef.current = values;
        setSettledBadgeKey(rollId);
      }
    };

    activeRafRef.current = requestAnimationFrame(applyFrame);
    return () => {
      if (activeRafRef.current !== null) {
        cancelAnimationFrame(activeRafRef.current);
        activeRafRef.current = null;
      }
    };
  }, [rolling, rollId, values[0], values[1], maxLift]);

  // Also synchronize lastAnimatedRollIdRef downward if a brand new game resets rollId to 0
  useEffect(() => {
    if (rollId === 0 && !rolling) {
      lastAnimatedRollIdRef.current = 0;
      setSettledBadgeKey(0);
    }
  }, [rollId, rolling]);

  useEffect(() => {
    if (settledBadgeKey === 0) return;
    const timer = window.setTimeout(() => {
      setSettledBadgeKey(0);
    }, 1500);
    return () => window.clearTimeout(timer);
  }, [settledBadgeKey]);

  const totalSteps = values[0] + values[1];
  const isDouble = values[0] === values[1];
  const showTotalBadge = !rolling && settledBadgeKey > 0 && rollId === settledBadgeKey;

  return (
    <div className="relative flex flex-col items-center justify-center select-none pt-4">
      {/* Spring Pop-Up Result Badge */}
      {(showTotalBadge || doubleBanner !== 'none') && (
        <div
          key={`badge-${rollId}-${doubleBanner}`}
          role="status"
          aria-live="polite"
          className={`animate-total-pop pointer-events-none absolute left-1/2 -top-2 z-30 whitespace-nowrap rounded-full px-3.5 py-1 text-[11px] sm:text-xs font-extrabold tracking-wide shadow-[0_8px_24px_rgba(0,0,0,0.5)] ${
            doubleBanner !== 'none' || isDouble
              ? 'border border-amber-200/85 bg-gradient-to-r from-amber-500 via-yellow-300 to-amber-500 text-slate-950 shadow-[0_6px_24px_rgba(245,196,81,0.55)]'
              : 'border border-emerald-200/70 bg-gradient-to-r from-emerald-500 via-teal-400 to-emerald-500 text-slate-950 shadow-[0_6px_22px_rgba(16,185,129,0.45)]'
          }`}
        >
          {doubleBanner === 'escape'
            ? t.doubleEscape
            : isDouble || doubleBanner === 'turn'
              ? `✨ ${t.diceDoubleSteps(totalSteps)}`
              : `${totalSteps}!`}
        </div>
      )}

      <div className="flex items-center gap-4 sm:gap-5">
        <SingleDieCube
          ref={cube0Ref}
          initialTransform={getRestingTransform(values[0], 0)}
          pxSize={pxSize}
        />
        <SingleDieCube
          ref={cube1Ref}
          initialTransform={getRestingTransform(values[1], 1)}
          pxSize={pxSize}
        />
      </div>

      {/* Dynamic Floor Contact Shadows */}
      <div className="mt-2.5 flex items-center gap-8 sm:gap-10 pointer-events-none">
        <div
          ref={shadow0Ref}
          className="h-2 w-10 rounded-full bg-black/65 blur-[2.5px] will-change-transform"
        />
        <div
          ref={shadow1Ref}
          className="h-2 w-10 rounded-full bg-black/65 blur-[2.5px] will-change-transform"
        />
      </div>
    </div>
  );
}
