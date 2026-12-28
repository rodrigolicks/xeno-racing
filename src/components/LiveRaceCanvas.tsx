import { useEffect, useMemo, useRef, useState } from 'react';
import { FastForward, Flame, PauseCircle, Shield, Volume2, VolumeX, Zap } from 'lucide-react';
import { drawCreatureSprite } from '../game/creatureRenderer';
import { SPECIES_CATALOG } from '../game/data';
import { PLAYER_ID } from '../game/engine';
import { soundEngine } from '../game/sound';
import {
  Creature,
  GameState,
  RaceFinishEntry,
  TacticalOrderType,
  TrackHazard,
} from '../game/types';

interface LiveRaceCanvasProps {
  state: GameState;
  muted: boolean;
  onToggleMute: () => void;
  onRaceFinished: (results: RaceFinishEntry[]) => void;
}

interface RunnerSim {
  creature: Creature;
  lane: number;
  pos: number; // 0 to 100
  vel: number;
  stamina: number; // 0 to 100
  stumbleTimer: number;
  orderType: TacticalOrderType | null;
  orderTimer: number;
  boostTimer: number;
  shieldAvailable: boolean; // armored stage 3 branch passive
  turboTriggered: boolean;
  finished: boolean;
  finishTimeSec: number;
  stumbles: number;
  sabotageTriggered: boolean;
  tacticalOrdersUsed: number;
  hitHazardIds: Set<string>;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
}

interface HudSnapshot {
  elapsedSec: number;
  countdown: number; // 3, 2, 1, 0 (GO!)
  rankings: { creatureId: string; name: string; pos: number; stamina: number; isPlayerOwned: boolean; finished: boolean }[];
  tacticalCharges: Record<string, number>;
  activeOrders: Record<string, TacticalOrderType | null>;
}

export function LiveRaceCanvas({
  state,
  muted,
  onToggleMute,
  onRaceFinished,
}: LiveRaceCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const runnersRef = useRef<RunnerSim[]>([]);
  const particlesRef = useRef<Particle[]>([]);
  const speedMultRef = useRef<1 | 2>(1);
  const finishTriggeredRef = useRef(false);

  const [speedMult, setSpeedMult] = useState<1 | 2>(1);
  const [commentary, setCommentary] = useState<string[]>([
    `Competidoras posicionadas no grid de ${state.currentTrack.name}.`,
  ]);

  const lineupCreatures = useMemo(
    () =>
      state.raceLineupIds
        .map((id) => state.creatures.find((c) => c.id === id))
        .filter((c): c is Creature => Boolean(c)),
    [state.raceLineupIds, state.creatures]
  );

  const playerOwnedRacers = useMemo(
    () => lineupCreatures.filter((c) => c.sponsorId === PLAYER_ID),
    [lineupCreatures]
  );

  const playerBetCreatureIds = useMemo(
    () => new Set(state.bets.filter((b) => b.tycoonId === PLAYER_ID).map((b) => b.creatureId)),
    [state.bets]
  );

  const [selectedControlledId, setSelectedControlledId] = useState<string>(
    playerOwnedRacers[0]?.id ?? ''
  );

  const [hud, setHud] = useState<HudSnapshot>(() => ({
    elapsedSec: 0,
    countdown: 3,
    rankings: lineupCreatures.map((c) => ({
      creatureId: c.id,
      name: c.name,
      pos: 0,
      stamina: 100,
      isPlayerOwned: c.sponsorId === PLAYER_ID,
      finished: false,
    })),
    tacticalCharges: Object.fromEntries(playerOwnedRacers.map((c) => [c.id, 2])),
    activeOrders: Object.fromEntries(playerOwnedRacers.map((c) => [c.id, null])),
  }));

  const chargesRef = useRef<Record<string, number>>(
    Object.fromEntries(playerOwnedRacers.map((c) => [c.id, 2]))
  );

  const pushCommentary = (line: string) => {
    setCommentary((prev) => [line, ...prev].slice(0, 5));
  };

  const issueTacticalOrder = (order: TacticalOrderType) => {
    const targetId = selectedControlledId || playerOwnedRacers[0]?.id;
    if (!targetId) return;
    if ((chargesRef.current[targetId] ?? 0) <= 0) return;

    const runner = runnersRef.current.find((r) => r.creature.id === targetId);
    if (!runner || runner.finished || hud.countdown > 0) return;

    chargesRef.current[targetId] -= 1;
    const isPyro = runner.creature.speciesId === 'pyrokit';
    const baseDur = order === 'sprint' ? 2.6 : order === 'focus' ? 3.2 : 2.5;
    runner.orderType = order;
    runner.orderTimer = isPyro ? baseDur * 1.3 : baseDur;
    runner.tacticalOrdersUsed += 1;

    soundEngine.playBoost();

    const labelMap: Record<TacticalOrderType, string> = {
      sprint: 'Arrancada Turbo',
      focus: 'Foco Total',
      pace: 'Cadência de Recuperação',
    };
    pushCommentary(`Ordem ao vivo: ${runner.creature.name} ativou ${labelMap[order]}!`);
  };

  // Keyboard shortcuts 1 / 2 / 3 for tactical orders
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === '1') issueTacticalOrder('sprint');
      if (e.key === '2') issueTacticalOrder('focus');
      if (e.key === '3') issueTacticalOrder('pace');
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  useEffect(() => {
    speedMultRef.current = speedMult;
  }, [speedMult]);

  // Main 60fps Race Simulation & Canvas Renderer
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    finishTriggeredRef.current = false;
    particlesRef.current = [];

    runnersRef.current = lineupCreatures.map((creature, lane) => ({
      creature,
      lane,
      pos: 0,
      vel: 0,
      stamina: Math.max(58, 100 - creature.fatigue * 0.35),
      stumbleTimer: creature.modifiers.sonicJammedBy ? 0.9 : 0,
      orderType: null,
      orderTimer: 0,
      boostTimer: 0,
      shieldAvailable: creature.stage === 3 && creature.branch === 'armored',
      turboTriggered: false,
      finished: false,
      finishTimeSec: 0,
      stumbles: 0,
      sabotageTriggered: Boolean(
        creature.modifiers.poisonedBy ||
          creature.modifiers.sonicJammedBy ||
          creature.modifiers.litteredBy
      ),
      tacticalOrdersUsed: 0,
      hitHazardIds: new Set<string>(),
    }));

    // Generate static starfield
    const stars = Array.from({ length: 70 }, (_, i) => ({
      x: (i * 197.3) % 1000,
      y: (i * 89.7) % 140,
      r: (i % 3) * 0.7 + 0.7,
      speed: 8 + (i % 4) * 6,
    }));

    let countdownClock = 2.4; // 3..2..1..GO
    let lastBeepStep = 4;
    let raceElapsed = 0;
    let lastHudSync = 0;
    let lastTs = performance.now();
    let rafId = 0;

    const spawnParticles = (x: number, y: number, color: string, count = 8) => {
      for (let i = 0; i < count; i++) {
        particlesRef.current.push({
          x,
          y,
          vx: -40 - Math.random() * 90,
          vy: (Math.random() - 0.5) * 60,
          life: 0.45 + Math.random() * 0.25,
          maxLife: 0.7,
          color,
          size: 2.5 + Math.random() * 2.5,
        });
      }
    };

    const track = state.currentTrack;

    const stepSimulation = (rawDt: number) => {
      const dt = Math.min(rawDt, 0.05) * speedMultRef.current;

      if (countdownClock > 0) {
        countdownClock -= rawDt; // real time countdown
        const step = Math.ceil(countdownClock / 0.8);
        if (step !== lastBeepStep && step >= 1 && step <= 3) {
          lastBeepStep = step;
          soundEngine.playCountdown(false);
        }
        if (countdownClock <= 0) {
          soundEngine.playCountdown(true);
          pushCommentary('LARGADA! As 6 criaturas disparam na pista espacial!');
          // Trigger sonic jam commentary if anyone was jammed
          for (const r of runnersRef.current) {
            if (r.creature.modifiers.sonicJammedBy) {
              if (r.shieldAvailable) {
                r.shieldAvailable = false;
                r.stumbleTimer = 0;
                pushCommentary(`Carapaça Blindada de ${r.creature.name} anulou o Pulso de Distração!`);
              } else if (r.creature.speciesId === 'nebulon' && Math.random() < 0.5) {
                r.stumbleTimer = 0;
                pushCommentary(`Escudo Mental de ${r.creature.name} resistiu à interferência sonora!`);
              } else {
                pushCommentary(`Interferência na largada! ${r.creature.name} saiu atrasada na raia ${r.lane + 1}!`);
              }
            }
          }
        }
        return;
      }

      raceElapsed += dt;
      let finishedCount = 0;

      for (const r of runnersRef.current) {
        if (r.finished) {
          finishedCount++;
          continue;
        }

        const c = r.creature;
        const spec = SPECIES_CATALOG[c.speciesId];

        if (r.orderTimer > 0) {
          r.orderTimer -= dt;
          if (r.orderTimer <= 0) r.orderType = null;
        }
        if (r.boostTimer > 0) r.boostTimer -= dt;
        if (r.stumbleTimer > 0) r.stumbleTimer -= dt;

        // Base cruising pace (roughly 12–16 seconds total race at 1x)
        const terrainFavored = spec.favoredTerrain === track.id ? 1.07 : 1.0;
        const dominantBonus = 1 + (c.stats[track.dominantStat] - 55) * 0.0022;
        const formFactor = 1 + c.dailyForm * 0.0045;
        const baseSpeed =
          (4.6 + (c.stats.speed / 100) * 3.15) * terrainFavored * dominantBonus * formFactor;

        // Launch burst in first 12%
        const startBoost = r.pos < 12 ? 1 + (c.stats.surge / 100) * 0.22 : 1;

        // Stage 3 Turbo Branch automatic final-quarter burst
        if (c.stage === 3 && c.branch === 'turbo' && r.pos >= 75 && !r.turboTriggered) {
          r.turboTriggered = true;
          r.boostTimer = Math.max(r.boostTimer, 2.8);
          pushCommentary(`Propulsão Turbo! ${c.name} aciona pós-queimadores na reta final!`);
        }

        // Stamina drain & poison
        let staminaDrain = 4.6 - (c.stats.stamina / 100) * 2.5;
        if (track.id === 'gravity_marsh' && c.speciesId !== 'gromp') {
          staminaDrain *= 1.35;
        }
        if (c.modifiers.poisonedBy && r.pos > 42) {
          if (r.shieldAvailable) {
            r.shieldAvailable = false;
            c.modifiers.poisonedBy = null;
            pushCommentary(`Carapaça Blindada de ${c.name} neutralizou a ração adulterada!`);
          } else {
            const poisonPower = c.speciesId === 'nebulon' ? 0.5 : 1.0;
            staminaDrain += 8.5 * poisonPower;
          }
        }
        if (r.orderType === 'sprint') {
          staminaDrain += 7.0;
        } else if (r.orderType === 'pace') {
          staminaDrain = -11.5; // recovers stamina
        }

        r.stamina = Math.max(0, Math.min(100, r.stamina - staminaDrain * dt));

        // Fatigue penalty when stamina drops low
        const staminaFactor = r.stamina < 18 ? 0.72 + (r.stamina / 18) * 0.28 : 1.0;

        // Tactical Order / Boost / Stimulant modifiers
        let orderFactor = 1.0;
        if (r.orderType === 'sprint') {
          const pyroBonus = c.speciesId === 'pyrokit' ? 0.08 : 0;
          orderFactor = 1.24 + (c.stats.surge / 100) * 0.14 + pyroBonus;
        } else if (r.orderType === 'focus') {
          orderFactor = 1.04;
        } else if (r.orderType === 'pace') {
          orderFactor = 0.84;
        }

        const boostPadFactor = r.boostTimer > 0 ? (c.speciesId === 'veltrix' ? 1.34 : 1.24) : 1.0;
        const stimulantFactor = c.modifiers.stimulatedBy ? 1.18 : 1.0;
        const stumbleFactor =
          r.stumbleTimer > 0 ? (c.speciesId === 'quibble' ? 0.56 : 0.32) : 1.0;

        // Subtle organic cadence jitter so races feel dramatic & alive
        const jitter = 0.94 + Math.sin(raceElapsed * 3.1 + r.lane * 1.9) * 0.06 + Math.random() * 0.05;

        // Natural stumble check (very low unless low composure or stimulated)
        const baseStumbleProb =
          Math.max(0.005, (85 - c.stats.composure) * 0.0014) *
          (c.modifiers.stimulatedBy ? 2.4 : 1) *
          (r.orderType === 'focus' ? 0.05 : 1);
        if (r.stumbleTimer <= 0 && r.pos > 10 && r.pos < 95 && Math.random() < baseStumbleProb * dt) {
          r.stumbleTimer = 0.85;
          r.stumbles += 1;
          soundEngine.playStumble();
          pushCommentary(`${c.name} perdeu o passo na raia ${r.lane + 1}!`);
        }

        // Check lane hazards
        for (const hz of track.hazards) {
          if (hz.lane !== r.lane || r.hitHazardIds.has(hz.id)) continue;
          if (Math.abs(r.pos - hz.position) < 2.2) {
            r.hitHazardIds.add(hz.id);
            handleHazardCollision(r, hz);
          }
        }

        r.vel =
          baseSpeed *
          startBoost *
          staminaFactor *
          orderFactor *
          boostPadFactor *
          stimulantFactor *
          stumbleFactor *
          jitter;

        r.pos += r.vel * dt;

        if (r.pos >= 100) {
          r.pos = 100;
          r.finished = true;
          r.finishTimeSec = raceElapsed;
          finishedCount++;
          const rankSoFar = runnersRef.current.filter((x) => x.finished).length;
          if (rankSoFar === 1) {
            soundEngine.playVictory();
            pushCommentary(`VITÓRIA! ${c.name} cruza a linha de chegada em 1º lugar!`);
          }
        }
      }

      // Update particles
      particlesRef.current = particlesRef.current.filter((p) => {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.life -= dt;
        return p.life > 0;
      });

      if (finishedCount === runnersRef.current.length && !finishTriggeredRef.current) {
        finishTriggeredRef.current = true;
        const sorted = [...runnersRef.current].sort((a, b) => a.finishTimeSec - b.finishTimeSec);
        const results: RaceFinishEntry[] = sorted.map((r, idx) => ({
          creatureId: r.creature.id,
          lane: r.lane,
          placement: idx + 1,
          finishTimeSec: Number(r.finishTimeSec.toFixed(2)),
          stumbles: r.stumbles,
          sabotagedTriggered: r.sabotageTriggered,
          tacticalOrdersUsed: r.tacticalOrdersUsed,
        }));
        window.setTimeout(() => onRaceFinished(results), 900);
      }
    };

    const handleHazardCollision = (r: RunnerSim, hz: TrackHazard) => {
      const c = r.creature;
      if (hz.kind === 'boost_pad') {
        r.boostTimer = 1.6;
        if (c.sponsorId === PLAYER_ID) soundEngine.playBoost();
        return;
      }

      // Spectral Stage 3 branch turns hazards into speed boosts!
      if (c.stage === 3 && c.branch === 'spectral') {
        r.boostTimer = 1.4;
        pushCommentary(`Fase Espectral! ${c.name} atravessou obstáculo ganhando impulso!`);
        return;
      }

      // Species immunities
      if (hz.kind === 'debris' && c.speciesId === 'gromp') {
        pushCommentary(`Gromp ${c.name} esmagou os detritos na raia ${r.lane + 1} sem desacelerar!`);
        return;
      }
      if (hz.kind === 'oil' && c.speciesId === 'slinka') {
        r.boostTimer = 1.5;
        pushCommentary(`Deslize Fluido! ${c.name} acelerou sobre a mancha viscosa!`);
        return;
      }

      // Armored Stage 3 shield absorbs first negative hazard
      if (r.shieldAvailable) {
        r.shieldAvailable = false;
        pushCommentary(`Carapaça Blindada de ${c.name} absorveu o impacto na raia ${r.lane + 1}!`);
        return;
      }

      // Agility + Focus order dodge chance
      const dodgeChance =
        (c.stats.agility / 100) * 0.55 +
        (r.orderType === 'focus' ? 0.45 : 0) +
        (c.speciesId === 'nebulon' && hz.kind === 'meteor' ? 0.35 : 0);

      if (Math.random() < dodgeChance) {
        return; // cleanly dodged
      }

      r.stumbleTimer = hz.kind === 'gravity_well' ? 1.1 : 0.95;
      r.stumbles += 1;
      if (c.sponsorId === PLAYER_ID) soundEngine.playStumble();
      const hzLabel =
        hz.kind === 'meteor'
          ? 'um meteoro'
          : hz.kind === 'oil'
          ? 'óleo criogênico'
          : hz.kind === 'gravity_well'
          ? 'um poço gravitacional'
          : 'detritos na pista';
      pushCommentary(`${c.name} atingiu ${hzLabel} na raia ${r.lane + 1}!`);
    };

    const drawArena = (ts: number) => {
      const rect = canvas.getBoundingClientRect();
      const w = Math.max(640, rect.width);
      const h = Math.max(380, rect.height);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
      }

      ctx.save();
      ctx.scale(dpr, dpr);

      const timeSec = ts / 1000;
      const skyHeight = 76;
      const trackTop = skyHeight;
      const trackBottom = h - 18;
      const laneHeight = (trackBottom - trackTop) / 6;
      const startX = 64;
      const finishX = w - 58;
      const spanX = finishX - startX;

      // 1. Deep Space Sky Backdrop
      const skyGrad = ctx.createLinearGradient(0, 0, 0, skyHeight);
      skyGrad.addColorStop(0, '#050914');
      skyGrad.addColorStop(1, '#0F1B33');
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, w, skyHeight);

      // Scrolling stars
      ctx.fillStyle = 'rgba(226, 232, 240, 0.7)';
      for (const st of stars) {
        const sx = ((st.x - timeSec * st.speed) % w + w) % w;
        const sy = (st.y / 140) * (skyHeight - 10) + 4;
        ctx.beginPath();
        ctx.arc(sx, sy, st.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Distant ringed orbital planet
      ctx.save();
      ctx.translate(w * 0.76, 38);
      const pGrad = ctx.createRadialGradient(-8, -8, 4, 0, 0, 24);
      pGrad.addColorStop(0, '#FBBF24');
      pGrad.addColorStop(1, '#1E293B');
      ctx.fillStyle = pGrad;
      ctx.beginPath();
      ctx.arc(0, 0, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(248, 250, 252, 0.35)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(0, 2, 38, 8, -0.22, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // Stadium Grandstand Lights along horizon
      ctx.fillStyle = '#141E33';
      ctx.fillRect(0, skyHeight - 16, w, 16);
      for (let lx = 24; lx < w; lx += 76) {
        ctx.fillStyle = lx % 152 === 24 ? 'rgba(245, 158, 11, 0.7)' : 'rgba(16, 185, 129, 0.55)';
        ctx.fillRect(lx, skyHeight - 12, 18, 4);
      }

      // 2. 6-Lane Space Track Surface
      ctx.fillStyle = '#0E1729';
      ctx.fillRect(0, trackTop, w, h - trackTop);

      for (let i = 0; i < 6; i++) {
        const ly = trackTop + i * laneHeight;
        ctx.fillStyle = i % 2 === 0 ? '#111C31' : '#15223A';
        ctx.fillRect(0, ly, w, laneHeight);

        // Lane divider
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.16)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(0, ly);
        ctx.lineTo(w, ly);
        ctx.stroke();

        // Lane number
        ctx.fillStyle = 'rgba(148, 163, 184, 0.45)';
        ctx.font = '700 13px "JetBrains Mono", monospace';
        ctx.fillText(`0${i + 1}`, 14, ly + laneHeight * 0.56);
      }

      // Distance quarter markers (25%, 50%, 75%)
      [25, 50, 75].forEach((pct) => {
        const mx = startX + (pct / 100) * spanX;
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
        ctx.setLineDash([5, 5]);
        ctx.beginPath();
        ctx.moveTo(mx, trackTop);
        ctx.lineTo(mx, trackBottom);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.fillStyle = 'rgba(148, 163, 184, 0.5)';
        ctx.font = '600 10px "JetBrains Mono", monospace';
        ctx.fillText(`${pct}%`, mx - 10, trackBottom + 13);
      });

      // Start line
      ctx.strokeStyle = 'rgba(245, 158, 11, 0.55)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(startX, trackTop);
      ctx.lineTo(startX, trackBottom);
      ctx.stroke();

      // Checkered Finish Line
      const cell = 8;
      for (let fy = trackTop; fy < trackBottom; fy += cell) {
        const even = Math.floor((fy - trackTop) / cell) % 2 === 0;
        ctx.fillStyle = even ? '#F8FAFC' : '#0B1221';
        ctx.fillRect(finishX, fy, cell, Math.min(cell, trackBottom - fy));
        ctx.fillStyle = even ? '#0B1221' : '#F8FAFC';
        ctx.fillRect(finishX + cell, fy, cell, Math.min(cell, trackBottom - fy));
      }

      // 3. Draw Track Hazards & Boost Pads
      for (const hz of track.hazards) {
        const hx = startX + (hz.position / 100) * spanX;
        const hy = trackTop + (hz.lane + 0.5) * laneHeight;

        ctx.save();
        ctx.translate(hx, hy);
        if (hz.kind === 'boost_pad') {
          ctx.fillStyle = 'rgba(16, 185, 129, 0.22)';
          ctx.fillRect(-14, -12, 28, 24);
          ctx.strokeStyle = '#10B981';
          ctx.lineWidth = 2;
          for (const dx of [-5, 4]) {
            ctx.beginPath();
            ctx.moveTo(dx - 4, -7);
            ctx.lineTo(dx + 3, 0);
            ctx.lineTo(dx - 4, 7);
            ctx.stroke();
          }
        } else if (hz.kind === 'oil') {
          ctx.fillStyle = 'rgba(20, 184, 166, 0.42)';
          ctx.beginPath();
          ctx.ellipse(0, 4, 15, 7, 0, 0, Math.PI * 2);
          ctx.fill();
        } else if (hz.kind === 'gravity_well') {
          ctx.strokeStyle = 'rgba(249, 115, 22, 0.65)';
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.arc(0, 2, 12, 0, Math.PI * 2);
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(0, 2, 6, 0, Math.PI * 2);
          ctx.stroke();
        } else if (hz.kind === 'meteor') {
          ctx.fillStyle = '#B91C1C';
          ctx.strokeStyle = '#FCA5A5';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(0, -10);
          ctx.lineTo(9, -3);
          ctx.lineTo(6, 9);
          ctx.lineTo(-7, 7);
          ctx.lineTo(-9, -4);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        } else {
          // debris
          ctx.fillStyle = '#64748B';
          ctx.fillRect(-7, -5, 7, 7);
          ctx.fillStyle = '#94A3B8';
          ctx.fillRect(1, 0, 6, 6);
        }
        ctx.restore();
      }

      // 4. Particles
      for (const p of particlesRef.current) {
        ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // 5. Runners
      for (const r of runnersRef.current) {
        const rx = startX + (r.pos / 100) * spanX;
        const ry = trackTop + (r.lane + 0.52) * laneHeight;
        const isOwned = r.creature.sponsorId === PLAYER_ID;
        const isBet = playerBetCreatureIds.has(r.creature.id);

        // Emit subtle thruster/boost particles
        if (!r.finished && (r.orderType === 'sprint' || r.boostTimer > 0) && Math.random() < 0.45) {
          spawnParticles(rx - 14, ry + 2, r.orderType === 'sprint' ? '#F59E0B' : '#10B981', 1);
        }

        // Subtle lane highlight for player's sponsored creature
        if (isOwned) {
          ctx.fillStyle = 'rgba(245, 158, 11, 0.08)';
          ctx.fillRect(startX, trackTop + r.lane * laneHeight + 1, spanX, laneHeight - 2);
        }

        const spriteState = r.finished
          ? 'finished'
          : r.stumbleTimer > 0
          ? 'stumbling'
          : r.orderType === 'sprint' || r.boostTimer > 0
          ? 'sprinting'
          : r.orderType === 'focus'
          ? 'focused'
          : r.orderType === 'pace'
          ? 'paced'
          : 'running';

        drawCreatureSprite(ctx, {
          speciesId: r.creature.speciesId,
          stage: r.creature.stage,
          branch: r.creature.branch,
          x: rx,
          y: ry,
          scale: Math.min(1, laneHeight / 54),
          timeSec,
          state: spriteState,
          poisoned: Boolean(r.creature.modifiers.poisonedBy),
          guarded: Boolean(r.creature.modifiers.guardedBy),
          stimulated: Boolean(r.creature.modifiers.stimulatedBy),
        });

        // Clean compact nameplate & mini stamina bar above creature
        ctx.font = '600 11px "Plus Jakarta Sans", sans-serif';
        const tag = isOwned ? `${r.creature.name} ★` : isBet ? `${r.creature.name} $` : r.creature.name;
        ctx.fillStyle = isOwned ? '#FBBF24' : isBet ? '#34D399' : '#CBD5E1';
        ctx.fillText(tag, Math.max(42, rx - 18), ry - 20);

        // Stamina micro-bar
        const barW = 30;
        ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
        ctx.fillRect(rx - 15, ry + 18, barW, 3.5);
        ctx.fillStyle = r.stamina > 35 ? '#10B981' : '#EF4444';
        ctx.fillRect(rx - 15, ry + 18, (barW * r.stamina) / 100, 3.5);
      }

      // Countdown Overlay inside Canvas Sky/Center
      if (countdownClock > 0) {
        const num = Math.ceil(countdownClock / 0.8);
        ctx.fillStyle = 'rgba(11, 18, 33, 0.65)';
        ctx.fillRect(w * 0.5 - 64, h * 0.5 - 44, 128, 88);
        ctx.strokeStyle = '#F59E0B';
        ctx.lineWidth = 2;
        ctx.strokeRect(w * 0.5 - 64, h * 0.5 - 44, 128, 88);
        ctx.fillStyle = '#F59E0B';
        ctx.font = '700 48px "Barlow Condensed", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(String(num), w * 0.5, h * 0.5 + 16);
        ctx.textAlign = 'left';
      }

      ctx.restore();
    };

    const loop = (ts: number) => {
      const dt = (ts - lastTs) / 1000;
      lastTs = ts;

      stepSimulation(dt);
      drawArena(ts);

      if (ts - lastHudSync > 120) {
        lastHudSync = ts;
        const ranked = [...runnersRef.current]
          .sort((a, b) => {
            if (a.finished && b.finished) return a.finishTimeSec - b.finishTimeSec;
            if (a.finished) return -1;
            if (b.finished) return 1;
            return b.pos - a.pos;
          })
          .map((r) => ({
            creatureId: r.creature.id,
            name: r.creature.name,
            pos: r.pos,
            stamina: Math.round(r.stamina),
            isPlayerOwned: r.creature.sponsorId === PLAYER_ID,
            finished: r.finished,
          }));

        setHud({
          elapsedSec: raceElapsed,
          countdown: Math.max(0, Math.ceil(countdownClock / 0.8)),
          rankings: ranked,
          tacticalCharges: { ...chargesRef.current },
          activeOrders: Object.fromEntries(
            runnersRef.current
              .filter((r) => r.creature.sponsorId === PLAYER_ID)
              .map((r) => [r.creature.id, r.orderType])
          ),
        });
      }

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [lineupCreatures, state.currentTrack, playerBetCreatureIds, onRaceFinished]);

  const activeControlledId = selectedControlledId || playerOwnedRacers[0]?.id || '';
  const activeCharges = hud.tacticalCharges[activeControlledId] ?? 0;
  const currentOrder = hud.activeOrders[activeControlledId] ?? null;

  return (
    <div className="min-h-screen bg-[#0B1221] text-slate-100 flex flex-col">
      {/* Compact Top Stadium Bar */}
      <header className="border-b border-slate-800/80 bg-[#0E1729] px-6 py-3 flex items-center justify-between gap-6">
        <div className="flex items-center gap-4 min-w-0">
          <span className="font-display text-2xl font-bold tracking-wide text-amber-400 whitespace-nowrap shrink-0">
            XenoDerby
          </span>
          <div className="hidden sm:flex items-center gap-2 text-xs text-slate-400 truncate">
            <span>{state.isGrandFinal ? 'Grande Final Galáctica' : `Rodada ${state.round}`}</span>
            <span aria-hidden="true">·</span>
            <span className="text-slate-200 font-medium truncate">{state.currentTrack.name}</span>
            <span aria-hidden="true">·</span>
            <span>{state.currentTrack.weather}</span>
          </div>
        </div>

        <div className="flex items-center gap-4 shrink-0">
          <span className="font-mono-num text-sm font-semibold text-amber-300 whitespace-nowrap">
            {hud.elapsedSec.toFixed(1)}s
          </span>
          <button
            type="button"
            onClick={() => setSpeedMult((m) => (m === 1 ? 2 : 1))}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
              speedMult === 2
                ? 'bg-amber-500 text-slate-950'
                : 'bg-[#1C2942] text-slate-200 hover:bg-[#253657]'
            }`}
          >
            <FastForward className="w-3.5 h-3.5" />
            {speedMult}x
          </button>
          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? 'Ativar som' : 'Silenciar som'}
            className="p-2 rounded-lg bg-[#1C2942] text-slate-300 hover:text-white hover:bg-[#253657] transition-colors"
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
        </div>
      </header>

      {/* Main Arena Stage */}
      <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 py-4 flex flex-col gap-4">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
          {/* Canvas Stadium (9 cols) */}
          <div className="lg:col-span-9 rounded-xl overflow-hidden border border-slate-800 bg-[#0E1729] flex flex-col">
            <canvas
              ref={canvasRef}
              className="w-full h-[390px] sm:h-[430px] block"
            />
          </div>

          {/* Live Rankings & Commentary (3 cols) */}
          <aside className="lg:col-span-3 rounded-xl border border-slate-800 bg-[#141E33] p-4 flex flex-col justify-between gap-4">
            <div>
              <h2 className="font-display text-lg font-bold tracking-wide text-slate-100 mb-3">
                Classificação ao Vivo
              </h2>
              <ol className="space-y-2">
                {hud.rankings.map((item, idx) => (
                  <li
                    key={item.creatureId}
                    className={`flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-xs ${
                      item.isPlayerOwned ? 'bg-amber-500/15 text-amber-200' : 'bg-[#0E1729]/70 text-slate-300'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="font-mono-num font-bold w-4 text-slate-400">{idx + 1}º</span>
                      <span className="truncate font-medium">{item.name}</span>
                    </div>
                    <span className="font-mono-num text-[11px] text-slate-400 shrink-0">
                      {item.finished ? 'META' : `${Math.round(item.pos)}%`}
                    </span>
                  </li>
                ))}
              </ol>
            </div>

            <div className="border-t border-slate-800 pt-3">
              <h3 className="text-xs font-semibold text-slate-400 mb-2">Narração da Arena</h3>
              <ul className="space-y-1.5 text-xs text-slate-300 leading-snug">
                {commentary.map((line, i) => (
                  <li key={`${i}-${line.slice(0, 12)}`} className={i === 0 ? 'text-amber-300 font-medium' : 'text-slate-400'}>
                    {line}
                  </li>
                ))}
              </ul>
            </div>
          </aside>
        </div>

        {/* Live Tactical Orders Bar */}
        <section className="rounded-xl border border-slate-800 bg-[#141E33] p-4">
          {playerOwnedRacers.length > 0 ? (
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-3">
                <div>
                  <h3 className="font-display text-lg font-bold text-slate-100">
                    Ordens Táticas ao Vivo
                  </h3>
                  <p className="text-xs text-slate-400">
                    Cargas restantes: <span className="font-mono-num text-amber-400 font-semibold">{activeCharges}/2</span>
                    <span className="mx-2" aria-hidden="true">·</span>
                    Atalhos: teclas 1, 2 ou 3
                  </p>
                </div>

                {playerOwnedRacers.length > 1 && (
                  <div className="flex items-center gap-1 p-1 bg-[#0B1221] rounded-lg">
                    {playerOwnedRacers.map((cr) => (
                      <button
                        key={cr.id}
                        type="button"
                        onClick={() => setSelectedControlledId(cr.id)}
                        className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                          activeControlledId === cr.id
                            ? 'bg-amber-500 text-slate-950'
                            : 'text-slate-300 hover:text-white'
                        }`}
                      >
                        {cr.name} ({hud.tacticalCharges[cr.id] ?? 0})
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  disabled={activeCharges <= 0 || hud.countdown > 0}
                  onClick={() => issueTacticalOrder('sprint')}
                  className={`px-4 py-2.5 rounded-lg text-sm font-semibold flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 disabled:opacity-40 disabled:cursor-not-allowed ${
                    currentOrder === 'sprint'
                      ? 'bg-amber-400 text-slate-950'
                      : 'bg-amber-500 text-slate-950 hover:bg-amber-400'
                  }`}
                >
                  <Flame className="w-4 h-4" />
                  1 · Arrancada
                </button>
                <button
                  type="button"
                  disabled={activeCharges <= 0 || hud.countdown > 0}
                  onClick={() => issueTacticalOrder('focus')}
                  className={`px-4 py-2.5 rounded-lg text-sm font-semibold flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 disabled:opacity-40 disabled:cursor-not-allowed ${
                    currentOrder === 'focus'
                      ? 'bg-sky-400 text-slate-950'
                      : 'bg-[#1C2942] text-sky-300 hover:bg-[#253657]'
                  }`}
                >
                  <Shield className="w-4 h-4" />
                  2 · Foco Total
                </button>
                <button
                  type="button"
                  disabled={activeCharges <= 0 || hud.countdown > 0}
                  onClick={() => issueTacticalOrder('pace')}
                  className={`px-4 py-2.5 rounded-lg text-sm font-semibold flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 disabled:opacity-40 disabled:cursor-not-allowed ${
                    currentOrder === 'pace'
                      ? 'bg-emerald-400 text-slate-950'
                      : 'bg-[#1C2942] text-emerald-300 hover:bg-[#253657]'
                  }`}
                >
                  <PauseCircle className="w-4 h-4" />
                  3 · Cadência
                </button>
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-between gap-4 text-sm text-slate-300">
              <div className="flex items-center gap-2.5">
                <Zap className="w-4 h-4 text-amber-400 shrink-0" />
                <span>
                  Modo Espectador nesta corrida — patrocine uma criatura na aba <strong>Estábulo</strong> para liberar ordens táticas ao vivo!
                </span>
              </div>
              <span className="text-xs text-slate-400 hidden sm:inline whitespace-nowrap">
                ★ Patrocinada · $ Sua aposta
              </span>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
