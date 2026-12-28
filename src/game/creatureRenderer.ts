import { SPECIES_CATALOG } from './data';
import { EvolutionBranch, EvolutionStage, SpeciesId } from './types';

export interface RenderCreatureOptions {
  speciesId: SpeciesId;
  stage: EvolutionStage;
  branch: EvolutionBranch | null;
  x: number;
  y: number;
  scale?: number;
  timeSec: number;
  state?: 'running' | 'sprinting' | 'stumbling' | 'paced' | 'focused' | 'finished';
  poisoned?: boolean;
  guarded?: boolean;
  stimulated?: boolean;
}

/**
 * Shared procedural retro-arcade vector sprite renderer for all 6 species x 3 evolution stages x 3 branches.
 * Renders smoothly at 60fps in the live race stadium AND inside UI portrait previews.
 */
export function drawCreatureSprite(
  ctx: CanvasRenderingContext2D,
  opts: RenderCreatureOptions
): void {
  const {
    speciesId,
    stage,
    branch,
    x,
    y,
    scale = 1,
    timeSec,
    state = 'running',
    poisoned = false,
    guarded = false,
    stimulated = false,
  } = opts;

  const spec = SPECIES_CATALOG[speciesId];
  const stageScale = stage === 1 ? 0.92 : stage === 2 ? 1.06 : 1.18;
  const s = scale * stageScale;

  const isStumbling = state === 'stumbling';
  const isSprinting = state === 'sprinting' || stimulated;
  const isFocused = state === 'focused';

  const speedFreq = isSprinting ? 18 : state === 'paced' ? 8 : 12;
  const bounce = isStumbling
    ? Math.sin(timeSec * 28) * 3
    : speciesId === 'nebulon'
    ? Math.sin(timeSec * 5) * 4
    : Math.abs(Math.sin(timeSec * speedFreq)) * -5;
  const tilt = isStumbling
    ? Math.sin(timeSec * 24) * 0.35
    : isSprinting
    ? 0.14
    : 0.04;

  ctx.save();
  ctx.translate(x, y + bounce * s);
  ctx.scale(s, s);
  ctx.rotate(tilt);

  // Subtle ground shadow (relative to base)
  ctx.save();
  ctx.rotate(-tilt);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.beginPath();
  ctx.ellipse(0, 18 - bounce * 0.5, 16, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Branch Stage 3 Aura / Back Attachments
  if (stage === 3 && branch === 'turbo') {
    // Twin jet thruster pods with flame trail
    const flameLen = 10 + Math.sin(timeSec * 36) * 5 + (isSprinting ? 10 : 0);
    ctx.fillStyle = '#F59E0B';
    ctx.beginPath();
    ctx.moveTo(-14, -7);
    ctx.lineTo(-14 - flameLen, -4);
    ctx.lineTo(-14, -1);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#FEF08A';
    ctx.beginPath();
    ctx.moveTo(-14, 3);
    ctx.lineTo(-14 - flameLen * 0.85, 6);
    ctx.lineTo(-14, 9);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#334155';
    ctx.strokeStyle = '#F59E0B';
    ctx.lineWidth = 1.5;
    ctx.fillRect(-16, -9, 7, 8);
    ctx.strokeRect(-16, -9, 7, 8);
    ctx.fillRect(-16, 1, 7, 8);
    ctx.strokeRect(-16, 1, 7, 8);
  } else if (stage === 3 && branch === 'spectral') {
    // Phase halo ring behind creature
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.65)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(-4, 0, 22, 14, -0.2 + Math.sin(timeSec * 4) * 0.1, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Sprint or Stimulant speed streaks
  if (isSprinting) {
    ctx.strokeStyle = stimulated ? 'rgba(239, 68, 68, 0.8)' : 'rgba(245, 158, 11, 0.85)';
    ctx.lineWidth = 2;
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.moveTo(-18, i * 7);
      ctx.lineTo(-30 - ((timeSec * 60 + i * 7) % 10), i * 7);
      ctx.stroke();
    }
  }

  // Animated legs for grounded species
  const legSwing = Math.sin(timeSec * speedFreq) * 6;
  if (speciesId !== 'nebulon' && speciesId !== 'slinka') {
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    // back leg
    ctx.beginPath();
    ctx.moveTo(-5, 9);
    ctx.lineTo(-7 - legSwing, 17);
    ctx.stroke();
    // front leg
    ctx.beginPath();
    ctx.moveTo(5, 9);
    ctx.lineTo(7 + legSwing, 17);
    ctx.stroke();

    ctx.strokeStyle = spec.secondaryColor;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-5, 9);
    ctx.lineTo(-7 - legSwing, 17);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(5, 9);
    ctx.lineTo(7 + legSwing, 17);
    ctx.stroke();
  }

  // Species-specific silhouette
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#090E1A';

  if (speciesId === 'quibble') {
    // Classic bouncy alien hopper with expressive antennae & big eye
    ctx.fillStyle = spec.primaryColor;
    ctx.beginPath();
    ctx.ellipse(0, 1, 14, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Belly highlight
    ctx.fillStyle = spec.accentColor;
    ctx.beginPath();
    ctx.ellipse(3, 4, 8, 5.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Antennae (2 in stage 2+, crowned in stage 3)
    ctx.strokeStyle = spec.accentColor;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-3, -10);
    ctx.quadraticCurveTo(-8, -19, -2, -21);
    ctx.stroke();
    ctx.fillStyle = spec.accentColor;
    ctx.beginPath();
    ctx.arc(-2, -21, 3, 0, Math.PI * 2);
    ctx.fill();

    if (stage >= 2) {
      ctx.beginPath();
      ctx.moveTo(4, -10);
      ctx.quadraticCurveTo(9, -19, 13, -17);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(13, -17, 2.8, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (speciesId === 'veltrix') {
    // Sleek electric wedge speedster with lightning fins
    ctx.fillStyle = spec.primaryColor;
    ctx.beginPath();
    ctx.moveTo(18, 1);
    ctx.lineTo(4, -11);
    ctx.lineTo(-14, -7);
    ctx.lineTo(-10, 8);
    ctx.lineTo(8, 10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Electric crest fin
    ctx.fillStyle = spec.accentColor;
    ctx.beginPath();
    ctx.moveTo(4, -10);
    ctx.lineTo(-4, -20 - (stage >= 2 ? 4 : 0));
    ctx.lineTo(-6, -9);
    ctx.lineTo(-14, -16);
    ctx.lineTo(-12, -5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (speciesId === 'gromp') {
    // Heavy armored carapace tank with horn
    ctx.fillStyle = spec.secondaryColor;
    ctx.beginPath();
    ctx.roundRect(-16, -11, 30, 21, 8);
    ctx.fill();
    ctx.stroke();

    // Segmented dorsal armor plates
    ctx.fillStyle = spec.primaryColor;
    ctx.beginPath();
    ctx.arc(-3, -3, 12, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Horn(s)
    ctx.fillStyle = spec.accentColor;
    ctx.beginPath();
    ctx.moveTo(12, -4);
    ctx.lineTo(22 + (stage >= 2 ? 4 : 0), -11);
    ctx.lineTo(14, 3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (speciesId === 'slinka') {
    // Viscous gliding amphibian with undulating tail wave
    const wave = Math.sin(timeSec * speedFreq) * 4;
    ctx.fillStyle = spec.primaryColor;
    ctx.beginPath();
    ctx.moveTo(16, 4);
    ctx.quadraticCurveTo(14, -11, 0, -10);
    ctx.quadraticCurveTo(-12, -9, -18, 2 + wave * 0.5);
    ctx.quadraticCurveTo(-24, 9 + wave, -12, 12);
    ctx.lineTo(12, 12);
    ctx.quadraticCurveTo(18, 11, 16, 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Bioluminescent dorsal dots
    ctx.fillStyle = spec.accentColor;
    ctx.beginPath();
    ctx.arc(-2, -4, 3, 0, Math.PI * 2);
    ctx.arc(-9, 1, 2.2, 0, Math.PI * 2);
    if (stage >= 2) ctx.arc(4, -5, 2.4, 0, Math.PI * 2);
    ctx.fill();
  } else if (speciesId === 'pyrokit') {
    // Fiery fox-like sprinter with blazing tail
    const flicker = Math.sin(timeSec * 28) * 3;
    // Blazing tail
    ctx.fillStyle = spec.accentColor;
    ctx.beginPath();
    ctx.moveTo(-10, 2);
    ctx.quadraticCurveTo(-22, -6 + flicker, -26 - (stage >= 2 ? 5 : 0), -12 - flicker);
    ctx.quadraticCurveTo(-18, 4, -11, 8);
    ctx.closePath();
    ctx.fill();

    // Body
    ctx.fillStyle = spec.primaryColor;
    ctx.beginPath();
    ctx.ellipse(1, 2, 14, 10, -0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Pointed ears
    ctx.beginPath();
    ctx.moveTo(2, -7);
    ctx.lineTo(6, -18);
    ctx.lineTo(10, -6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else {
    // Nebulon: floating psychic orb with orbiting satellite crystals
    const orbAngle = timeSec * 4;
    ctx.strokeStyle = 'rgba(244, 114, 182, 0.55)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(0, 2, 19, 7, 0.25, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = spec.primaryColor;
    ctx.strokeStyle = '#090E1A';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Orbiting crystal(s)
    ctx.fillStyle = spec.accentColor;
    const count = stage >= 2 ? 2 : 1;
    for (let i = 0; i < count; i++) {
      const a = orbAngle + i * Math.PI;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * 18, 2 + Math.sin(a) * 6, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Stage 2+ Visor / Helmet Crest & Stage 3 Armored Plating
  if (stage === 3 && branch === 'armored') {
    ctx.strokeStyle = '#F59E0B';
    ctx.fillStyle = 'rgba(245, 158, 11, 0.22)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(2, 0, 16, -Math.PI * 0.45, Math.PI * 0.45);
    ctx.stroke();
    ctx.fill();
  }

  // Expressive Eye (facing right)
  const eyeX = speciesId === 'gromp' ? 8 : 7;
  const eyeY = -2;
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(eyeX, eyeY, 4.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#090E1A';
  ctx.lineWidth = 1.4;
  ctx.stroke();

  // Pupil / Expression
  if (isStumbling) {
    // Dizzy X eye
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(eyeX - 2, eyeY - 2);
    ctx.lineTo(eyeX + 2, eyeY + 2);
    ctx.moveTo(eyeX + 2, eyeY - 2);
    ctx.lineTo(eyeX - 2, eyeY + 2);
    ctx.stroke();
  } else {
    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.arc(eyeX + 1.3, eyeY, 2, 0, Math.PI * 2);
    ctx.fill();
    // Eye glint
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(eyeX + 1.8, eyeY - 0.8, 0.8, 0, Math.PI * 2);
    ctx.fill();
  }

  // Stage 2/3 Golden Crown/Visor Bar
  if (stage >= 2) {
    ctx.strokeStyle = stage === 3 ? '#F59E0B' : '#E2E8F0';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(eyeX - 4, eyeY - 5);
    ctx.lineTo(eyeX + 5, eyeY - 4);
    ctx.stroke();
  }

  // Status Overlays (Poison bubbles / Guard Shield / Focus Aura)
  if (poisoned) {
    ctx.fillStyle = 'rgba(163, 230, 53, 0.85)';
    const py = -16 - ((timeSec * 14) % 10);
    ctx.beginPath();
    ctx.arc(-4, py, 2.8, 0, Math.PI * 2);
    ctx.arc(4, py - 4, 2, 0, Math.PI * 2);
    ctx.fill();
  }

  if (guarded || isFocused) {
    ctx.strokeStyle = isFocused ? 'rgba(56, 189, 248, 0.85)' : 'rgba(16, 185, 129, 0.7)';
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.arc(0, 0, 21, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  ctx.restore();
}
