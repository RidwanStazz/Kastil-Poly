import React, { useEffect, useRef } from 'react';
import { BOARD_TILES } from '../data/boardData';

export type ParticleEffectKind =
  | 'buy'
  | 'upgrade'
  | 'landmark'
  | 'takeover'
  | 'bomb'
  | 'victory'
  | 'shield'
  | 'quake';

export interface ParticleBurstEvent {
  id: number;
  kind: ParticleEffectKind;
  tileIndex?: number;
  color?: string;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  life: number;
  maxLife: number;
  color: string;
  rotation: number;
  vRot: number;
  gravity: number;
  shape: 'circle' | 'rect' | 'star' | 'coin';
}

interface BeamEffect {
  x: number;
  y: number;
  width: number;
  life: number;
  maxLife: number;
  color: string;
}

interface FlashEffect {
  life: number;
  maxLife: number;
  color: string;
  intensity: number;
}

interface ParticleOverlayProps {
  bursts: ParticleBurstEvent[];
  quality: 'full' | 'light';
}

function getOrigin(tileIndex: number | undefined, w: number, h: number): { x: number; y: number } {
  if (tileIndex === undefined || !BOARD_TILES[tileIndex]) {
    return { x: w * 0.5, y: h * 0.5 };
  }
  const tile = BOARD_TILES[tileIndex];
  return {
    x: ((tile.col - 0.5) / 8) * w,
    y: ((tile.row - 0.5) / 8) * h,
  };
}

function drawStar(ctx: CanvasRenderingContext2D, r: number) {
  ctx.beginPath();
  for (let i = 0; i < 5; i++) {
    const outerAngle = (i * 2 * Math.PI) / 5 - Math.PI / 2;
    const innerAngle = outerAngle + Math.PI / 5;
    const ox = Math.cos(outerAngle) * r;
    const oy = Math.sin(outerAngle) * r;
    const ix = Math.cos(innerAngle) * (r * 0.45);
    const iy = Math.sin(innerAngle) * (r * 0.45);
    if (i === 0) ctx.moveTo(ox, oy);
    else ctx.lineTo(ox, oy);
    ctx.lineTo(ix, iy);
  }
  ctx.closePath();
  ctx.fill();
}

export function ParticleOverlay({ bursts, quality }: ParticleOverlayProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const particlesRef = useRef<Particle[]>([]);
  const beamsRef = useRef<BeamEffect[]>([]);
  const flashRef = useRef<FlashEffect | null>(null);
  const rafRef = useRef<number | null>(null);
  const lastTimeRef = useRef<number>(0);
  const processedIdsRef = useRef<Set<number>>(new Set());

  const startLoop = () => {
    if (rafRef.current !== null) return;
    lastTimeRef.current = performance.now();

    const step = (now: number) => {
      const canvas = canvasRef.current;
      if (!canvas) {
        rafRef.current = null;
        return;
      }
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        rafRef.current = null;
        return;
      }

      const rawDt = (now - lastTimeRef.current) / 1000;
      const dt = Math.min(rawDt, 0.05);
      lastTimeRef.current = now;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      const targetW = Math.max(1, Math.round(rect.width * dpr));
      const targetH = Math.max(1, Math.round(rect.height * dpr));
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, rect.width, rect.height);

      // Draw impact flash
      const flash = flashRef.current;
      if (flash) {
        flash.life += dt;
        if (flash.life >= flash.maxLife) {
          flashRef.current = null;
        } else {
          const p = 1 - flash.life / flash.maxLife;
          ctx.fillStyle = flash.color;
          ctx.globalAlpha = p * flash.intensity;
          ctx.fillRect(0, 0, rect.width, rect.height);
          ctx.globalAlpha = 1;
        }
      }

      // Draw vertical beams (Landmark)
      const nextBeams: BeamEffect[] = [];
      for (const beam of beamsRef.current) {
        beam.life += dt;
        if (beam.life < beam.maxLife) {
          const progress = beam.life / beam.maxLife;
          const alpha = Math.sin(progress * Math.PI) * 0.65;
          const grad = ctx.createLinearGradient(beam.x, beam.y + 40, beam.x, 0);
          grad.addColorStop(0, `${beam.color}`);
          grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
          ctx.globalAlpha = Math.max(0, alpha);
          ctx.fillStyle = grad;
          ctx.fillRect(
            beam.x - beam.width * 0.5 * (1 - progress * 0.3),
            0,
            beam.width * (1 - progress * 0.3),
            beam.y + 30
          );
          ctx.globalAlpha = 1;
          nextBeams.push(beam);
        }
      }
      beamsRef.current = nextBeams;

      // Update & draw particles
      const alive: Particle[] = [];
      for (const p of particlesRef.current) {
        p.life += dt;
        if (p.life >= p.maxLife) continue;
        p.vy += p.gravity * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.rotation += p.vRot * dt;
        const lifeRatio = 1 - p.life / p.maxLife;
        ctx.save();
        ctx.globalAlpha = Math.max(0, lifeRatio * p.alpha);
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        ctx.fillStyle = p.color;

        if (p.shape === 'circle') {
          ctx.beginPath();
          ctx.arc(0, 0, p.size, 0, Math.PI * 2);
          ctx.fill();
        } else if (p.shape === 'coin') {
          ctx.beginPath();
          ctx.ellipse(0, 0, p.size, p.size * 0.72, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = 'rgba(255,255,255,0.65)';
          ctx.lineWidth = 0.8;
          ctx.stroke();
        } else if (p.shape === 'star') {
          drawStar(ctx, p.size * 1.25);
        } else {
          ctx.fillRect(-p.size, -p.size * 0.5, p.size * 2, p.size);
        }

        ctx.restore();
        alive.push(p);
      }
      particlesRef.current = alive;

      // Stop loop immediately when idle for zero background CPU usage
      if (particlesRef.current.length === 0 && beamsRef.current.length === 0 && !flashRef.current) {
        ctx.clearRect(0, 0, rect.width, rect.height);
        rafRef.current = null;
        return;
      }

      rafRef.current = requestAnimationFrame(step);
    };

    rafRef.current = requestAnimationFrame(step);
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || bursts.length === 0) return;

    const rect = canvas.getBoundingClientRect();
    const w = rect.width || 500;
    const h = rect.height || 500;
    const scaleCount = quality === 'light' ? 0.45 : 1;

    let added = false;
    for (const ev of bursts) {
      if (processedIdsRef.current.has(ev.id)) continue;
      processedIdsRef.current.add(ev.id);
      added = true;

      // Keep processed ID set bounded
      if (processedIdsRef.current.size > 120) {
        const first = processedIdsRef.current.values().next().value;
        if (first !== undefined) processedIdsRef.current.delete(first);
      }

      const origin = getOrigin(ev.tileIndex, w, h);

      if (ev.kind === 'buy' || ev.kind === 'upgrade') {
        const count = Math.max(8, Math.round((ev.kind === 'upgrade' ? 24 : 18) * scaleCount));
        const accent = ev.color ?? '#facc15';
        for (let i = 0; i < count; i++) {
          const angle = Math.random() * Math.PI * 2;
          const speed = 65 + Math.random() * 140;
          particlesRef.current.push({
            x: origin.x,
            y: origin.y,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed - 65,
            size: 2.8 + Math.random() * 2.8,
            alpha: 1,
            life: 0,
            maxLife: 0.65 + Math.random() * 0.35,
            color: i % 3 === 0 ? accent : i % 2 === 0 ? '#fde047' : '#fbbf24',
            rotation: Math.random() * Math.PI * 2,
            vRot: (Math.random() - 0.5) * 9,
            gravity: 260,
            shape: i % 2 === 0 ? 'coin' : 'star',
          });
        }
      } else if (ev.kind === 'landmark') {
        beamsRef.current.push({
          x: origin.x,
          y: origin.y,
          width: 48,
          life: 0,
          maxLife: 0.9,
          color: 'rgba(251, 191, 36, 0.85)',
        });
        if (quality === 'full') {
          flashRef.current = { life: 0, maxLife: 0.32, color: '#fef08a', intensity: 0.28 };
        }
        const count = Math.max(16, Math.round(42 * scaleCount));
        for (let i = 0; i < count; i++) {
          const angle = Math.random() * Math.PI * 2;
          const speed = 80 + Math.random() * 220;
          particlesRef.current.push({
            x: origin.x,
            y: origin.y,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed - 105,
            size: 3.5 + Math.random() * 4,
            alpha: 1,
            life: 0,
            maxLife: 0.85 + Math.random() * 0.55,
            color: i % 3 === 0 ? '#fef9c3' : i % 2 === 0 ? '#facc15' : '#f59e0b',
            rotation: Math.random() * Math.PI * 2,
            vRot: (Math.random() - 0.5) * 10,
            gravity: 220,
            shape: i % 3 === 0 ? 'star' : 'coin',
          });
        }
      } else if (ev.kind === 'takeover' || ev.kind === 'bomb') {
        if (quality === 'full') {
          flashRef.current = {
            life: 0,
            maxLife: 0.28,
            color: ev.kind === 'bomb' ? '#ef4444' : '#f97316',
            intensity: 0.36,
          };
        }
        const count = Math.max(20, Math.round(52 * scaleCount));
        for (let i = 0; i < count; i++) {
          const angle = Math.random() * Math.PI * 2;
          const speed = 90 + Math.random() * 270;
          particlesRef.current.push({
            x: origin.x,
            y: origin.y,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed - 80,
            size: 3 + Math.random() * 4.5,
            alpha: 1,
            life: 0,
            maxLife: 0.65 + Math.random() * 0.5,
            color:
              i % 4 === 0
                ? '#fde047'
                : i % 3 === 0
                  ? '#f97316'
                  : i % 2 === 0
                    ? '#ef4444'
                    : '#fff7ed',
            rotation: Math.random() * Math.PI * 2,
            vRot: (Math.random() - 0.5) * 14,
            gravity: 310,
            shape: i % 3 === 0 ? 'star' : 'circle',
          });
        }
      } else if (ev.kind === 'shield') {
        const count = Math.max(8, Math.round(18 * scaleCount));
        for (let i = 0; i < count; i++) {
          const angle = (i / count) * Math.PI * 2;
          const speed = 60 + Math.random() * 60;
          particlesRef.current.push({
            x: origin.x,
            y: origin.y,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed - 20,
            size: 3 + Math.random() * 2,
            alpha: 0.95,
            life: 0,
            maxLife: 0.55 + Math.random() * 0.25,
            color: i % 2 === 0 ? '#5eead4' : '#38bdf8',
            rotation: 0,
            vRot: 4,
            gravity: 40,
            shape: 'circle',
          });
        }
      } else if (ev.kind === 'quake') {
        const count = Math.max(12, Math.round(28 * scaleCount));
        for (let i = 0; i < count; i++) {
          const angle = Math.random() * Math.PI * 2;
          const speed = 40 + Math.random() * 110;
          particlesRef.current.push({
            x: origin.x,
            y: origin.y,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed - 30,
            size: 3 + Math.random() * 3.5,
            alpha: 0.85,
            life: 0,
            maxLife: 0.65 + Math.random() * 0.3,
            color: i % 2 === 0 ? '#d97706' : '#cbd5e1',
            rotation: Math.random() * Math.PI,
            vRot: (Math.random() - 0.5) * 6,
            gravity: 220,
            shape: 'rect',
          });
        }
      } else if (ev.kind === 'victory') {
        const colors = ['#facc15', '#38bdf8', '#fb7185', '#34d399', '#a78bfa', '#f97316'];
        const count = Math.max(36, Math.round(90 * scaleCount));
        for (let i = 0; i < count; i++) {
          particlesRef.current.push({
            x: Math.random() * w,
            y: -15 - Math.random() * h * 0.45,
            vx: (Math.random() - 0.5) * 85,
            vy: 90 + Math.random() * 150,
            size: 3.5 + Math.random() * 3.5,
            alpha: 1,
            life: 0,
            maxLife: 2.2 + Math.random() * 1.4,
            color: colors[i % colors.length],
            rotation: Math.random() * Math.PI * 2,
            vRot: (Math.random() - 0.5) * 12,
            gravity: 95,
            shape: i % 4 === 0 ? 'star' : 'rect',
          });
        }
      }
    }

    if (added) startLoop();
  }, [bursts, quality]);

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      data-testid="particle-canvas"
      className="pointer-events-none absolute inset-0 z-40 h-full w-full rounded-2xl sm:rounded-[22px]"
      aria-hidden="true"
    />
  );
}
