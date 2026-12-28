import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Briefcase,
  Coins,
  Eye,
  HeartPulse,
  Home,
  Play,
  Shield,
  Sparkles,
  TrendingUp,
  UserPlus,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  EVOLUTION_BRANCH_INFO,
  OPERATIONS_CATALOG,
  SPECIES_CATALOG,
  SPONSOR_BRANDS,
  STAT_LABELS,
} from '../game/data';
import {
  LOAN_INTEREST_RATE,
  LOAN_STEP,
  MAX_DEBT,
  MAX_SPONSORED_CREATURES,
  PLAYER_ID,
  RECOVERY_COST,
  TRAINING_COST,
  getTycoonNetWorth,
} from '../game/engine';
import {
  Creature,
  EvolutionBranch,
  GameState,
  HubTab,
  OperationType,
  StatKey,
} from '../game/types';
import { CreatureAvatar } from './CreatureAvatar';
import { PWAInstallButton } from './PWAInstallButton';

interface PreRaceHubProps {
  state: GameState;
  activeTab: HubTab;
  muted: boolean;
  feedbackBanner: { text: string; tone: 'info' | 'success' | 'danger' } | null;
  onSelectTab: (tab: HubTab) => void;
  onToggleMute: () => void;
  onOpenBestiary: () => void;
  onReturnTitle: () => void;
  onPlaceBet: (creatureId: string, amount: number) => void;
  onClearBet: (creatureId: string) => void;
  onSponsorCreature: (creatureId: string) => void;
  onReleaseCreature: (creatureId: string) => void;
  onTrainCreature: (creatureId: string, stat: StatKey) => void;
  onRecoverCreature: (creatureId: string) => void;
  onEvolveCreature: (creatureId: string, branch?: EvolutionBranch) => void;
  onSignContract: (brandId: string) => void;
  onTakeLoan: () => void;
  onRepayLoan: () => void;
  onExecuteOperation: (opType: OperationType, targetCreatureId: string) => void;
  onStartRace: () => void;
}

const STAT_KEYS: StatKey[] = ['speed', 'stamina', 'agility', 'composure', 'surge'];

export function PreRaceHub({
  state,
  activeTab,
  muted,
  feedbackBanner,
  onSelectTab,
  onToggleMute,
  onOpenBestiary,
  onReturnTitle,
  onPlaceBet,
  onClearBet,
  onSponsorCreature,
  onReleaseCreature,
  onTrainCreature,
  onRecoverCreature,
  onEvolveCreature,
  onSignContract,
  onTakeLoan,
  onRepayLoan,
  onExecuteOperation,
  onStartRace,
}: PreRaceHubProps) {
  const [selectedOp, setSelectedOp] = useState<OperationType>('spy');
  const [selectedTargetId, setSelectedTargetId] = useState<string>(state.raceLineupIds[0] ?? '');
  const [branchModalCreatureId, setBranchModalCreatureId] = useState<string | null>(null);

  const player = useMemo(
    () => state.tycoons.find((t) => t.id === PLAYER_ID)!,
    [state.tycoons]
  );

  const playerNetWorth = getTycoonNetWorth(player);

  const lineup = useMemo(
    () =>
      state.raceLineupIds
        .map((id) => state.creatures.find((c) => c.id === id))
        .filter((c): c is Creature => Boolean(c)),
    [state.raceLineupIds, state.creatures]
  );

  const playerCreatures = useMemo(
    () => state.creatures.filter((c) => c.sponsorId === PLAYER_ID),
    [state.creatures]
  );

  const freeAgents = useMemo(
    () => state.creatures.filter((c) => c.sponsorId === null),
    [state.creatures]
  );

  const standings = useMemo(
    () =>
      [...state.tycoons]
        .map((t) => ({ ...t, netWorth: getTycoonNetWorth(t) }))
        .sort((a, b) => b.netWorth - a.netWorth),
    [state.tycoons]
  );

  const playerBetsByCreature = useMemo(() => {
    const map = new Map<string, number>();
    for (const b of state.bets) {
      if (b.tycoonId === PLAYER_ID) map.set(b.creatureId, b.amount);
    }
    return map;
  }, [state.bets]);

  const totalPlayerBet = useMemo(
    () => state.bets.filter((b) => b.tycoonId === PLAYER_ID).reduce((s, b) => s + b.amount, 0),
    [state.bets]
  );

  const activeBrand = useMemo(
    () => (player.contract ? SPONSOR_BRANDS.find((b) => b.id === player.contract!.brandId) ?? null : null),
    [player.contract]
  );

  const pendingEvoCount = playerCreatures.filter((c) => c.pendingEvolution).length;
  const branchModalCreature = branchModalCreatureId
    ? state.creatures.find((c) => c.id === branchModalCreatureId) ?? null
    : null;

  const selectedOpDef = OPERATIONS_CATALOG.find((o) => o.id === selectedOp)!;
  const validTargetsForOp = useMemo(() => {
    if (selectedOpDef.targetRule === 'own') {
      return lineup.filter((c) => c.sponsorId === PLAYER_ID);
    }
    if (selectedOpDef.targetRule === 'rival') {
      return lineup.filter((c) => c.sponsorId !== PLAYER_ID);
    }
    return lineup;
  }, [lineup, selectedOpDef.targetRule]);

  const effectiveTargetId = validTargetsForOp.some((c) => c.id === selectedTargetId)
    ? selectedTargetId
    : validTargetsForOp[0]?.id ?? '';

  return (
    <div className="min-h-screen bg-[#0B1221] text-slate-100 flex flex-col">
      {/* Strict 3-Zone Top Bar */}
      <header className="border-b border-slate-800 bg-[#0E1729]">
        <div className="max-w-[1360px] mx-auto px-6 py-4 flex items-center justify-between gap-8">
          <span className="font-display text-2xl font-bold tracking-wide text-amber-400 whitespace-nowrap shrink-0">
            XenoDerby
          </span>

          <nav className="flex items-center gap-6 overflow-x-auto text-sm font-medium">
            {(
              [
                { id: 'track', label: 'Pista & Odds' },
                {
                  id: 'stable',
                  label: pendingEvoCount > 0 ? `Estábulo (${pendingEvoCount}!)` : 'Estábulo',
                },
                { id: 'sponsors', label: 'Patrocinadores' },
                { id: 'operations', label: 'Operações' },
              ] as { id: HubTab; label: string }[]
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => onSelectTab(tab.id)}
                className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                  activeTab === tab.id
                    ? 'border-amber-400 text-white font-semibold'
                    : 'border-transparent text-slate-400 hover:text-slate-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </nav>

          <div className="shrink-0">
            <button
              type="button"
              onClick={onStartRace}
              className="px-4 py-2 rounded-lg bg-amber-500 text-slate-950 font-semibold text-xs flex items-center gap-2 hover:bg-amber-400 transition-colors whitespace-nowrap shrink-0"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              Iniciar Corrida
            </button>
          </div>
        </div>
      </header>

      {/* Workspace Subbar: Round Context, Resources & Utility Controls */}
      <div className="border-b border-slate-800/70 bg-[#101A2E]">
        <div className="max-w-[1360px] mx-auto px-6 py-2.5 flex flex-wrap items-center justify-between gap-4 text-xs">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-slate-300">
            <span className="font-semibold text-amber-400">
              {state.isGrandFinal
                ? 'Grande Final Galáctica'
                : `Rodada ${state.round} de ${state.totalRegularRounds}`}
            </span>
            <span aria-hidden="true" className="text-slate-600">·</span>
            <span>{state.currentTrack.name}</span>
            <span aria-hidden="true" className="text-slate-600">·</span>
            <span className="text-slate-400">
              Atributo-chave: <strong className="text-slate-200">{STAT_LABELS[state.currentTrack.dominantStat].full}</strong>
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
            <span>
              Caixa:{' '}
              <strong className="font-mono-num text-emerald-400 text-sm">
                CR$ {player.credits.toLocaleString('pt-BR')}
              </strong>
            </span>
            {player.debt > 0 && (
              <span>
                Dívida:{' '}
                <strong className="font-mono-num text-rose-400">
                  CR$ {player.debt.toLocaleString('pt-BR')}
                </strong>
              </span>
            )}
            <span>
              Ações:{' '}
              <strong className="font-mono-num text-amber-300">
                {state.actionsRemaining}/{state.maxActionsPerRound} PA
              </strong>
            </span>
            <span>
              Apostado:{' '}
              <strong className="font-mono-num text-sky-300">
                CR$ {totalPlayerBet.toLocaleString('pt-BR')}
              </strong>
            </span>

            <div className="flex items-center gap-1.5 pl-2 border-l border-slate-800">
              <PWAInstallButton compact />
              <button
                type="button"
                onClick={onOpenBestiary}
                title="Bestiário e Troféus"
                className="p-1.5 rounded-md text-slate-400 hover:text-white hover:bg-[#1C2942] transition-colors"
              >
                <BookOpen className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={onToggleMute}
                title={muted ? 'Ativar som' : 'Silenciar som'}
                className="p-1.5 rounded-md text-slate-400 hover:text-white hover:bg-[#1C2942] transition-colors"
              >
                {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              </button>
              <button
                type="button"
                onClick={onReturnTitle}
                title="Voltar ao Menu Principal"
                className="p-1.5 rounded-md text-slate-400 hover:text-white hover:bg-[#1C2942] transition-colors"
              >
                <Home className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Operation / Training Feedback Notice */}
      {feedbackBanner && (
        <div className="max-w-[1360px] w-full mx-auto px-6 pt-4">
          <div
            className={`rounded-lg px-4 py-2.5 text-xs font-medium border flex items-center gap-2 ${
              feedbackBanner.tone === 'danger'
                ? 'bg-rose-950/50 border-rose-800/70 text-rose-200'
                : feedbackBanner.tone === 'success'
                ? 'bg-emerald-950/50 border-emerald-800/70 text-emerald-200'
                : 'bg-[#141E33] border-slate-700 text-slate-200'
            }`}
          >
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{feedbackBanner.text}</span>
          </div>
        </div>
      )}

      {/* Main Workspace Container */}
      <main className="flex-1 max-w-[1360px] w-full mx-auto px-6 py-6">
        {/* TAB 1: TRACK & ODDS */}
        {activeTab === 'track' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Lineup & Betting Board (8 cols) */}
            <section className="lg:col-span-8 space-y-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h1 className="font-display text-3xl font-bold text-white">
                  Grid de Largada &amp; Mesa de Apostas
                </h1>
                <p className="text-xs text-slate-400">
                  As odds refletem o histórico público — treinos secretos não aparecem na banca.
                </p>
              </div>

              <div className="rounded-xl border border-slate-800 bg-[#141E33] divide-y divide-slate-800/80 overflow-hidden">
                {lineup.map((cr, laneIdx) => {
                  const spec = SPECIES_CATALOG[cr.speciesId];
                  const owner = cr.sponsorId
                    ? state.tycoons.find((t) => t.id === cr.sponsorId)
                    : null;
                  const isOwnedByPlayer = cr.sponsorId === PLAYER_ID;
                  const currentBet = playerBetsByCreature.get(cr.id) ?? 0;
                  const favoredHere = spec.favoredTerrain === state.currentTrack.id;

                  return (
                    <div
                      key={cr.id}
                      className={`p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 ${
                        isOwnedByPlayer ? 'bg-amber-500/[0.06]' : ''
                      }`}
                    >
                      <div className="flex items-center gap-3.5 min-w-0 flex-1">
                        <span className="font-mono-num text-xs font-bold text-slate-500 w-5 shrink-0">
                          0{laneIdx + 1}
                        </span>
                        <CreatureAvatar
                          speciesId={cr.speciesId}
                          stage={cr.stage}
                          branch={cr.branch}
                          size={52}
                          poisoned={Boolean(cr.modifiers.poisonedBy)}
                          guarded={Boolean(cr.modifiers.guardedBy)}
                          stimulated={Boolean(cr.modifiers.stimulatedBy)}
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                            <h3 className="font-display text-xl font-bold text-white leading-none">
                              {cr.name}
                            </h3>
                            <span className="text-xs text-slate-400">
                              {spec.stageNames[cr.stage - 1]}
                              {cr.branch ? ` · ${EVOLUTION_BRANCH_INFO[cr.branch].name}` : ''}
                            </span>
                            {owner && (
                              <span
                                className={`text-xs font-semibold ${
                                  isOwnedByPlayer ? 'text-amber-400' : 'text-sky-400'
                                }`}
                              >
                                · {isOwnedByPlayer ? 'Sua Equipe' : `Sponsor: ${owner.name}`}
                              </span>
                            )}
                          </div>

                          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-400 mt-1">
                            <span>
                              Histórico:{' '}
                              <strong className="font-mono-num text-slate-200">
                                {cr.wins}V / {cr.podiums}P ({cr.races} corr.)
                              </strong>
                            </span>
                            {favoredHere && (
                              <span className="text-emerald-400 font-medium">· Terreno Favorito</span>
                            )}
                            {cr.modifiers.guardedBy === PLAYER_ID && (
                              <span className="text-emerald-400 font-medium">· Protegida</span>
                            )}
                            {cr.modifiers.stimulatedBy === PLAYER_ID && (
                              <span className="text-amber-300 font-medium">· Estimulada</span>
                            )}
                            {(cr.modifiers.poisonedBy === PLAYER_ID ||
                              cr.modifiers.litteredBy === PLAYER_ID ||
                              cr.modifiers.sonicJammedBy === PLAYER_ID) && (
                              <span className="text-rose-400 font-medium">· Sabotada por você</span>
                            )}
                          </div>

                          {/* Revealed vs Hidden Stats */}
                          {cr.revealedToPlayer ? (
                            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-2 text-[11px] font-mono-num text-slate-300">
                              {STAT_KEYS.map((k) => (
                                <span key={k}>
                                  <span className="text-slate-500">{STAT_LABELS[k].short}</span>{' '}
                                  <strong className={cr.stats[k] >= 75 ? 'text-amber-300' : 'text-slate-100'}>
                                    {cr.stats[k]}
                                  </strong>
                                </span>
                              ))}
                              <span className={cr.dailyForm >= 0 ? 'text-emerald-400' : 'text-rose-400'}>
                                Forma {cr.dailyForm >= 0 ? `+${cr.dailyForm}` : cr.dailyForm}
                              </span>
                            </div>
                          ) : (
                            <div className="mt-2 flex items-center gap-3 text-[11px] text-slate-500">
                              <span>Atributos ocultos</span>
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedOp('spy');
                                  setSelectedTargetId(cr.id);
                                  onSelectTab('operations');
                                }}
                                className="text-sky-400 hover:text-sky-300 font-medium inline-flex items-center gap-1"
                              >
                                <Eye className="w-3 h-3" />
                                Espionar
                              </button>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Odds & Betting Controls */}
                      <div className="flex items-center justify-between md:justify-end gap-4 shrink-0 border-t md:border-t-0 border-slate-800/80 pt-3 md:pt-0">
                        <div className="text-left md:text-right">
                          <p className="text-[11px] text-slate-400">Odds</p>
                          <p className="font-mono-num text-xl font-bold text-amber-400">
                            {cr.odds.toFixed(1)}x
                          </p>
                        </div>

                        <div className="flex flex-col items-end gap-1.5">
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              disabled={player.credits < 100}
                              onClick={() => onPlaceBet(cr.id, currentBet + 100)}
                              className="px-2.5 py-1.5 rounded-md bg-[#1C2942] hover:bg-[#26385A] text-xs font-mono-num font-semibold text-slate-100 disabled:opacity-40 whitespace-nowrap"
                            >
                              +100
                            </button>
                            <button
                              type="button"
                              disabled={player.credits < 250}
                              onClick={() => onPlaceBet(cr.id, currentBet + 250)}
                              className="px-2.5 py-1.5 rounded-md bg-[#1C2942] hover:bg-[#26385A] text-xs font-mono-num font-semibold text-slate-100 disabled:opacity-40 whitespace-nowrap"
                            >
                              +250
                            </button>
                            <button
                              type="button"
                              disabled={player.credits <= 0}
                              onClick={() => onPlaceBet(cr.id, currentBet + player.credits)}
                              className="px-2.5 py-1.5 rounded-md bg-amber-500/20 hover:bg-amber-500/30 text-xs font-semibold text-amber-300 disabled:opacity-40 whitespace-nowrap"
                            >
                              Tudo
                            </button>
                            {currentBet > 0 && (
                              <button
                                type="button"
                                onClick={() => onClearBet(cr.id)}
                                className="px-2 py-1.5 rounded-md text-xs text-slate-400 hover:text-rose-300 whitespace-nowrap"
                              >
                                Limpar
                              </button>
                            )}
                          </div>
                          {currentBet > 0 ? (
                            <p className="text-[11px] font-mono-num text-emerald-400">
                              Aposta CR$ {currentBet} → Retorno CR$ {Math.round(currentBet * cr.odds)}
                            </p>
                          ) : (
                            <p className="text-[11px] text-slate-500">Sem aposta nesta raia</p>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Right Column: Track Briefing & League Standings (4 cols) */}
            <aside className="lg:col-span-4 space-y-6">
              <div className="rounded-xl border border-slate-800 bg-[#141E33] p-5 space-y-3">
                <div>
                  <p className="text-xs text-amber-400 font-medium">Circuito da Rodada</p>
                  <h2 className="font-display text-2xl font-bold text-white mt-0.5">
                    {state.currentTrack.name}
                  </h2>
                  <p className="text-xs text-slate-400 mt-1">{state.currentTrack.description}</p>
                </div>

                <div className="grid grid-cols-2 gap-3 pt-3 border-t border-slate-800 text-xs">
                  <div>
                    <span className="text-slate-400 block">Distância</span>
                    <span className="font-mono-num font-semibold text-slate-100">
                      {state.currentTrack.lengthMeters}m
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Clima Orbital</span>
                    <span className="font-semibold text-slate-100">{state.currentTrack.weather}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Atributo Dominante</span>
                    <span className="font-semibold text-amber-300">
                      {STAT_LABELS[state.currentTrack.dominantStat].full}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Perigos Mapeados</span>
                    <span className="font-mono-num font-semibold text-sky-300">
                      {state.trackScouted
                        ? `${state.currentTrack.hazards.length} pontos`
                        : 'Espione p/ revelar'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Active Corporate Brand Mini Status */}
              <div className="rounded-xl border border-slate-800 bg-[#141E33] p-5 space-y-2">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-xl font-bold text-white">Patrocínio de Marca</h2>
                  <button
                    type="button"
                    onClick={() => onSelectTab('sponsors')}
                    className="text-xs text-amber-400 hover:text-amber-300 font-medium"
                  >
                    Gerenciar
                  </button>
                </div>
                {activeBrand && player.contract ? (
                  <div className="text-xs space-y-1.5">
                    <p className="text-slate-200 font-semibold">
                      {activeBrand.name} · {player.contract.roundsRemaining} rod. restantes
                    </p>
                    <p className="text-slate-400">{activeBrand.goalDescription}</p>
                    <p className="font-mono-num text-emerald-400">
                      Fixo +CR$ {activeBrand.basePayPerRound} · Bônus +CR$ {activeBrand.goalBonus}
                    </p>
                  </div>
                ) : (
                  <p className="text-xs text-slate-400">
                    Nenhum contrato ativo. Assine com uma marca para ganhar fixo por rodada e bônus por metas!
                  </p>
                )}
              </div>

              {/* Tycoon League Standings */}
              <div className="rounded-xl border border-slate-800 bg-[#141E33] p-5 space-y-3">
                <h2 className="font-display text-xl font-bold text-white">Ranking dos Magnatas</h2>
                <ol className="divide-y divide-slate-800/70">
                  {standings.map((t, idx) => (
                    <li key={t.id} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                      <div className="min-w-0">
                        <p className={`font-semibold truncate ${t.isHuman ? 'text-amber-400' : 'text-slate-200'}`}>
                          {idx + 1}º {t.name}
                        </p>
                        <p className="text-[11px] text-slate-500">{t.title}</p>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="font-mono-num font-bold text-slate-100">
                          CR$ {t.netWorth.toLocaleString('pt-BR')}
                        </p>
                        {t.debt > 0 && (
                          <p className="font-mono-num text-[10px] text-rose-400">
                            Dívida CR$ {t.debt}
                          </p>
                        )}
                      </div>
                    </li>
                  ))}
                </ol>
              </div>
            </aside>
          </div>
        )}

        {/* TAB 2: STABLE & EVOLUTION */}
        {activeTab === 'stable' && (
          <div className="space-y-8">
            <section className="space-y-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div>
                  <h1 className="font-display text-3xl font-bold text-white">
                    Meu Estábulo ({playerCreatures.length}/{MAX_SPONSORED_CREATURES})
                  </h1>
                  <p className="text-xs text-slate-400">
                    Suas criaturas correm toda rodada, pagam 45% da premiação e recebem suas ordens táticas ao vivo.
                  </p>
                </div>
                <span className="text-xs text-slate-400 font-mono-num">
                  Treino: CR$ {TRAINING_COST} · 1 PA | Spa: CR$ {RECOVERY_COST} · 1 PA
                </span>
              </div>

              {playerCreatures.length === 0 ? (
                <div className="rounded-xl border border-slate-800 bg-[#141E33] p-8 text-center space-y-2">
                  <p className="font-display text-2xl font-bold text-white">
                    Nenhuma criatura patrocinada ainda
                  </p>
                  <p className="text-sm text-slate-400 max-w-lg mx-auto">
                    Contrate um azarão no Mercado de Patrocínio abaixo para treiná-lo em segredo, evoluí-lo até o Estágio 3 e receber 45% das premiações.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {playerCreatures.map((cr) => {
                    const spec = SPECIES_CATALOG[cr.speciesId];
                    return (
                      <div
                        key={cr.id}
                        className="rounded-xl border border-slate-800 bg-[#141E33] p-5 space-y-5"
                      >
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex items-center gap-4">
                            <CreatureAvatar
                              speciesId={cr.speciesId}
                              stage={cr.stage}
                              branch={cr.branch}
                              size={68}
                              animate
                            />
                            <div>
                              <h3 className="font-display text-2xl font-bold text-white leading-tight">
                                {cr.name}
                              </h3>
                              <p className="text-xs text-slate-300">
                                {spec.stageNames[cr.stage - 1]} · Estágio {cr.stage}/3
                                {cr.branch ? ` · ${EVOLUTION_BRANCH_INFO[cr.branch].name}` : ''}
                              </p>
                              <p className="text-xs text-emerald-400 mt-0.5">
                                {spec.passiveName}: {spec.passiveDescription}
                              </p>
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => onReleaseCreature(cr.id)}
                            className="text-xs text-slate-400 hover:text-rose-300 transition-colors whitespace-nowrap"
                          >
                            Liberar (+30%)
                          </button>
                        </div>

                        {/* Evolution XP & Fatigue Meters */}
                        <div className="grid grid-cols-2 gap-4 text-xs">
                          <div className="space-y-1.5">
                            <div className="flex justify-between">
                              <span className="text-slate-400">XP de Evolução</span>
                              <span className="font-mono-num text-sky-300 font-semibold">
                                {cr.stage === 3 ? 'ÁPICE' : `${cr.evolutionXp}/100`}
                              </span>
                            </div>
                            <div className="h-2 rounded-full bg-[#0B1221] overflow-hidden">
                              <div
                                className="h-full bg-sky-400 transition-all"
                                style={{ width: `${cr.stage === 3 ? 100 : cr.evolutionXp}%` }}
                              />
                            </div>
                          </div>

                          <div className="space-y-1.5">
                            <div className="flex justify-between">
                              <span className="text-slate-400">Fadiga</span>
                              <span
                                className={`font-mono-num font-semibold ${
                                  cr.fatigue > 55 ? 'text-rose-400' : 'text-emerald-400'
                                }`}
                              >
                                {cr.fatigue}%
                              </span>
                            </div>
                            <div className="h-2 rounded-full bg-[#0B1221] overflow-hidden">
                              <div
                                className={`h-full transition-all ${
                                  cr.fatigue > 55 ? 'bg-rose-500' : 'bg-emerald-500'
                                }`}
                                style={{ width: `${cr.fatigue}%` }}
                              />
                            </div>
                          </div>
                        </div>

                        {/* Evolution Ready Action */}
                        {cr.pendingEvolution && cr.stage < 3 && (
                          <div className="rounded-lg bg-amber-500/15 border border-amber-500/40 p-3.5 flex items-center justify-between gap-3">
                            <div className="text-xs">
                              <p className="font-semibold text-amber-300">
                                Evolução Disponível para Estágio {cr.stage + 1}!
                              </p>
                              <p className="text-slate-300">
                                {cr.stage === 2
                                  ? 'Escolha entre Ramo Turbo, Blindado ou Espectral.'
                                  : 'Aumenta todos os atributos e aprimora o corpo da criatura.'}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                if (cr.stage === 2) {
                                  setBranchModalCreatureId(cr.id);
                                } else {
                                  onEvolveCreature(cr.id);
                                }
                              }}
                              className="px-4 py-2 rounded-lg bg-amber-500 text-slate-950 font-semibold text-xs flex items-center gap-1.5 hover:bg-amber-400 whitespace-nowrap shrink-0"
                            >
                              <Sparkles className="w-3.5 h-3.5" />
                              Evoluir
                            </button>
                          </div>
                        )}

                        {/* 5-Stat Training Grid */}
                        <div className="space-y-2">
                          {STAT_KEYS.map((statKey) => {
                            const val = cr.stats[statKey];
                            const disabled =
                              state.actionsRemaining <= 0 ||
                              player.credits < TRAINING_COST ||
                              val >= 100;
                            return (
                              <div key={statKey} className="flex items-center gap-3 text-xs">
                                <span className="w-24 text-slate-300 font-medium">
                                  {STAT_LABELS[statKey].full}
                                </span>
                                <div className="flex-1 h-2 rounded-full bg-[#0B1221] overflow-hidden">
                                  <div
                                    className="h-full bg-amber-400"
                                    style={{ width: `${val}%` }}
                                  />
                                </div>
                                <span className="font-mono-num w-8 text-right font-semibold text-slate-100">
                                  {val}
                                </span>
                                <button
                                  type="button"
                                  disabled={disabled}
                                  onClick={() => onTrainCreature(cr.id, statKey)}
                                  className="px-2.5 py-1 rounded-md bg-[#1C2942] hover:bg-[#26385A] text-amber-300 font-semibold disabled:opacity-35 disabled:cursor-not-allowed whitespace-nowrap"
                                >
                                  Treinar
                                </button>
                              </div>
                            );
                          })}
                        </div>

                        <div className="pt-2 border-t border-slate-800 flex items-center justify-between">
                          <span className="text-xs text-slate-400">
                            Odds públicas atuais: <strong className="font-mono-num text-amber-400">{cr.odds.toFixed(1)}x</strong>
                          </span>
                          <button
                            type="button"
                            disabled={state.actionsRemaining <= 0 || player.credits < RECOVERY_COST}
                            onClick={() => onRecoverCreature(cr.id)}
                            className="px-3 py-1.5 rounded-lg bg-[#1C2942] hover:bg-[#26385A] text-emerald-300 text-xs font-semibold flex items-center gap-1.5 disabled:opacity-40 whitespace-nowrap"
                          >
                            <HeartPulse className="w-3.5 h-3.5" />
                            Spa Orbital (-45 Fadiga · CR$ {RECOVERY_COST})
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            {/* Free Agent Sponsorship Market */}
            <section className="space-y-4 pt-4 border-t border-slate-800">
              <div className="flex items-baseline justify-between">
                <h2 className="font-display text-2xl font-bold text-white">
                  Mercado de Patrocínio (Agentes Livres)
                </h2>
                <span className="text-xs text-slate-400">
                  Dica clássica: contrate um azarão barato, treine em segredo e aposte alto!
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {freeAgents.map((cr) => {
                  const spec = SPECIES_CATALOG[cr.speciesId];
                  const canAfford =
                    playerCreatures.length < MAX_SPONSORED_CREATURES &&
                    player.credits >= cr.sponsorCost;
                  return (
                    <div
                      key={cr.id}
                      className="rounded-xl border border-slate-800 bg-[#141E33] p-4 flex flex-col justify-between gap-4"
                    >
                      <div className="flex items-center gap-3">
                        <CreatureAvatar speciesId={cr.speciesId} stage={cr.stage} branch={cr.branch} size={52} />
                        <div className="min-w-0">
                          <h3 className="font-display text-xl font-bold text-white leading-tight truncate">
                            {cr.name}
                          </h3>
                          <p className="text-xs text-slate-400">
                            {spec.name} · {spec.archetype}
                          </p>
                          <p className="text-xs text-slate-300 font-mono-num mt-0.5">
                            {cr.wins}V / {cr.races}C · Odds {cr.odds.toFixed(1)}x
                          </p>
                        </div>
                      </div>

                      <p className="text-xs text-slate-400 leading-relaxed">{spec.passiveDescription}</p>

                      <div className="flex items-center justify-between pt-3 border-t border-slate-800">
                        <span className="font-mono-num text-sm font-bold text-amber-400">
                          CR$ {cr.sponsorCost}
                        </span>
                        <button
                          type="button"
                          disabled={!canAfford}
                          onClick={() => onSponsorCreature(cr.id)}
                          className="px-3.5 py-1.5 rounded-lg bg-amber-500 text-slate-950 font-semibold text-xs flex items-center gap-1.5 hover:bg-amber-400 disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap"
                        >
                          <UserPlus className="w-3.5 h-3.5" />
                          Patrocinar
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          </div>
        )}

        {/* TAB 3: SPONSORS & FINANCE */}
        {activeTab === 'sponsors' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <section className="lg:col-span-8 space-y-4">
              <div>
                <h1 className="font-display text-3xl font-bold text-white">
                  Contratos de Marcas Patrocinadoras
                </h1>
                <p className="text-xs text-slate-400">
                  Mantenha 1 contrato corporativo ativo para receber receita fixa por rodada e bônus agressivos por metas.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {SPONSOR_BRANDS.map((brand) => {
                  const isActive = player.contract?.brandId === brand.id;
                  const locked = playerNetWorth < brand.minNetWorth && !isActive;

                  return (
                    <div
                      key={brand.id}
                      className={`rounded-xl border p-5 flex flex-col justify-between gap-4 ${
                        isActive
                          ? 'border-amber-400/70 bg-amber-500/[0.07]'
                          : 'border-slate-800 bg-[#141E33]'
                      }`}
                    >
                      <div className="space-y-2">
                        <div className="flex items-baseline justify-between gap-2">
                          <h3 className="font-display text-2xl font-bold text-white">{brand.name}</h3>
                          <span className="text-xs font-mono-num text-slate-400">
                            {isActive
                              ? `${player.contract!.roundsRemaining} rod. restantes`
                              : `${brand.durationRounds} rodadas`}
                          </span>
                        </div>
                        <p className="text-xs text-slate-400">{brand.tagline}</p>

                        <div className="pt-2 space-y-1 text-xs">
                          <p className="text-slate-200 font-medium">Meta: {brand.goalDescription}</p>
                          <p className="font-mono-num text-emerald-400">
                            Fixo/rodada: +CR$ {brand.basePayPerRound} · Bônus meta: +CR$ {brand.goalBonus}
                          </p>
                          <p className="font-mono-num text-rose-400">
                            Multa se falhar meta: -CR$ {brand.breachPenalty}
                          </p>
                        </div>
                      </div>

                      <div className="pt-3 border-t border-slate-800 flex items-center justify-between gap-2">
                        {locked ? (
                          <span className="text-xs text-slate-500">
                            Requer patrimônio CR$ {brand.minNetWorth.toLocaleString('pt-BR')}
                          </span>
                        ) : isActive ? (
                          <span className="text-xs font-semibold text-amber-400 flex items-center gap-1.5">
                            <Briefcase className="w-3.5 h-3.5" />
                            Contrato Ativo
                          </span>
                        ) : (
                          <span className="text-xs text-slate-400">Disponível</span>
                        )}

                        {!isActive && (
                          <button
                            type="button"
                            disabled={locked}
                            onClick={() => onSignContract(brand.id)}
                            className="px-3.5 py-1.5 rounded-lg bg-[#1C2942] hover:bg-amber-500 hover:text-slate-950 text-slate-100 text-xs font-semibold transition-colors disabled:opacity-35 disabled:cursor-not-allowed whitespace-nowrap"
                          >
                            {player.contract ? 'Trocar Marca' : 'Assinar Contrato'}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Orbital Bank / Loans */}
            <aside className="lg:col-span-4 rounded-xl border border-slate-800 bg-[#141E33] p-5 space-y-4">
              <div className="flex items-center gap-2.5">
                <Coins className="w-5 h-5 text-amber-400" />
                <h2 className="font-display text-2xl font-bold text-white">Banco Orbital</h2>
              </div>
              <p className="text-xs text-slate-400 leading-relaxed">
                Precisa de capital imediato para patrocinar uma criatura ou dobrar uma aposta na Grande Final? Empréstimos cobram{' '}
                <strong className="text-slate-200">{Math.round(LOAN_INTEREST_RATE * 100)}% de juros</strong> por rodada.
              </p>

              <div className="space-y-2 py-3 border-y border-slate-800 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-400">Saldo em Caixa</span>
                  <span className="font-mono-num font-bold text-emerald-400">
                    CR$ {player.credits.toLocaleString('pt-BR')}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Dívida Atual</span>
                  <span className="font-mono-num font-bold text-rose-400">
                    CR$ {player.debt.toLocaleString('pt-BR')} / {MAX_DEBT}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Juros Próxima Rodada</span>
                  <span className="font-mono-num text-slate-200">
                    CR$ {Math.round(player.debt * LOAN_INTEREST_RATE)}
                  </span>
                </div>
                <div className="flex justify-between pt-1">
                  <span className="text-slate-300 font-semibold">Patrimônio Líquido</span>
                  <span className="font-mono-num font-bold text-amber-400">
                    CR$ {playerNetWorth.toLocaleString('pt-BR')}
                  </span>
                </div>
              </div>

              <div className="flex flex-col gap-2">
                <button
                  type="button"
                  disabled={player.debt + LOAN_STEP > MAX_DEBT}
                  onClick={onTakeLoan}
                  className="w-full py-2.5 px-4 rounded-lg bg-amber-500 text-slate-950 font-semibold text-xs hover:bg-amber-400 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                >
                  Pegar Empréstimo (+CR$ {LOAN_STEP})
                </button>
                <button
                  type="button"
                  disabled={player.debt <= 0 || player.credits <= 0}
                  onClick={onRepayLoan}
                  className="w-full py-2.5 px-4 rounded-lg bg-[#1C2942] text-slate-100 font-semibold text-xs hover:bg-[#26385A] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                >
                  Quitar Parte da Dívida (-CR$ {Math.min(LOAN_STEP, player.debt || LOAN_STEP)})
                </button>
              </div>
            </aside>
          </div>
        )}

        {/* TAB 4: CLANDESTINE OPERATIONS */}
        {activeTab === 'operations' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <section className="lg:col-span-7 space-y-4">
              <div>
                <h1 className="font-display text-3xl font-bold text-white">
                  Operações: Inteligência, Guarda &amp; Sabotagem
                </h1>
                <p className="text-xs text-slate-400">
                  Cada operação consome 1 Ponto de Ação ({state.actionsRemaining} restantes). Cuidado: sabotar criaturas com Segurança Privada resulta em flagrante garantido.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {OPERATIONS_CATALOG.map((op) => {
                  const selected = selectedOp === op.id;
                  return (
                    <button
                      key={op.id}
                      type="button"
                      onClick={() => setSelectedOp(op.id)}
                      className={`text-left rounded-xl border p-4 transition-colors space-y-1.5 ${
                        selected
                          ? 'border-amber-400 bg-amber-500/10'
                          : 'border-slate-800 bg-[#141E33] hover:border-slate-700'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-display text-xl font-bold text-white">{op.name}</span>
                        <span className="font-mono-num text-xs font-bold text-amber-400">
                          CR$ {op.cost}
                        </span>
                      </div>
                      <p className="text-xs text-slate-400 leading-snug">{op.description}</p>
                      <div className="pt-1 flex items-center justify-between text-[11px]">
                        <span className="text-sky-300 font-medium">{op.effectSummary}</span>
                        <span
                          className={`font-mono-num ${
                            op.detectionRisk > 0 ? 'text-rose-400' : 'text-emerald-400'
                          }`}
                        >
                          {op.detectionRisk > 0 ? `Risco ${op.detectionRisk}%` : 'Legal / 0%'}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Target Picker & Execution */}
            <aside className="lg:col-span-5 rounded-xl border border-slate-800 bg-[#141E33] p-5 space-y-4">
              <div>
                <p className="text-xs text-amber-400 font-medium">Alvo da Operação</p>
                <h2 className="font-display text-2xl font-bold text-white">{selectedOpDef.name}</h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Custo: <strong className="font-mono-num text-amber-300">CR$ {selectedOpDef.cost}</strong> · 1 PA ·{' '}
                  {selectedOpDef.detectionRisk > 0
                    ? `Risco de flagrante: ${selectedOpDef.detectionRisk}%`
                    : 'Sem risco de multa'}
                </p>
              </div>

              {validTargetsForOp.length === 0 ? (
                <div className="rounded-lg bg-[#0E1729] border border-slate-800 p-4 text-xs text-slate-400">
                  Esta operação exige uma criatura da <strong>sua equipe</strong> no grid. Patrocine uma criatura na aba Estábulo primeiro!
                </div>
              ) : (
                <div className="space-y-2">
                  {validTargetsForOp.map((cr) => {
                    const active = effectiveTargetId === cr.id;
                    const isOwn = cr.sponsorId === PLAYER_ID;
                    return (
                      <button
                        key={cr.id}
                        type="button"
                        onClick={() => setSelectedTargetId(cr.id)}
                        className={`w-full rounded-lg border p-3 flex items-center justify-between gap-3 transition-colors ${
                          active
                            ? 'border-amber-400 bg-amber-500/10'
                            : 'border-slate-800 bg-[#0E1729] hover:border-slate-700'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <CreatureAvatar speciesId={cr.speciesId} stage={cr.stage} branch={cr.branch} size={38} />
                          <div className="text-left min-w-0">
                            <p className="text-sm font-semibold text-white truncate">
                              {cr.name}{' '}
                              {isOwn && <span className="text-xs text-amber-400">(Sua)</span>}
                            </p>
                            <p className="text-[11px] text-slate-400">
                              {SPECIES_CATALOG[cr.speciesId].name} · Odds {cr.odds.toFixed(1)}x
                            </p>
                          </div>
                        </div>
                        <span className="text-xs text-slate-400 shrink-0">
                          {cr.revealedToPlayer ? 'Espionada' : 'Oculta'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}

              <button
                type="button"
                disabled={
                  !effectiveTargetId ||
                  state.actionsRemaining <= 0 ||
                  player.credits < selectedOpDef.cost
                }
                onClick={() => onExecuteOperation(selectedOp, effectiveTargetId)}
                className="w-full py-3 px-4 rounded-lg bg-amber-500 text-slate-950 font-semibold text-sm flex items-center justify-center gap-2 hover:bg-amber-400 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              >
                {selectedOpDef.category === 'defense' ? (
                  <Shield className="w-4 h-4" />
                ) : selectedOpDef.category === 'intel' ? (
                  <Eye className="w-4 h-4" />
                ) : (
                  <TrendingUp className="w-4 h-4" />
                )}
                Executar {selectedOpDef.name} (CR$ {selectedOpDef.cost})
              </button>
            </aside>
          </div>
        )}
      </main>

      {/* Stage 3 Evolution Branch Choice Modal */}
      {branchModalCreature && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Escolher Ramo de Evolução Ápice"
        >
          <div className="bg-[#141E33] border border-slate-700 rounded-xl max-w-3xl w-full p-6 space-y-5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-semibold text-amber-400">Evolução Estágio 3 (Ápice)</p>
                <h2 className="font-display text-3xl font-bold text-white">
                  Escolha a Mutação de {branchModalCreature.name}
                </h2>
                <p className="text-xs text-slate-400 mt-1">
                  A escolha é permanente e altera o visual e a habilidade passiva na pista.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setBranchModalCreatureId(null)}
                className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-[#1C2942]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {(['turbo', 'armored', 'spectral'] as EvolutionBranch[]).map((br) => {
                const info = EVOLUTION_BRANCH_INFO[br];
                return (
                  <div
                    key={br}
                    className="rounded-xl border border-slate-700 bg-[#0E1729] p-4 flex flex-col justify-between gap-4"
                  >
                    <div className="flex flex-col items-center text-center gap-2">
                      <CreatureAvatar
                        speciesId={branchModalCreature.speciesId}
                        stage={3}
                        branch={br}
                        size={74}
                        animate
                      />
                      <h3 className="font-display text-2xl font-bold text-amber-400">{info.name}</h3>
                      <p className="text-xs font-semibold text-white">{info.title}</p>
                      <p className="text-xs text-slate-400 leading-relaxed">{info.bonusDesc}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        onEvolveCreature(branchModalCreature.id, br);
                        setBranchModalCreatureId(null);
                      }}
                      className="w-full py-2.5 px-3 rounded-lg bg-amber-500 text-slate-950 font-semibold text-xs hover:bg-amber-400 transition-colors"
                    >
                      Escolher {info.name}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
