import {
  CREATURE_NAMES,
  EVOLUTION_BRANCH_INFO,
  INITIAL_AI_TYCOONS,
  OPERATIONS_CATALOG,
  SPECIES_CATALOG,
  SPECIES_LIST,
  SPONSOR_BRANDS,
  generateTrackForRound,
} from './data';
import {
  BetSlip,
  CareerArchive,
  Creature,
  CreatureModifiers,
  CreatureStats,
  EvolutionBranch,
  GameMode,
  GameState,
  OperationType,
  RaceFinishEntry,
  RoundFinancialEntry,
  RoundReport,
  SabotageIncident,
  SpeciesId,
  StatKey,
  Tycoon,
} from './types';

export const PLAYER_ID = 'player';
export const MAX_SPONSORED_CREATURES = 2;
export const TRAINING_COST = 140;
export const RECOVERY_COST = 90;
export const LOAN_STEP = 500;
export const MAX_DEBT = 2500;
export const LOAN_INTEREST_RATE = 0.12;
export const PRIZE_POOL_REGULAR = [900, 520, 300, 120, 40, 0];
export const PRIZE_POOL_FINAL = [2200, 1300, 750, 300, 100, 0];
export const SPONSOR_PRIZE_SHARE = 0.45;

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

export function emptyModifiers(): CreatureModifiers {
  return {
    guardedBy: null,
    poisonedBy: null,
    litteredBy: null,
    stimulatedBy: null,
    sonicJammedBy: null,
  };
}

export function getTycoonNetWorth(t: Tycoon): number {
  return Math.round(t.credits - t.debt);
}

export function getCreatureOverall(c: Creature): number {
  const s = c.stats;
  return Math.round((s.speed + s.stamina + s.agility + s.composure + s.surge) / 5);
}

function createCreature(speciesId: SpeciesId, name: string, index: number): Creature {
  const spec = SPECIES_CATALOG[speciesId];
  const stats: CreatureStats = {
    speed: randInt(spec.baseRanges.speed[0], spec.baseRanges.speed[1]),
    stamina: randInt(spec.baseRanges.stamina[0], spec.baseRanges.stamina[1]),
    agility: randInt(spec.baseRanges.agility[0], spec.baseRanges.agility[1]),
    composure: randInt(spec.baseRanges.composure[0], spec.baseRanges.composure[1]),
    surge: randInt(spec.baseRanges.surge[0], spec.baseRanges.surge[1]),
  };

  // Seed some varied pre-season history so round 1 already has distinct odds!
  const preRaces = randInt(2, 5);
  const preWins = Math.random() < 0.35 ? randInt(1, Math.min(2, preRaces)) : 0;
  const prePodiums = clamp(preWins + randInt(0, 2), preWins, preRaces);
  const recentPlacements: number[] = [];
  for (let i = 0; i < Math.min(3, preRaces); i++) {
    if (i < preWins) recentPlacements.push(1);
    else if (i < prePodiums) recentPlacements.push(randInt(2, 3));
    else recentPlacements.push(randInt(4, 6));
  }

  const baseCost = 340 + preWins * 110 + prePodiums * 45;

  return {
    id: `cr_${index}_${speciesId}`,
    name,
    speciesId,
    stage: 1,
    branch: null,
    evolutionXp: randInt(10, 35),
    pendingEvolution: false,
    stats,
    revealedToPlayer: false,
    wins: preWins,
    podiums: prePodiums,
    races: preRaces,
    recentPlacements,
    odds: 3.0,
    sponsorId: null,
    sponsorCost: baseCost,
    fatigue: 0,
    dailyForm: randInt(-6, 6),
    modifiers: emptyModifiers(),
  };
}

/**
 * Asymmetric Odds Formula (Core Quibble Race Spirit):
 * Odds reflect PUBLIC history (wins, podiums, recent placements) + minor stage visibility,
 * NOT private hidden training! This rewards sponsoring an underdog and training them in secret.
 */
export function recalculateOdds(creatures: Creature[], lineupIds: string[]): Creature[] {
  const lineup = creatures.filter((c) => lineupIds.includes(c.id));
  const rawRatings = new Map<string, number>();

  for (const c of lineup) {
    const winRate = c.races > 0 ? c.wins / c.races : 0.15;
    const podiumRate = c.races > 0 ? c.podiums / c.races : 0.35;
    const recentScore =
      c.recentPlacements.length > 0
        ? c.recentPlacements.reduce((acc, p) => acc + (7 - p), 0) / (c.recentPlacements.length * 6)
        : 0.4;
    // Public only sees stage slightly, not secret stat training
    const stageReputation = (c.stage - 1) * 0.14;
    const publicRating = Math.max(0.12, 0.25 + winRate * 1.15 + podiumRate * 0.55 + recentScore * 0.45 + stageReputation);
    rawRatings.set(c.id, publicRating);
  }

  const totalRating = Array.from(rawRatings.values()).reduce((a, b) => a + b, 0) || 1;

  return creatures.map((c) => {
    const r = rawRatings.get(c.id);
    if (r === undefined) return c;
    const impliedProb = r / totalRating;
    // Slight house edge / spread for exciting payouts between 1.5x and 9.5x
    const rawOdds = 0.96 / impliedProb;
    const clampedOdds = Math.round(clamp(rawOdds, 1.5, 9.5) * 10) / 10;
    const updatedCost = Math.round(clamp(320 + c.wins * 95 + c.podiums * 35 + (c.stage - 1) * 140, 320, 1100));
    return {
      ...c,
      odds: clampedOdds,
      sponsorCost: updatedCost,
    };
  });
}

export function selectLineupForRound(creatures: Creature[]): string[] {
  const playerOwned = creatures.filter((c) => c.sponsorId === PLAYER_ID);
  const aiOwned = creatures.filter((c) => c.sponsorId && c.sponsorId !== PLAYER_ID);
  const freeAgents = creatures.filter((c) => !c.sponsorId);

  const chosen: Creature[] = [...playerOwned];

  // Prioritize at least one AI-sponsored creature per rival if space permits
  const shuffledAi = [...aiOwned].sort(() => Math.random() - 0.5);
  for (const c of shuffledAi) {
    if (chosen.length < 6) chosen.push(c);
  }

  const shuffledFree = [...freeAgents].sort(() => Math.random() - 0.5);
  for (const c of shuffledFree) {
    if (chosen.length < 6) chosen.push(c);
  }

  return chosen.slice(0, 6).map((c) => c.id);
}

export function createNewGame(mode: GameMode): GameState {
  const totalRegularRounds = mode === 'season' ? 8 : 6;
  const startingCredits = mode === 'season' ? 1200 : 1400;

  // Build 9 unique creatures covering all 6 species + 3 extras
  const speciesOrder: SpeciesId[] = [
    'quibble',
    'veltrix',
    'gromp',
    'slinka',
    'pyrokit',
    'nebulon',
    SPECIES_LIST[randInt(0, 5)].id,
    SPECIES_LIST[randInt(0, 5)].id,
    SPECIES_LIST[randInt(0, 5)].id,
  ];
  const usedNames = new Set<string>();
  const creatures: Creature[] = speciesOrder.map((sp, idx) => {
    const pool = CREATURE_NAMES[sp].filter((n) => !usedNames.has(n));
    const chosenName = pool.length > 0 ? pool[randInt(0, pool.length - 1)] : `${SPECIES_CATALOG[sp].name} #${idx + 1}`;
    usedNames.add(chosenName);
    return createCreature(sp, chosenName, idx + 1);
  });

  const tycoons: Tycoon[] = [
    {
      id: PLAYER_ID,
      name: 'Você',
      title: 'Diretor de Equipe',
      isHuman: true,
      accentColor: '#F59E0B',
      credits: startingCredits,
      debt: 0,
      totalPrizeEarned: 0,
      totalSabotageFines: 0,
      contract: null,
    },
    ...INITIAL_AI_TYCOONS.map((ai) => ({
      ...ai,
      credits: startingCredits,
      debt: 0,
      totalPrizeEarned: 0,
      totalSabotageFines: 0,
      contract: null,
    })),
  ];

  // Give each AI tycoon an initial free starter sponsorship on 1 non-overlapping creature
  const shuffledIdx = [0, 1, 2, 3, 4, 5, 6, 7, 8].sort(() => Math.random() - 0.5);
  tycoons.slice(1).forEach((ai, i) => {
    const cr = creatures[shuffledIdx[i]];
    if (cr) {
      cr.sponsorId = ai.id;
      ai.credits -= Math.round(cr.sponsorCost * 0.5);
    }
  });

  const lineupIds = selectLineupForRound(creatures);
  const pricedCreatures = recalculateOdds(creatures, lineupIds);
  const track = generateTrackForRound(1, false);

  return {
    mode,
    phase: 'PRE_RACE_HUB',
    round: 1,
    totalRegularRounds,
    isGrandFinal: false,
    creatures: pricedCreatures,
    raceLineupIds: lineupIds,
    tycoons,
    bets: [],
    currentTrack: track,
    trackScouted: false,
    actionsRemaining: 3,
    maxActionsPerRound: 3,
    pendingIncidents: [],
    lastReport: null,
    history: [],
  };
}

export function placePlayerBet(state: GameState, creatureId: string, amount: number): GameState {
  const player = state.tycoons.find((t) => t.id === PLAYER_ID);
  const creature = state.creatures.find((c) => c.id === creatureId);
  if (!player || !creature || amount <= 0) return state;

  const existing = state.bets.find((b) => b.tycoonId === PLAYER_ID && b.creatureId === creatureId);
  const previousAmt = existing ? existing.amount : 0;
  const maxAvailable = player.credits + previousAmt;
  const finalAmount = clamp(Math.floor(amount), 0, maxAvailable);
  if (finalAmount <= 0) return state;

  const delta = finalAmount - previousAmt;
  const tycoons = state.tycoons.map((t) =>
    t.id === PLAYER_ID ? { ...t, credits: t.credits - delta } : t
  );
  const otherBets = state.bets.filter(
    (b) => !(b.tycoonId === PLAYER_ID && b.creatureId === creatureId)
  );
  const newSlip: BetSlip = {
    tycoonId: PLAYER_ID,
    creatureId,
    amount: finalAmount,
    lockedOdds: creature.odds,
  };

  return {
    ...state,
    tycoons,
    bets: [...otherBets, newSlip],
  };
}

export function clearPlayerBet(state: GameState, creatureId: string): GameState {
  const existing = state.bets.find((b) => b.tycoonId === PLAYER_ID && b.creatureId === creatureId);
  if (!existing) return state;
  return {
    ...state,
    tycoons: state.tycoons.map((t) =>
      t.id === PLAYER_ID ? { ...t, credits: t.credits + existing.amount } : t
    ),
    bets: state.bets.filter((b) => !(b.tycoonId === PLAYER_ID && b.creatureId === creatureId)),
  };
}

export function sponsorCreature(state: GameState, creatureId: string): GameState {
  const player = state.tycoons.find((t) => t.id === PLAYER_ID);
  const creature = state.creatures.find((c) => c.id === creatureId);
  if (!player || !creature || creature.sponsorId !== null) return state;

  const currentOwned = state.creatures.filter((c) => c.sponsorId === PLAYER_ID).length;
  if (currentOwned >= MAX_SPONSORED_CREATURES) return state;
  if (player.credits < creature.sponsorCost) return state;

  const updatedCreatures = state.creatures.map((c) =>
    c.id === creatureId ? { ...c, sponsorId: PLAYER_ID, revealedToPlayer: true } : c
  );

  // Ensure newly sponsored creature is in the current race lineup if not already
  let lineupIds = [...state.raceLineupIds];
  if (!lineupIds.includes(creatureId)) {
    const replaceable = lineupIds.find((id) => {
      const cr = updatedCreatures.find((x) => x.id === id);
      return cr && cr.sponsorId !== PLAYER_ID;
    });
    if (replaceable) {
      lineupIds = lineupIds.map((id) => (id === replaceable ? creatureId : id));
    }
  }

  return {
    ...state,
    creatures: recalculateOdds(updatedCreatures, lineupIds),
    raceLineupIds: lineupIds,
    tycoons: state.tycoons.map((t) =>
      t.id === PLAYER_ID ? { ...t, credits: t.credits - creature.sponsorCost } : t
    ),
  };
}

export function releaseCreature(state: GameState, creatureId: string): GameState {
  const creature = state.creatures.find((c) => c.id === creatureId);
  if (!creature || creature.sponsorId !== PLAYER_ID) return state;
  const refund = Math.round(creature.sponsorCost * 0.3);
  return {
    ...state,
    creatures: state.creatures.map((c) =>
      c.id === creatureId ? { ...c, sponsorId: null } : c
    ),
    tycoons: state.tycoons.map((t) =>
      t.id === PLAYER_ID ? { ...t, credits: t.credits + refund } : t
    ),
  };
}

export function trainCreature(state: GameState, creatureId: string, stat: StatKey): GameState {
  const player = state.tycoons.find((t) => t.id === PLAYER_ID);
  const creature = state.creatures.find((c) => c.id === creatureId);
  if (!player || !creature || creature.sponsorId !== PLAYER_ID) return state;
  if (state.actionsRemaining <= 0 || player.credits < TRAINING_COST) return state;
  if (creature.stats[stat] >= 100) return state;

  const gain = randInt(6, 9);
  const xpGain = randInt(28, 36);
  const newXp = creature.stage < 3 ? Math.min(100, creature.evolutionXp + xpGain) : 100;
  const canEvolveNow = creature.stage < 3 && newXp >= 100;

  return {
    ...state,
    actionsRemaining: state.actionsRemaining - 1,
    tycoons: state.tycoons.map((t) =>
      t.id === PLAYER_ID ? { ...t, credits: t.credits - TRAINING_COST } : t
    ),
    creatures: state.creatures.map((c) =>
      c.id === creatureId
        ? {
            ...c,
            stats: {
              ...c.stats,
              [stat]: clamp(c.stats[stat] + gain, 20, 100),
            },
            evolutionXp: newXp,
            pendingEvolution: c.pendingEvolution || canEvolveNow,
            fatigue: clamp(c.fatigue + 10, 0, 100),
          }
        : c
    ),
  };
}

export function recoverCreature(state: GameState, creatureId: string): GameState {
  const player = state.tycoons.find((t) => t.id === PLAYER_ID);
  const creature = state.creatures.find((c) => c.id === creatureId);
  if (!player || !creature || creature.sponsorId !== PLAYER_ID) return state;
  if (state.actionsRemaining <= 0 || player.credits < RECOVERY_COST) return state;

  return {
    ...state,
    actionsRemaining: state.actionsRemaining - 1,
    tycoons: state.tycoons.map((t) =>
      t.id === PLAYER_ID ? { ...t, credits: t.credits - RECOVERY_COST } : t
    ),
    creatures: state.creatures.map((c) =>
      c.id === creatureId
        ? {
            ...c,
            fatigue: clamp(c.fatigue - 45, 0, 100),
            stats: {
              ...c.stats,
              composure: clamp(c.stats.composure + 4, 20, 100),
            },
          }
        : c
    ),
  };
}

export function evolveCreature(
  state: GameState,
  creatureId: string,
  branch?: EvolutionBranch
): GameState {
  const creature = state.creatures.find((c) => c.id === creatureId);
  if (!creature || !creature.pendingEvolution || creature.stage >= 3) return state;

  const nextStage = (creature.stage + 1) as 2 | 3;
  const chosenBranch = nextStage === 3 ? branch ?? 'turbo' : null;

  const newStats: CreatureStats = {
    speed: clamp(creature.stats.speed + 5, 20, 100),
    stamina: clamp(creature.stats.stamina + 5, 20, 100),
    agility: clamp(creature.stats.agility + 5, 20, 100),
    composure: clamp(creature.stats.composure + 5, 20, 100),
    surge: clamp(creature.stats.surge + 5, 20, 100),
  };

  if (chosenBranch) {
    const boosts = EVOLUTION_BRANCH_INFO[chosenBranch].statBoosts;
    (Object.keys(boosts) as StatKey[]).forEach((k) => {
      newStats[k] = clamp(newStats[k] + (boosts[k] ?? 0), 20, 100);
    });
  }

  return {
    ...state,
    creatures: state.creatures.map((c) =>
      c.id === creatureId
        ? {
            ...c,
            stage: nextStage,
            branch: chosenBranch ?? c.branch,
            evolutionXp: nextStage === 3 ? 100 : 0,
            pendingEvolution: false,
            stats: newStats,
            fatigue: clamp(c.fatigue - 20, 0, 100),
          }
        : c
    ),
  };
}

export function signSponsorContract(state: GameState, brandId: string): GameState {
  const player = state.tycoons.find((t) => t.id === PLAYER_ID);
  const brand = SPONSOR_BRANDS.find((b) => b.id === brandId);
  if (!player || !brand) return state;
  if (getTycoonNetWorth(player) < brand.minNetWorth) return state;

  return {
    ...state,
    tycoons: state.tycoons.map((t) =>
      t.id === PLAYER_ID
        ? {
            ...t,
            contract: {
              brandId: brand.id,
              roundsRemaining: brand.durationRounds,
              goalsMet: 0,
              goalsMissed: 0,
            },
          }
        : t
    ),
  };
}

export function takeLoan(state: GameState): GameState {
  const player = state.tycoons.find((t) => t.id === PLAYER_ID);
  if (!player || player.debt + LOAN_STEP > MAX_DEBT) return state;
  return {
    ...state,
    tycoons: state.tycoons.map((t) =>
      t.id === PLAYER_ID
        ? { ...t, credits: t.credits + LOAN_STEP, debt: t.debt + LOAN_STEP }
        : t
    ),
  };
}

export function repayLoan(state: GameState): GameState {
  const player = state.tycoons.find((t) => t.id === PLAYER_ID);
  if (!player || player.debt <= 0) return state;
  const amount = Math.min(LOAN_STEP, player.debt, player.credits);
  if (amount <= 0) return state;
  return {
    ...state,
    tycoons: state.tycoons.map((t) =>
      t.id === PLAYER_ID
        ? { ...t, credits: t.credits - amount, debt: t.debt - amount }
        : t
    ),
  };
}

export function executePlayerOperation(
  state: GameState,
  opType: OperationType,
  targetCreatureId: string
): { state: GameState; message: string; caught: boolean } {
  const op = OPERATIONS_CATALOG.find((o) => o.id === opType);
  const player = state.tycoons.find((t) => t.id === PLAYER_ID);
  const target = state.creatures.find((c) => c.id === targetCreatureId);
  if (!op || !player || !target) {
    return { state, message: 'Operação inválida.', caught: false };
  }
  if (state.actionsRemaining <= 0) {
    return { state, message: 'Sem pontos de ação restantes nesta rodada.', caught: false };
  }
  if (player.credits < op.cost) {
    return { state, message: 'Créditos insuficientes para esta operação.', caught: false };
  }

  let tycoons = state.tycoons.map((t) =>
    t.id === PLAYER_ID ? { ...t, credits: t.credits - op.cost } : t
  );
  let creatures = [...state.creatures];
  let trackScouted = state.trackScouted;
  const pendingIncidents = [...state.pendingIncidents];

  if (opType === 'spy') {
    creatures = creatures.map((c) =>
      c.id === targetCreatureId ? { ...c, revealedToPlayer: true } : c
    );
    trackScouted = true;
    return {
      state: {
        ...state,
        actionsRemaining: state.actionsRemaining - 1,
        tycoons,
        creatures,
        trackScouted,
      },
      message: `Olheiro revelou os atributos reais de ${target.name} e o mapa de perigos da pista!`,
      caught: false,
    };
  }

  if (opType === 'guard') {
    creatures = creatures.map((c) =>
      c.id === targetCreatureId
        ? { ...c, modifiers: { ...c.modifiers, guardedBy: PLAYER_ID } }
        : c
    );
    return {
      state: {
        ...state,
        actionsRemaining: state.actionsRemaining - 1,
        tycoons,
        creatures,
      },
      message: `Segurança privada posicionada ao redor de ${target.name}.`,
      caught: false,
    };
  }

  // Sabotage or illegal stimulant
  let caught = false;
  let caughtByGuard = false;
  let fineAmount = 0;

  if (opType !== 'stimulant' && target.modifiers.guardedBy && target.modifiers.guardedBy !== PLAYER_ID) {
    caught = true;
    caughtByGuard = true;
    fineAmount = 450;
  } else if (Math.random() * 100 < op.detectionRisk) {
    caught = true;
    fineAmount = Math.round(op.cost * 1.35);
  }

  if (caught) {
    tycoons = tycoons.map((t) => {
      if (t.id === PLAYER_ID) {
        return {
          ...t,
          credits: Math.max(0, t.credits - fineAmount),
          totalSabotageFines: t.totalSabotageFines + fineAmount,
        };
      }
      if (caughtByGuard && t.id === target.modifiers.guardedBy) {
        return { ...t, credits: t.credits + 300 };
      }
      return t;
    });
  }

  pendingIncidents.push({
    culpritId: PLAYER_ID,
    culpritName: player.name,
    targetCreatureId: target.id,
    targetCreatureName: target.name,
    operation: opType,
    caught,
    caughtByGuard,
    fineAmount,
    compensationToId: caughtByGuard ? target.modifiers.guardedBy ?? undefined : undefined,
  });

  if (!caughtByGuard) {
    creatures = creatures.map((c) => {
      if (c.id !== targetCreatureId) return c;
      const mod = { ...c.modifiers };
      if (opType === 'poison') mod.poisonedBy = PLAYER_ID;
      if (opType === 'litter') mod.litteredBy = PLAYER_ID;
      if (opType === 'sonic_jam') mod.sonicJammedBy = PLAYER_ID;
      if (opType === 'stimulant') mod.stimulatedBy = PLAYER_ID;
      return { ...c, modifiers: mod };
    });
  }

  const msg = caughtByGuard
    ? `Flagrante! A segurança de ${target.name} bloqueou sua ação e você levou multa de CR$ ${fineAmount}.`
    : caught
    ? `Ação aplicada em ${target.name}, mas os fiscais flagraram o esquema! Multa de CR$ ${fineAmount}.`
    : `${op.name} aplicada discretamente em ${target.name} sem levantar suspeitas.`;

  return {
    state: {
      ...state,
      actionsRemaining: state.actionsRemaining - 1,
      tycoons,
      creatures,
      pendingIncidents,
    },
    message: msg,
    caught,
  };
}

/**
 * Executed right when the player clicks "Iniciar Corrida":
 * All 3 AI Tycoons perform their sponsorships, training, bets, guards, and sabotages.
 */
export function prepareRaceAndRunAi(state: GameState): GameState {
  let tycoons = state.tycoons.map((t) => ({ ...t }));
  let creatures = state.creatures.map((c) => ({ ...c, modifiers: { ...c.modifiers } }));
  const bets: BetSlip[] = [...state.bets];
  const incidents: SabotageIncident[] = [...state.pendingIncidents];
  const lineup = creatures.filter((c) => state.raceLineupIds.includes(c.id));

  for (const ai of tycoons.filter((t) => !t.isHuman)) {
    const owned = creatures.filter((c) => c.sponsorId === ai.id);

    // 1. AI Sponsors a creature if they have fewer than 2 and good cash
    if (owned.length < 2 && ai.credits > 700) {
      const candidate = lineup.find((c) => c.sponsorId === null && c.sponsorCost <= ai.credits - 250);
      if (candidate && (ai.personality === 'scientist' || Math.random() < 0.45)) {
        ai.credits -= candidate.sponsorCost;
        candidate.sponsorId = ai.id;
        owned.push(candidate);
      }
    }

    // 2. AI Trains & Evolves its creature
    if (owned.length > 0 && ai.credits >= TRAINING_COST + 150) {
      const target = owned[0];
      const trainCount = ai.personality === 'scientist' ? 2 : 1;
      for (let i = 0; i < trainCount; i++) {
        if (ai.credits < TRAINING_COST + 120) break;
        ai.credits -= TRAINING_COST;
        const statKeys: StatKey[] = ['speed', 'stamina', 'agility', 'composure', 'surge'];
        const chosenStat = statKeys[randInt(0, statKeys.length - 1)];
        target.stats[chosenStat] = clamp(target.stats[chosenStat] + randInt(5, 8), 20, 100);
        target.evolutionXp = target.stage < 3 ? Math.min(100, target.evolutionXp + 30) : 100;
        if (target.stage < 3 && target.evolutionXp >= 100) {
          target.stage = (target.stage + 1) as 2 | 3;
          target.evolutionXp = target.stage === 3 ? 100 : 0;
          if (target.stage === 3) {
            const branches: EvolutionBranch[] = ['turbo', 'armored', 'spectral'];
            target.branch = branches[randInt(0, 2)];
            const boosts = EVOLUTION_BRANCH_INFO[target.branch].statBoosts;
            (Object.keys(boosts) as StatKey[]).forEach((k) => {
              target.stats[k] = clamp(target.stats[k] + (boosts[k] ?? 0), 20, 100);
            });
          }
        }
      }
    }

    // 3. AI Guard or Sabotage
    const aiRacerInLineup = lineup.find((c) => c.sponsorId === ai.id);
    if (aiRacerInLineup && ai.credits >= 320 && Math.random() < (ai.personality === 'scientist' ? 0.55 : 0.3)) {
      ai.credits -= 220;
      aiRacerInLineup.modifiers.guardedBy = ai.id;
    }

    const saboChance =
      ai.personality === 'saboteur' ? 0.72 : ai.personality === 'gambler' ? 0.35 : 0.18;
    if (ai.credits >= 350 && Math.random() < saboChance) {
      // Pick strongest rival favorite in lineup
      const rivals = lineup
        .filter((c) => c.sponsorId !== ai.id)
        .sort((a, b) => a.odds - b.odds);
      const target = rivals[0];
      if (target) {
        const opType: OperationType =
          ai.personality === 'saboteur' && ai.credits >= 420
            ? Math.random() < 0.55
              ? 'poison'
              : 'sonic_jam'
            : 'litter';
        const opDef = OPERATIONS_CATALOG.find((o) => o.id === opType)!;
        ai.credits -= opDef.cost;

        const guardOwnerId = target.modifiers.guardedBy;
        if (guardOwnerId && guardOwnerId !== ai.id) {
          // Caught by guard!
          const fine = 450;
          ai.credits = Math.max(0, ai.credits - fine);
          ai.totalSabotageFines += fine;
          const guardOwner = tycoons.find((t) => t.id === guardOwnerId);
          if (guardOwner) guardOwner.credits += 300;

          incidents.push({
            culpritId: ai.id,
            culpritName: ai.name,
            targetCreatureId: target.id,
            targetCreatureName: target.name,
            operation: opType,
            caught: true,
            caughtByGuard: true,
            fineAmount: fine,
            compensationToId: guardOwnerId,
          });
        } else {
          const caught = Math.random() * 100 < opDef.detectionRisk;
          const fine = caught ? Math.round(opDef.cost * 1.35) : 0;
          if (caught) {
            ai.credits = Math.max(0, ai.credits - fine);
            ai.totalSabotageFines += fine;
          }
          if (opType === 'poison') target.modifiers.poisonedBy = ai.id;
          if (opType === 'litter') target.modifiers.litteredBy = ai.id;
          if (opType === 'sonic_jam') target.modifiers.sonicJammedBy = ai.id;

          incidents.push({
            culpritId: ai.id,
            culpritName: ai.name,
            targetCreatureId: target.id,
            targetCreatureName: target.name,
            operation: opType,
            caught,
            caughtByGuard: false,
            fineAmount: fine,
          });
        }
      }
    }

    // 4. AI Places Bet
    if (ai.credits >= 100) {
      let pick: Creature | undefined;
      if (ai.personality === 'gambler') {
        const underdogs = [...lineup].sort((a, b) => b.odds - a.odds);
        pick = underdogs[randInt(0, Math.min(2, underdogs.length - 1))];
      } else if (aiRacerInLineup && Math.random() < 0.7) {
        pick = aiRacerInLineup;
      } else {
        const favorites = [...lineup].sort((a, b) => a.odds - b.odds);
        pick = favorites[randInt(0, Math.min(2, favorites.length - 1))];
      }

      if (pick) {
        const wagerRatio = state.isGrandFinal
          ? 0.65
          : ai.personality === 'gambler'
          ? 0.45
          : 0.3;
        const wager = Math.max(50, Math.round((ai.credits * wagerRatio) / 50) * 50);
        const safeWager = Math.min(ai.credits, wager);
        if (safeWager > 0) {
          ai.credits -= safeWager;
          bets.push({
            tycoonId: ai.id,
            creatureId: pick.id,
            amount: safeWager,
            lockedOdds: pick.odds,
          });
        }
      }
    }
  }

  // Add extra debris hazards on the track for any creature that was littered!
  const trackHazards = [...state.currentTrack.hazards];
  state.raceLineupIds.forEach((cid, laneIdx) => {
    const cr = creatures.find((c) => c.id === cid);
    if (cr?.modifiers.litteredBy) {
      trackHazards.push(
        { id: `sab_lit_${cid}_1`, lane: laneIdx, position: 34 + randInt(0, 10), kind: 'debris' },
        { id: `sab_lit_${cid}_2`, lane: laneIdx, position: 64 + randInt(0, 12), kind: 'debris' }
      );
    }
  });

  return {
    ...state,
    phase: 'RACING_LIVE',
    tycoons,
    creatures,
    bets,
    pendingIncidents: incidents,
    currentTrack: {
      ...state.currentTrack,
      hazards: trackHazards,
    },
  };
}

export function settleRound(
  state: GameState,
  results: RaceFinishEntry[],
  archive: CareerArchive
): { nextState: GameState; updatedArchive: CareerArchive } {
  const prizePool = state.isGrandFinal ? PRIZE_POOL_FINAL : PRIZE_POOL_REGULAR;
  const winnerEntry = results.find((r) => r.placement === 1)!;
  const playerLedger: RoundFinancialEntry[] = [];
  const evolvedCreatureIds: string[] = [];

  const tycoons = state.tycoons.map((t) => ({ ...t }));
  const player = tycoons.find((t) => t.id === PLAYER_ID)!;
  const startingPlayerNet = getTycoonNetWorth(player);

  // 1. Settle Bets
  for (const slip of state.bets) {
    const tyc = tycoons.find((t) => t.id === slip.tycoonId);
    if (!tyc) continue;
    const isWin = slip.creatureId === winnerEntry.creatureId;
    const creature = state.creatures.find((c) => c.id === slip.creatureId);
    if (isWin) {
      const payout = Math.round(slip.amount * slip.lockedOdds);
      tyc.credits += payout;
      if (tyc.isHuman) {
        playerLedger.push({
          label: `Aposta vencedora em ${creature?.name ?? 'Criatura'} (${slip.lockedOdds.toFixed(1)}x)`,
          amount: payout,
          kind: 'income',
        });
      }
    } else if (tyc.isHuman) {
      playerLedger.push({
        label: `Aposta perdida em ${creature?.name ?? 'Criatura'}`,
        amount: -slip.amount,
        kind: 'neutral',
      });
    }
  }

  // 2. Settle Creature Sponsorship Prize Shares
  for (const entry of results) {
    const cr = state.creatures.find((c) => c.id === entry.creatureId);
    if (!cr || !cr.sponsorId) continue;
    const prize = prizePool[entry.placement - 1] ?? 0;
    const share = Math.round(prize * SPONSOR_PRIZE_SHARE);
    if (share <= 0) continue;
    const sponsor = tycoons.find((t) => t.id === cr.sponsorId);
    if (sponsor) {
      sponsor.credits += share;
      sponsor.totalPrizeEarned += share;
      if (sponsor.isHuman) {
        playerLedger.push({
          label: `Cota Sponsor (${entry.placement}º lugar · ${cr.name})`,
          amount: share,
          kind: 'income',
        });
      }
    }
  }

  // 3. Guard compensations & sabotage fines already applied on credit, log for player transparency
  for (const inc of state.pendingIncidents) {
    if (inc.compensationToId === PLAYER_ID) {
      playerLedger.push({
        label: `Indenização de guarda (${inc.culpritName} flagrado)`,
        amount: 300,
        kind: 'income',
      });
    } else if (inc.culpritId === PLAYER_ID && inc.caught) {
      playerLedger.push({
        label: `Multa da comissão (${inc.targetCreatureName})`,
        amount: -inc.fineAmount,
        kind: 'expense',
      });
    }
  }

  // 4. Corporate Sponsor Contract Evaluation (for Player)
  let contractStatusNote: string | null = null;
  if (player.contract) {
    const brand = SPONSOR_BRANDS.find((b) => b.id === player.contract!.brandId);
    if (brand) {
      player.credits += brand.basePayPerRound;
      playerLedger.push({
        label: `Fixo de Patrocínio (${brand.name})`,
        amount: brand.basePayPerRound,
        kind: 'income',
      });

      const playerEntries = results.filter((r) => {
        const cr = state.creatures.find((c) => c.id === r.creatureId);
        return cr?.sponsorId === PLAYER_ID;
      });
      const playerWinningUnderdogBet = state.bets.some(
        (b) =>
          b.tycoonId === PLAYER_ID &&
          b.creatureId === winnerEntry.creatureId &&
          b.lockedOdds >= 3.5
      );
      const winnerCreature = state.creatures.find((c) => c.id === winnerEntry.creatureId);

      let met = false;
      if (brand.goalType === 'podium') {
        met = playerEntries.some((e) => e.placement <= 3);
      } else if (brand.goalType === 'top2_finish') {
        met = playerEntries.some((e) => e.placement <= 2);
      } else if (brand.goalType === 'win') {
        met = playerEntries.some((e) => e.placement === 1);
      } else if (brand.goalType === 'clean_run') {
        met = playerEntries.some((e) => e.stumbles === 0);
      } else if (brand.goalType === 'underdog_win') {
        met =
          playerWinningUnderdogBet ||
          (winnerCreature?.sponsorId === PLAYER_ID && winnerCreature.odds >= 3.5);
      }

      if (met) {
        player.credits += brand.goalBonus;
        player.contract.goalsMet += 1;
        playerLedger.push({
          label: `Bônus de Meta (${brand.name})`,
          amount: brand.goalBonus,
          kind: 'income',
        });
        contractStatusNote = `Meta cumprida com ${brand.name}! Bônus de CR$ ${brand.goalBonus} creditado.`;
      } else {
        const pen = Math.min(player.credits, brand.breachPenalty);
        player.credits -= pen;
        player.contract.goalsMissed += 1;
        playerLedger.push({
          label: `Cláusula de Meta Não Cumprida (${brand.name})`,
          amount: -pen,
          kind: 'expense',
        });
        contractStatusNote = `Meta de ${brand.name} não atingida nesta rodada (-CR$ ${pen}).`;
      }

      player.contract.roundsRemaining -= 1;
      if (player.contract.roundsRemaining <= 0) {
        contractStatusNote += ` Contrato encerrado — você já pode negociar uma nova marca.`;
        player.contract = null;
      }
    }
  }

  // 5. Loan Interest (12% per round)
  for (const tyc of tycoons) {
    if (tyc.debt > 0) {
      const interest = Math.round(tyc.debt * LOAN_INTEREST_RATE);
      if (tyc.credits >= interest) {
        tyc.credits -= interest;
      } else {
        tyc.debt += interest;
      }
      if (tyc.isHuman) {
        playerLedger.push({
          label: `Juros de Empréstimo (12% sobre CR$ ${tyc.debt})`,
          amount: -interest,
          kind: 'expense',
        });
      }
    }
  }

  // 6. Update Creatures (history, XP, fatigue, reset modifiers)
  const updatedCreatures = state.creatures.map((c) => {
    const entry = results.find((r) => r.creatureId === c.id);
    if (!entry) {
      // Rested creatures recover fatigue
      return {
        ...c,
        fatigue: clamp(c.fatigue - 25, 0, 100),
        dailyForm: randInt(-6, 6),
        modifiers: emptyModifiers(),
      };
    }

    const xpEarned = entry.placement === 1 ? 34 : entry.placement <= 3 ? 22 : 14;
    const nextXp = c.stage < 3 ? Math.min(100, c.evolutionXp + xpEarned) : 100;
    const newlyReadyToEvolve = c.stage < 3 && nextXp >= 100 && !c.pendingEvolution;
    if (newlyReadyToEvolve && c.sponsorId === PLAYER_ID) {
      evolvedCreatureIds.push(c.id);
    }

    const extraFatigue = c.modifiers.stimulatedBy ? 24 : 12;

    return {
      ...c,
      races: c.races + 1,
      wins: c.wins + (entry.placement === 1 ? 1 : 0),
      podiums: c.podiums + (entry.placement <= 3 ? 1 : 0),
      recentPlacements: [entry.placement, ...c.recentPlacements].slice(0, 4),
      evolutionXp: nextXp,
      pendingEvolution: c.pendingEvolution || (c.stage < 3 && nextXp >= 100),
      fatigue: clamp(c.fatigue + extraFatigue - 8, 0, 100),
      dailyForm: randInt(-6, 6),
      modifiers: emptyModifiers(),
    };
  });

  // 7. Update Archive (Track records + Discovered Evolutions)
  const updatedArchive: CareerArchive = {
    ...archive,
    discoveredEvolutions: [...archive.discoveredEvolutions],
    trackRecords: { ...archive.trackRecords },
  };
  const winnerCr = updatedCreatures.find((c) => c.id === winnerEntry.creatureId);
  if (winnerCr) {
    const prevRec = updatedArchive.trackRecords[state.currentTrack.id];
    if (!prevRec || winnerEntry.finishTimeSec < prevRec.timeSec) {
      updatedArchive.trackRecords[state.currentTrack.id] = {
        creatureName: winnerCr.name,
        speciesId: winnerCr.speciesId,
        timeSec: Number(winnerEntry.finishTimeSec.toFixed(2)),
      };
    }
  }
  for (const cr of updatedCreatures) {
    if (cr.sponsorId === PLAYER_ID || state.raceLineupIds.includes(cr.id)) {
      const key = `${cr.speciesId}:stage${cr.stage}:${cr.branch ?? 'base'}`;
      if (!updatedArchive.discoveredEvolutions.includes(key)) {
        updatedArchive.discoveredEvolutions.push(key);
      }
    }
  }

  const standingsAfter = [...tycoons]
    .map((t) => ({
      tycoonId: t.id,
      netWorth: getTycoonNetWorth(t),
      credits: t.credits,
      debt: t.debt,
    }))
    .sort((a, b) => b.netWorth - a.netWorth);

  const report: RoundReport = {
    roundNumber: state.round,
    isGrandFinal: state.isGrandFinal,
    track: state.currentTrack,
    results,
    incidents: state.pendingIncidents,
    playerLedger,
    playerNetDelta: getTycoonNetWorth(player) - startingPlayerNet,
    contractStatusNote,
    evolvedCreatureIds,
    standingsAfter,
  };

  return {
    nextState: {
      ...state,
      phase: 'ROUND_SUMMARY',
      tycoons,
      creatures: updatedCreatures,
      bets: [],
      pendingIncidents: [],
      lastReport: report,
      history: [...state.history, report],
    },
    updatedArchive,
  };
}

export function advanceToNextRound(
  state: GameState,
  archive: CareerArchive
): { nextState: GameState; updatedArchive: CareerArchive } {
  const isEndOfQuick = state.mode === 'quick' && state.round >= state.totalRegularRounds;
  const isEndOfSeason = state.mode === 'season' && state.isGrandFinal;

  if (isEndOfQuick || isEndOfSeason) {
    const standings = [...state.tycoons]
      .map((t) => ({ id: t.id, net: getTycoonNetWorth(t) }))
      .sort((a, b) => b.net - a.net);
    const playerWon = standings[0]?.id === PLAYER_ID;
    const playerNet = standings.find((s) => s.id === PLAYER_ID)?.net ?? 0;

    const updatedArchive: CareerArchive = {
      ...archive,
      seasonsPlayed: archive.seasonsPlayed + 1,
      championshipsWon: archive.championshipsWon + (state.mode === 'season' && playerWon ? 1 : 0),
      quickWins: archive.quickWins + (state.mode === 'quick' && playerWon ? 1 : 0),
      bestNetWorth: Math.max(archive.bestNetWorth, playerNet),
    };

    return {
      nextState: {
        ...state,
        phase: 'SEASON_FINALE',
      },
      updatedArchive,
    };
  }

  const nextRound = state.round + 1;
  const enteringGrandFinal = state.mode === 'season' && nextRound > state.totalRegularRounds;
  const lineupIds = selectLineupForRound(state.creatures);
  const pricedCreatures = recalculateOdds(state.creatures, lineupIds);
  const nextTrack = generateTrackForRound(nextRound, enteringGrandFinal);

  return {
    nextState: {
      ...state,
      phase: 'PRE_RACE_HUB',
      round: nextRound,
      isGrandFinal: enteringGrandFinal,
      creatures: pricedCreatures,
      raceLineupIds: lineupIds,
      currentTrack: nextTrack,
      trackScouted: false,
      actionsRemaining: state.maxActionsPerRound,
      bets: [],
      pendingIncidents: [],
    },
    updatedArchive: archive,
  };
}
