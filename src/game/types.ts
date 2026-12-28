export type GameMode = 'season' | 'quick';

export type GamePhase =
  | 'TITLE_MENU'
  | 'PRE_RACE_HUB'
  | 'RACING_LIVE'
  | 'ROUND_SUMMARY'
  | 'SEASON_FINALE';

export type HubTab = 'track' | 'stable' | 'sponsors' | 'operations';

export type SpeciesId =
  | 'quibble'
  | 'veltrix'
  | 'gromp'
  | 'slinka'
  | 'pyrokit'
  | 'nebulon';

export type EvolutionStage = 1 | 2 | 3;

export type EvolutionBranch = 'turbo' | 'armored' | 'spectral';

export type StatKey = 'speed' | 'stamina' | 'agility' | 'composure' | 'surge';

export interface CreatureStats {
  speed: number; // 20-100: top cruising speed
  stamina: number; // 20-100: energy retention in final stretch
  agility: number; // 20-100: hazard dodging & terrain control
  composure: number; // 20-100: anti-stumble & sabotage resistance
  surge: number; // 20-100: start burst & tactical order power
}

export type TerrainType =
  | 'orbital'
  | 'gravity_marsh'
  | 'meteor_ring'
  | 'turbo_vacuum'
  | 'cryo_drift';

export interface SpeciesDefinition {
  id: SpeciesId;
  name: string;
  archetype: string;
  description: string;
  passiveName: string;
  passiveDescription: string;
  favoredTerrain: TerrainType;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  baseRanges: Record<StatKey, [number, number]>;
  stageNames: [string, string, string];
}

export interface CreatureModifiers {
  guardedBy: string | null; // tycoonId protecting this creature this round
  poisonedBy: string | null;
  litteredBy: string | null;
  stimulatedBy: string | null;
  sonicJammedBy: string | null;
}

export interface Creature {
  id: string;
  name: string;
  speciesId: SpeciesId;
  stage: EvolutionStage;
  branch: EvolutionBranch | null;
  evolutionXp: number; // 0-100 to unlock next stage
  pendingEvolution: boolean;
  stats: CreatureStats;
  /** Which stats the player has scouted/revealed (or all revealed if player owns it) */
  revealedToPlayer: boolean;
  /** Public performance history drives asymmetric odds */
  wins: number;
  podiums: number;
  races: number;
  recentPlacements: number[];
  /** Current betting multiplier (e.g. 2.2 means 2.2x total return / 1.2:1 profit) */
  odds: number;
  sponsorId: string | null; // 'player' or AI tycoon id
  sponsorCost: number;
  fatigue: number; // 0-100
  /** Daily form delta hidden until scouted (-8 to +8) */
  dailyForm: number;
  modifiers: CreatureModifiers;
}

export type SponsorGoalType =
  | 'podium'
  | 'win'
  | 'underdog_win'
  | 'clean_run'
  | 'top2_finish';

export interface SponsorBrand {
  id: string;
  name: string;
  tagline: string;
  basePayPerRound: number;
  goalType: SponsorGoalType;
  goalDescription: string;
  goalBonus: number;
  breachPenalty: number;
  durationRounds: number;
  minNetWorth: number;
}

export interface ActiveContract {
  brandId: string;
  roundsRemaining: number;
  goalsMet: number;
  goalsMissed: number;
}

export type AiPersonality = 'saboteur' | 'scientist' | 'gambler';

export interface Tycoon {
  id: string;
  name: string;
  title: string;
  isHuman: boolean;
  personality?: AiPersonality;
  accentColor: string;
  credits: number;
  debt: number;
  totalPrizeEarned: number;
  totalSabotageFines: number;
  contract: ActiveContract | null;
}

export interface BetSlip {
  tycoonId: string;
  creatureId: string;
  amount: number;
  lockedOdds: number;
}

export type OperationType =
  | 'spy'
  | 'guard'
  | 'poison'
  | 'litter'
  | 'stimulant'
  | 'sonic_jam';

export interface OperationDefinition {
  id: OperationType;
  name: string;
  category: 'intel' | 'defense' | 'sabotage';
  cost: number;
  detectionRisk: number; // 0-100%
  description: string;
  effectSummary: string;
  targetRule: 'any' | 'own' | 'rival';
}

export interface TrackHazard {
  id: string;
  lane: number; // 0-5
  position: number; // 12-88 (% of track)
  kind: 'debris' | 'oil' | 'boost_pad' | 'meteor' | 'gravity_well';
}

export interface TrackProfile {
  id: TerrainType;
  name: string;
  subtitle: string;
  weather: string;
  lengthMeters: number;
  dominantStat: StatKey;
  description: string;
  accentColor: string;
  hazards: TrackHazard[];
}

export type TacticalOrderType = 'sprint' | 'focus' | 'pace';

export interface RaceFinishEntry {
  creatureId: string;
  lane: number;
  placement: number; // 1-6
  finishTimeSec: number;
  stumbles: number;
  sabotagedTriggered: boolean;
  tacticalOrdersUsed: number;
}

export interface SabotageIncident {
  culpritId: string;
  culpritName: string;
  targetCreatureId: string;
  targetCreatureName: string;
  operation: OperationType;
  caught: boolean;
  caughtByGuard: boolean;
  fineAmount: number;
  compensationToId?: string;
}

export interface RoundFinancialEntry {
  label: string;
  amount: number;
  kind: 'income' | 'expense' | 'neutral';
}

export interface RoundReport {
  roundNumber: number;
  isGrandFinal: boolean;
  track: TrackProfile;
  results: RaceFinishEntry[];
  incidents: SabotageIncident[];
  playerLedger: RoundFinancialEntry[];
  playerNetDelta: number;
  contractStatusNote: string | null;
  evolvedCreatureIds: string[];
  standingsAfter: { tycoonId: string; netWorth: number; credits: number; debt: number }[];
}

export interface GameState {
  mode: GameMode;
  phase: GamePhase;
  round: number;
  totalRegularRounds: number; // 8 for season (+1 Grand Final), 6 for quick
  isGrandFinal: boolean;
  creatures: Creature[];
  /** IDs of the 6 creatures racing in the current round */
  raceLineupIds: string[];
  tycoons: Tycoon[];
  bets: BetSlip[];
  currentTrack: TrackProfile;
  trackScouted: boolean;
  actionsRemaining: number;
  maxActionsPerRound: number;
  /** Pending operations queued by player before starting the race */
  pendingIncidents: SabotageIncident[];
  lastReport: RoundReport | null;
  history: RoundReport[];
}

export interface CareerArchive {
  seasonsPlayed: number;
  championshipsWon: number;
  quickWins: number;
  bestNetWorth: number;
  discoveredEvolutions: string[]; // format: `${speciesId}:stage${stage}:${branch ?? 'base'}`
  trackRecords: Partial<Record<TerrainType, { creatureName: string; speciesId: SpeciesId; timeSec: number }>>;
}
