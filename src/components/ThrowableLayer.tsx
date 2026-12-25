import React, { useEffect, useRef, useState } from 'react';
import {
  SOCIAL_CONSTANTS,
  THROWABLE_MAP,
  ThrowableEvent,
  ThrowableItemType,
} from '../data/socialData';

interface ThrowableLayerProps {
  events: ThrowableEvent[];
  onImpact: (event: ThrowableEvent) => void;
}

interface ActiveFlight {
  id: string;
  itemType: ThrowableItemType;
  emoji: string;
  startX: number;
  startY: number;
  endX: number;
  endY: number;
  arcHeight: number;
  startedAt: number;
  duration: number;
  event: ThrowableEvent;
}

interface SplashParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  color: string;
  shape: 'circle' | 'rect' | 'diamond';
  rot: number;
  vRot: number;
}

function findAvatarCenter(playerId: number): { x: number; y: number } {
  const candidates = document.querySelectorAll<HTMLElement>(`[data-player-avatar="${playerId}"]`);
  for (const el of candidates) {
    const rect = el.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
      return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
    }
  }
  return { x: window.innerWidth * 0.5, y: window.innerHeight * 0.4 };
}

function spawnSplashForItem(
  list: SplashParticle[],
  x: number,
  y: number,
  itemType: ThrowableItemType
) {
  const palettes: Record<ThrowableItemType, string[]> = {
    tomato: ['#ef4444', '#dc2626', '#fca5a5', '#991b1b'],
    money: ['#22c55e', '#4ade80', '#facc15', '#bbf7d0'],
    bomb: ['#f97316', '#94a3b8', '#fde047', '#475569'],
    ice: ['#38bdf8', '#7dd3fc', '#e0f2fe', '#0ea5e9'],
  };
  const colors = palettes[itemType];
  const count = itemType === 'bomb' ? 26 : 18;
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = (itemType === 'bomb' ? 90 : 55) + Math.random() * 145;
    list.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 45,
      size: itemType === 'money' ? 5 : 3 + Math.random() * 4,
      life: 0,
      maxLife: 0.48 + Math.random() * 0.28,
      color: colors[i % colors.length],
      shape:
        itemType === 'money' ? 'rect' : itemType === 'ice' ? 'diamond' : 'circle',
      rot: Math.random() * Math.PI * 2,
      vRot: (Math.random() - 0.5) * 12,
    });
  }
}

export function ThrowableLayer({ events, onImpact }: ThrowableLayerProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const flightsRef = useRef<ActiveFlight[]>([]);
  const splashesRef = useRef<SplashParticle[]>([]);
  const processedIdsRef = useRef<Set<string>>(new Set());
  const rafRef = useRef<number | null>(null);
  const lastTimeRef = useRef<number>(0);
  const onImpactRef = useRef(onImpact);
  const [, forceRender] = useState(0);

  useEffect(() => {
    onImpactRef.current = onImpact;
  }, [onImpact]);

  const startLoop = () => {
    if (rafRef.current !== null) return;
    lastTimeRef.current = performance.now();

    const tick = (now: number) => {
      const dt = Math.min((now - lastTimeRef.current) / 1000, 0.05);
      lastTimeRef.current = now;

      // Update flights
      const remainingFlights: ActiveFlight[] = [];
      let flightChanged = false;
      for (const f of flightsRef.current) {
        const elapsed = now - f.startedAt;
        if (elapsed >= f.duration) {
          spawnSplashForItem(splashesRef.current, f.endX, f.endY, f.itemType);
          onImpactRef.current(f.event);
          flightChanged = true;
        } else {
          remainingFlights.push(f);
        }
      }
      flightsRef.current = remainingFlights;

      // Draw splash particles on full-viewport canvas
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const dpr = Math.min(window.devicePixelRatio || 1, 2);
          const w = window.innerWidth;
          const h = window.innerHeight;
          const targetW = Math.round(w * dpr);
          const targetH = Math.round(h * dpr);
          if (canvas.width !== targetW || canvas.height !== targetH) {
            canvas.width = targetW;
            canvas.height = targetH;
          }
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          ctx.clearRect(0, 0, w, h);

          const alive: SplashParticle[] = [];
          for (const p of splashesRef.current) {
            p.life += dt;
            if (p.life >= p.maxLife) continue;
            p.vy += 260 * dt;
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            p.rot += p.vRot * dt;
            const alpha = Math.max(0, 1 - p.life / p.maxLife);
            ctx.save();
            ctx.globalAlpha = alpha;
            ctx.translate(p.x, p.y);
            ctx.rotate(p.rot);
            ctx.fillStyle = p.color;
            if (p.shape === 'rect') {
              ctx.fillRect(-p.size, -p.size * 0.55, p.size * 2, p.size * 1.1);
            } else if (p.shape === 'diamond') {
              ctx.beginPath();
              ctx.moveTo(0, -p.size);
              ctx.lineTo(p.size * 0.85, 0);
              ctx.lineTo(0, p.size);
              ctx.lineTo(-p.size * 0.85, 0);
              ctx.closePath();
              ctx.fill();
            } else {
              ctx.beginPath();
              ctx.arc(0, 0, p.size, 0, Math.PI * 2);
              ctx.fill();
            }
            ctx.restore();
            alive.push(p);
          }
          splashesRef.current = alive;
        }
      }

      if (flightsRef.current.length > 0 || flightChanged) {
        forceRender((n) => (n + 1) % 10000);
      }

      // Stop loop immediately when idle
      if (flightsRef.current.length === 0 && splashesRef.current.length === 0) {
        rafRef.current = null;
        return;
      }

      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
  };

  useEffect(() => {
    let added = false;
    const now = performance.now();
    for (const ev of events) {
      if (processedIdsRef.current.has(ev.id)) continue;
      processedIdsRef.current.add(ev.id);
      if (processedIdsRef.current.size > 100) {
        const first = processedIdsRef.current.values().next().value;
        if (first !== undefined) processedIdsRef.current.delete(first);
      }
      const start = findAvatarCenter(ev.fromPlayerId);
      const end = findAvatarCenter(ev.toPlayerId);
      const dist = Math.hypot(end.x - start.x, end.y - start.y);
      const arcHeight = Math.max(55, Math.min(160, dist * 0.35 + 45));
      flightsRef.current.push({
        id: ev.id,
        itemType: ev.itemType,
        emoji: THROWABLE_MAP[ev.itemType].emoji,
        startX: start.x,
        startY: start.y,
        endX: end.x,
        endY: end.y,
        arcHeight,
        startedAt: now,
        duration: SOCIAL_CONSTANTS.THROW_DURATION_MS,
        event: ev,
      });
      added = true;
    }
    if (added) {
      forceRender((n) => (n + 1) % 10000);
      startLoop();
    }
  }, [events]);

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const now = performance.now();

  return (
    <div
      className="fixed inset-0 pointer-events-none z-50 overflow-hidden"
      aria-hidden="true"
    >
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />

      {flightsRef.current.map((f) => {
        const t = Math.max(0, Math.min(1, (now - f.startedAt) / f.duration));
        const x = f.startX + (f.endX - f.startX) * t;
        const linearY = f.startY + (f.endY - f.startY) * t;
        const arcOffset = -4 * f.arcHeight * t * (1 - t);
        const y = linearY + arcOffset;
        const rot = t * 540;
        const scale = 0.95 + Math.sin(t * Math.PI) * 0.45;
        return (
          <div
            key={f.id}
            style={{
              position: 'absolute',
              left: 0,
              top: 0,
              transform: `translate3d(${x - 16}px, ${y - 16}px, 0) rotate(${rot}deg) scale(${scale})`,
              willChange: 'transform',
            }}
            className="text-3xl leading-none drop-shadow-[0_4px_10px_rgba(0,0,0,0.65)]"
          >
            {f.emoji}
          </div>
        );
      })}
    </div>
  );
}
