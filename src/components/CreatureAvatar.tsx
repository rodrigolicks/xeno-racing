import { useEffect, useRef } from 'react';
import { drawCreatureSprite } from '../game/creatureRenderer';
import { EvolutionBranch, EvolutionStage, SpeciesId } from '../game/types';

interface CreatureAvatarProps {
  speciesId: SpeciesId;
  stage: EvolutionStage;
  branch: EvolutionBranch | null;
  size?: number;
  animate?: boolean;
  poisoned?: boolean;
  guarded?: boolean;
  stimulated?: boolean;
  className?: string;
}

export function CreatureAvatar({
  speciesId,
  stage,
  branch,
  size = 56,
  animate = false,
  poisoned = false,
  guarded = false,
  stimulated = false,
  className = '',
}: CreatureAvatarProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = size * dpr;
    canvas.height = size * dpr;

    let rafId = 0;
    const render = (ts: number) => {
      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, size, size);
      drawCreatureSprite(ctx, {
        speciesId,
        stage,
        branch,
        x: size * 0.5,
        y: size * 0.54,
        scale: (size / 58) * 1.05,
        timeSec: animate ? ts / 1000 : 0.4,
        state: 'running',
        poisoned,
        guarded,
        stimulated,
      });
      ctx.restore();
      if (animate) {
        rafId = requestAnimationFrame(render);
      }
    };

    if (animate) {
      rafId = requestAnimationFrame(render);
    } else {
      render(400);
    }

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [speciesId, stage, branch, size, animate, poisoned, guarded, stimulated]);

  return (
    <canvas
      ref={canvasRef}
      style={{ width: size, height: size }}
      className={`shrink-0 ${className}`}
      aria-hidden="true"
    />
  );
}
