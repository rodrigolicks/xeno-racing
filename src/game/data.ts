import {
  EvolutionBranch,
  OperationDefinition,
  SpeciesDefinition,
  SpeciesId,
  SponsorBrand,
  StatKey,
  TerrainType,
  TrackHazard,
  TrackProfile,
  Tycoon,
} from './types';

export const STAT_LABELS: Record<StatKey, { short: string; full: string }> = {
  speed: { short: 'VEL', full: 'Velocidade' },
  stamina: { short: 'RES', full: 'Resistência' },
  agility: { short: 'AGI', full: 'Agilidade' },
  composure: { short: 'FOC', full: 'Foco' },
  surge: { short: 'ARR', full: 'Arrancada' },
};

export const EVOLUTION_BRANCH_INFO: Record<
  EvolutionBranch,
  { name: string; title: string; bonusDesc: string; statBoosts: Partial<Record<StatKey, number>> }
> = {
  turbo: {
    name: 'Ramo Turbo',
    title: 'Propulsão Hipercinética',
    bonusDesc: '+12 VEL, +10 ARR e disparo automático nos últimos 25% da pista.',
    statBoosts: { speed: 12, surge: 10 },
  },
  armored: {
    name: 'Ramo Blindado',
    title: 'Carapaça Orbital',
    bonusDesc: '+12 RES, +10 FOC e ignora o primeiro obstáculo ou sabotagem da corrida.',
    statBoosts: { stamina: 12, composure: 10 },
  },
  spectral: {
    name: 'Ramo Espectral',
    title: 'Deslizamento de Fase',
    bonusDesc: '+12 AGI, +8 VEL e ganha impulso extra ao atravessar zonas de perigo.',
    statBoosts: { agility: 12, speed: 8 },
  },
};

export const SPECIES_CATALOG: Record<SpeciesId, SpeciesDefinition> = {
  quibble: {
    id: 'quibble',
    name: 'Kibblin',
    archetype: 'Equilibrado',
    description: 'O saltador clássico das pistas orbitais: ágil, carismático e confiável em qualquer circuito.',
    passiveName: 'Ritmo Constante',
    passiveDescription: 'Reduz perda de velocidade em tropeços pela metade.',
    favoredTerrain: 'orbital',
    primaryColor: '#22C55E',
    secondaryColor: '#15803D',
    accentColor: '#BEF264',
    baseRanges: {
      speed: [48, 66],
      stamina: [50, 68],
      agility: [48, 66],
      composure: [52, 70],
      surge: [46, 65],
    },
    stageNames: ['Kibblin Broto', 'Kibblin Atleta', 'Kibblin Soberano'],
  },
  veltrix: {
    id: 'veltrix',
    name: 'Veltrix',
    archetype: 'Velocista Elétrico',
    description: 'Faisca pura nas retas de vácuo, mas precisa controlar a energia no trecho final.',
    passiveName: 'Sobrecarga Estelar',
    passiveDescription: '+12% de velocidade em pistas Turbo-Vácuo e boost pads.',
    favoredTerrain: 'turbo_vacuum',
    primaryColor: '#38BDF8',
    secondaryColor: '#0369A1',
    accentColor: '#FDE047',
    baseRanges: {
      speed: [62, 78],
      stamina: [34, 52],
      agility: [52, 68],
      composure: [38, 56],
      surge: [56, 72],
    },
    stageNames: ['Veltrix Faísca', 'Veltrix Relâmpago', 'Veltrix Pulsar'],
  },
  gromp: {
    id: 'gromp',
    name: 'Gromp',
    archetype: 'Tanque Gravitacional',
    description: 'Pesado e blindado; ignora lixo na pista e esmaga zonas de gravidade pesada.',
    passiveName: 'Casco Pesado',
    passiveDescription: 'Imune a detritos leves e +15% de desempenho no Pântano de Gravidade.',
    favoredTerrain: 'gravity_marsh',
    primaryColor: '#F97316',
    secondaryColor: '#9A3412',
    accentColor: '#FDBA74',
    baseRanges: {
      speed: [42, 58],
      stamina: [64, 80],
      agility: [32, 50],
      composure: [60, 78],
      surge: [44, 60],
    },
    stageNames: ['Gromp Cascalho', 'Gromp Titã', 'Gromp Colosso'],
  },
  slinka: {
    id: 'slinka',
    name: 'Slinka',
    archetype: 'Anfíbio Viscoso',
    description: 'Corpo flexível que desliza sobre manchas de óleo e gelo cósmico sem perder embalo.',
    passiveName: 'Deslize Fluido',
    passiveDescription: 'Converte manchas de óleo e gelo em ganho de velocidade.',
    favoredTerrain: 'cryo_drift',
    primaryColor: '#14B8A6',
    secondaryColor: '#0F766E',
    accentColor: '#99F6E4',
    baseRanges: {
      speed: [46, 64],
      stamina: [54, 70],
      agility: [62, 78],
      composure: [44, 62],
      surge: [42, 58],
    },
    stageNames: ['Slinka Gota', 'Slinka Maré', 'Slinka Leviatã'],
  },
  pyrokit: {
    id: 'pyrokit',
    name: 'Pyrokit',
    archetype: 'Arrancador Ígneo',
    description: 'Explode na largada e responde com máxima potência às ordens táticas ao vivo.',
    passiveName: 'Ignição Tática',
    passiveDescription: 'Ordens táticas ao vivo duram 30% mais e entregam pico extra.',
    favoredTerrain: 'meteor_ring',
    primaryColor: '#EF4444',
    secondaryColor: '#991B1B',
    accentColor: '#FBBF24',
    baseRanges: {
      speed: [54, 70],
      stamina: [42, 58],
      agility: [48, 66],
      composure: [34, 52],
      surge: [66, 82],
    },
    stageNames: ['Pyrokit Brasa', 'Pyrokit Foguete', 'Pyrokit Supernova'],
  },
  nebulon: {
    id: 'nebulon',
    name: 'Nebulon',
    archetype: 'Psíquico Flutuante',
    description: 'Paira acima do solo, antevê meteoros e resiste naturalmente a sabotagens sujas.',
    passiveName: 'Escudo Mental',
    passiveDescription: '50% de resistência contra veneno e interferência sonora.',
    favoredTerrain: 'meteor_ring',
    primaryColor: '#A78BFA',
    secondaryColor: '#5B21B6',
    accentColor: '#F472B6',
    baseRanges: {
      speed: [48, 64],
      stamina: [50, 68],
      agility: [56, 72],
      composure: [66, 82],
      surge: [46, 64],
    },
    stageNames: ['Nebulon Orbe', 'Nebulon Éter', 'Nebulon Astral'],
  },
};

export const SPECIES_LIST: SpeciesDefinition[] = Object.values(SPECIES_CATALOG);

export const CREATURE_NAMES: Record<SpeciesId, string[]> = {
  quibble: ['Bloop', 'Zibble', 'Kip', 'Nori', 'Pippin', 'Gloop'],
  veltrix: ['Voltix', 'Zapper', 'Kilo', 'Sparky', 'Ampere', 'Tachyon'],
  gromp: ['Boulda', 'Crag', 'Rumble', 'Tecton', 'Chonk', 'Granite'],
  slinka: ['Gliss', 'Mizu', 'Slurp', 'Ripple', 'Oozy', 'Vortexa'],
  pyrokit: ['Blaze', 'Ember', 'Ignis', 'Cinder', 'Flare', 'Scorch'],
  nebulon: ['Astra', 'Cosmo', 'Lyra', 'Psi-9', 'Orbis', 'Mirage'],
};

export const SPONSOR_BRANDS: SponsorBrand[] = [
  {
    id: 'hyperkibble',
    name: 'HyperKibble Nutrition',
    tagline: 'Ração estelar de alta energia para equipes em ascensão.',
    basePayPerRound: 240,
    goalType: 'podium',
    goalDescription: 'Colocar uma criatura patrocinada no Pódio (Top 3).',
    goalBonus: 360,
    breachPenalty: 80,
    durationRounds: 3,
    minNetWorth: 0,
  },
  {
    id: 'astrogrip',
    name: 'AstroGrip Thrusters',
    tagline: 'Precisão de pista e estabilidade sem falhas.',
    basePayPerRound: 280,
    goalType: 'clean_run',
    goalDescription: 'Sua criatura patrocinada completa a corrida com zero tropeços.',
    goalBonus: 420,
    breachPenalty: 120,
    durationRounds: 3,
    minNetWorth: 0,
  },
  {
    id: 'novabet',
    name: 'NovaBet Media',
    tagline: 'Audiência máxima quando o azarão surpreende o estádio.',
    basePayPerRound: 200,
    goalType: 'underdog_win',
    goalDescription: 'Vencer aposta ou corrida com criatura de odds 3.5x ou maiores.',
    goalBonus: 720,
    breachPenalty: 100,
    durationRounds: 3,
    minNetWorth: 0,
  },
  {
    id: 'vortex_bio',
    name: 'Vortex BioLabs',
    tagline: 'Patrocínio científico de alto retorno para líderes da liga.',
    basePayPerRound: 380,
    goalType: 'top2_finish',
    goalDescription: 'Terminar em 1º ou 2º lugar com criatura patrocinada.',
    goalBonus: 580,
    breachPenalty: 200,
    durationRounds: 3,
    minNetWorth: 1800,
  },
  {
    id: 'starlight_prime',
    name: 'Starlight Prime Syndicate',
    tagline: 'Contrato de elite: apenas a vitória interessa.',
    basePayPerRound: 500,
    goalType: 'win',
    goalDescription: 'Vencer a corrida em 1º lugar com sua criatura patrocinada.',
    goalBonus: 950,
    breachPenalty: 320,
    durationRounds: 2,
    minNetWorth: 2800,
  },
];

export const OPERATIONS_CATALOG: OperationDefinition[] = [
  {
    id: 'spy',
    name: 'Subornar Olheiro',
    category: 'intel',
    cost: 150,
    detectionRisk: 0,
    description: 'Revela todos os 5 atributos reais e a forma do dia da criatura alvo, além do mapa de perigos da pista.',
    effectSummary: 'Revela stats ocultos + clima/obstáculos',
    targetRule: 'any',
  },
  {
    id: 'guard',
    name: 'Segurança Privada',
    category: 'defense',
    cost: 220,
    detectionRisk: 0,
    description: 'Bloqueia sabotagens contra sua criatura e flagra o mandante, rendendo indenização imediata.',
    effectSummary: 'Bloqueia sabotagem + multa no rival',
    targetRule: 'own',
  },
  {
    id: 'litter',
    name: 'Detritos na Raia',
    category: 'sabotage',
    cost: 180,
    detectionRisk: 18,
    description: 'Espalha sucata orbital na raia do alvo. Muito eficaz contra criaturas com baixa Agilidade.',
    effectSummary: '+2 obstáculos na raia do alvo',
    targetRule: 'rival',
  },
  {
    id: 'sonic_jam',
    name: 'Pulso de Distração',
    category: 'sabotage',
    cost: 240,
    detectionRisk: 24,
    description: 'Emite ruído de baixa frequência na largada, atrasando a arrancada e derrubando o Foco.',
    effectSummary: 'Atrasa largada e eleva risco de tropeço',
    targetRule: 'rival',
  },
  {
    id: 'poison',
    name: 'Ração Adulterada',
    category: 'sabotage',
    cost: 340,
    detectionRisk: 34,
    description: 'Drena rapidamente a Resistência do favorito após a metade da pista. Alto risco de multa se flagrado.',
    effectSummary: 'Dreno severo de stamina no 2º trecho',
    targetRule: 'rival',
  },
  {
    id: 'stimulant',
    name: 'Hyper-Kibble Ilegal',
    category: 'sabotage',
    cost: 300,
    detectionRisk: 28,
    description: 'Injeta adrenalina na sua criatura: +18% de velocidade, mas aumenta fadiga e chance de tropeço.',
    effectSummary: '+18% vel. na corrida (risco de exame)',
    targetRule: 'own',
  },
];

export const INITIAL_AI_TYCOONS: Omit<Tycoon, 'credits' | 'debt' | 'totalPrizeEarned' | 'totalSabotageFines' | 'contract'>[] = [
  {
    id: 'ai_vex',
    name: 'Baronesa Vex',
    title: 'Sabotadora da Órbita',
    isHuman: false,
    personality: 'saboteur',
    accentColor: '#EF4444',
  },
  {
    id: 'ai_krell',
    name: 'Dr. Krell',
    title: 'Geneticista de Pista',
    isHuman: false,
    personality: 'scientist',
    accentColor: '#38BDF8',
  },
  {
    id: 'ai_mo',
    name: 'Slick Mo',
    title: 'Caçador de Azarões',
    isHuman: false,
    personality: 'gambler',
    accentColor: '#A78BFA',
  },
];

const TRACK_TEMPLATES: Omit<TrackProfile, 'hazards'>[] = [
  {
    id: 'orbital',
    name: 'Circuito Orbital Prime',
    subtitle: 'Pista sintética balanceada de alta aderência',
    weather: 'Órbita Limpa',
    lengthMeters: 1200,
    dominantStat: 'speed',
    description: 'Retas amplas com poucos detritos e placas de impulso equilibradas.',
    accentColor: '#F59E0B',
  },
  {
    id: 'gravity_marsh',
    name: 'Pântano de Gravidade 3G',
    subtitle: 'Poços gravitacionais que punem baixa resistência',
    weather: 'Pressão Elevada',
    lengthMeters: 1400,
    dominantStat: 'stamina',
    description: 'Exige fôlego e força; tanques como Gromp brilham aqui.',
    accentColor: '#F97316',
  },
  {
    id: 'meteor_ring',
    name: 'Anel de Meteoros',
    subtitle: 'Chuva contínua de fragmentos na pista externa',
    weather: 'Chuva de Detritos',
    lengthMeters: 1250,
    dominantStat: 'agility',
    description: 'Requer reflexos rápidos e alto Foco para evitar quedas.',
    accentColor: '#EF4444',
  },
  {
    id: 'turbo_vacuum',
    name: 'Corredor Turbo-Vácuo',
    subtitle: 'Baixo atrito com múltiplos painéis de aceleração',
    weather: 'Vento Solar',
    lengthMeters: 1100,
    dominantStat: 'surge',
    description: 'Corrida explosiva onde velocidade pura e arrancada decidem.',
    accentColor: '#38BDF8',
  },
  {
    id: 'cryo_drift',
    name: 'Pista Cryo-Drift',
    subtitle: 'Superfície congelada com manchas viscosas',
    weather: 'Geada Criogênica',
    lengthMeters: 1300,
    dominantStat: 'composure',
    description: 'Pista traiçoeira com óleo e gelo; Slinka desliza sem perda.',
    accentColor: '#14B8A6',
  },
];

export function generateTrackForRound(round: number, isGrandFinal: boolean): TrackProfile {
  const idx = isGrandFinal ? 0 : (round - 1 + Math.floor(Math.random() * 2)) % TRACK_TEMPLATES.length;
  const tpl = TRACK_TEMPLATES[idx];
  const hazards: TrackHazard[] = [];

  for (let lane = 0; lane < 6; lane++) {
    const count = isGrandFinal ? 3 : 2;
    for (let h = 0; h < count; h++) {
      const pos = Math.round(20 + h * 28 + Math.random() * 14);
      let kind: TrackHazard['kind'] = 'debris';
      const roll = Math.random();
      if (tpl.id === 'turbo_vacuum') {
        kind = roll < 0.65 ? 'boost_pad' : 'debris';
      } else if (tpl.id === 'gravity_marsh') {
        kind = roll < 0.65 ? 'gravity_well' : 'boost_pad';
      } else if (tpl.id === 'meteor_ring') {
        kind = roll < 0.7 ? 'meteor' : 'boost_pad';
      } else if (tpl.id === 'cryo_drift') {
        kind = roll < 0.65 ? 'oil' : 'boost_pad';
      } else {
        kind = roll < 0.45 ? 'boost_pad' : roll < 0.8 ? 'debris' : 'oil';
      }
      hazards.push({
        id: `hz_${round}_${lane}_${h}`,
        lane,
        position: Math.min(88, Math.max(16, pos)),
        kind,
      });
    }
  }

  return {
    ...tpl,
    name: isGrandFinal ? 'Grande Final Galáctica — Coliseu Estelar' : tpl.name,
    lengthMeters: isGrandFinal ? 1500 : tpl.lengthMeters,
    hazards,
  };
}
