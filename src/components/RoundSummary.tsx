import { useState } from 'react';
import { ArrowRight, Award, RotateCcw, ShieldAlert, Sparkles, Trophy } from 'lucide-react';
import { OPERATIONS_CATALOG, SPECIES_CATALOG } from '../game/data';
import { PLAYER_ID, getTycoonNetWorth } from '../game/engine';
import { GameState } from '../game/types';
import { CreatureAvatar } from './CreatureAvatar';

const TROPHY_IMG = '/src/assets/images/galactic_cup_trophy_1796789607084.jpg';

interface RoundSummaryProps {
  state: GameState;
  onAdvance: () => void;
  onPlayAgain: () => void;
  onReturnMenu: () => void;
}

export function RoundSummary({
  state,
  onAdvance,
  onPlayAgain,
  onReturnMenu,
}: RoundSummaryProps) {
  const [trophyError, setTrophyError] = useState(false);

  // SEASON FINALE CEREMONY VIEW
  if (state.phase === 'SEASON_FINALE') {
    const finalStandings = [...state.tycoons]
      .map((t) => ({ ...t, netWorth: getTycoonNetWorth(t) }))
      .sort((a, b) => b.netWorth - a.netWorth);
    const champion = finalStandings[0];
    const playerWon = champion.id === PLAYER_ID;

    return (
      <div className="min-h-screen bg-[#0B1221] text-slate-100 flex items-center justify-center p-6">
        <div className="max-w-3xl w-full rounded-2xl border border-slate-800 bg-[#141E33] p-8 space-y-8">
          <div className="flex flex-col sm:flex-row items-center gap-6">
            <div className="w-32 h-32 rounded-2xl overflow-hidden border border-amber-500/40 bg-[#0B1221] shrink-0 flex items-center justify-center">
              {!trophyError ? (
                <img
                  src={TROPHY_IMG}
                  alt="Troféu de Campeão do XenoDerby"
                  referrerPolicy="no-referrer"
                  onError={() => setTrophyError(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <Trophy className="w-14 h-14 text-amber-400" />
              )}
            </div>

            <div className="text-center sm:text-left space-y-2">
              <p className="text-xs font-semibold text-amber-400">
                {state.mode === 'season' ? 'Encerramento da Temporada Galáctica' : 'Encerramento do Modo Rápido'}
              </p>
              <h1 className="font-display text-5xl font-bold text-white leading-none">
                {playerWon ? 'Você é o Campeão da Liga!' : `${champion.name} levou a Copa`}
              </h1>
              <p className="text-sm text-slate-300">
                {playerWon
                  ? 'Sua combinação de patrocínios, evolução de criaturas e leitura de odds dominou os magnatas da arena.'
                  : 'Boa disputa! Ajuste seus contratos de marca e surpreenda a banca com azarões evoluídos na próxima temporada.'}
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-slate-800 bg-[#0E1729] divide-y divide-slate-800/80">
            {finalStandings.map((t, idx) => (
              <div
                key={t.id}
                className={`px-5 py-3.5 flex items-center justify-between gap-4 ${
                  t.isHuman ? 'bg-amber-500/10' : ''
                }`}
              >
                <div className="flex items-center gap-3">
                  <span className="font-mono-num text-lg font-bold text-amber-400 w-7">
                    {idx + 1}º
                  </span>
                  <div>
                    <p className="font-semibold text-white">
                      {t.name} {t.isHuman ? '(Você)' : ''}
                    </p>
                    <p className="text-xs text-slate-400">
                      {t.title} · Prêmios Sponsor: CR$ {t.totalPrizeEarned.toLocaleString('pt-BR')}
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="font-mono-num text-lg font-bold text-emerald-400">
                    CR$ {t.netWorth.toLocaleString('pt-BR')}
                  </p>
                  <p className="text-[11px] text-slate-500">Patrimônio líquido</p>
                </div>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-end gap-3">
            <button
              type="button"
              onClick={onReturnMenu}
              className="px-5 py-2.5 rounded-lg border border-slate-700 text-slate-200 hover:text-white hover:border-slate-500 text-sm font-semibold transition-colors whitespace-nowrap"
            >
              Menu Principal
            </button>
            <button
              type="button"
              onClick={onPlayAgain}
              className="px-5 py-2.5 rounded-lg bg-amber-500 text-slate-950 hover:bg-amber-400 text-sm font-semibold flex items-center gap-2 transition-colors whitespace-nowrap"
            >
              <RotateCcw className="w-4 h-4" />
              Jogar Novamente
            </button>
          </div>
        </div>
      </div>
    );
  }

  // STANDARD ROUND SUMMARY VIEW
  const report = state.lastReport;
  if (!report) return null;

  const isEnteringFinal =
    state.mode === 'season' && state.round === state.totalRegularRounds && !state.isGrandFinal;
  const isFinalCompleted =
    (state.mode === 'quick' && state.round >= state.totalRegularRounds) ||
    (state.mode === 'season' && state.isGrandFinal);

  return (
    <div className="min-h-screen bg-[#0B1221] text-slate-100 py-8 px-4 sm:px-6">
      <div className="max-w-[1200px] mx-auto space-y-6">
        {/* Top Banner */}
        <header className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-800 pb-5">
          <div>
            <p className="text-xs font-semibold text-amber-400">
              {report.isGrandFinal
                ? 'Resultado da Grande Final Galáctica'
                : `Resultado da Rodada ${report.roundNumber} · ${report.track.name}`}
            </p>
            <h1 className="font-display text-4xl font-bold text-white mt-1">
              Pódio Oficial &amp; Balanço Financeiro
            </h1>
          </div>

          <button
            type="button"
            onClick={onAdvance}
            className="px-5 py-3 rounded-lg bg-amber-500 text-slate-950 font-semibold text-sm flex items-center gap-2 hover:bg-amber-400 transition-colors whitespace-nowrap shrink-0"
          >
            {isFinalCompleted
              ? 'Ver Cerimônia Final'
              : isEnteringFinal
              ? 'Avançar para a Grande Final'
              : `Próxima Rodada (${state.round + 1})`}
            <ArrowRight className="w-4 h-4" />
          </button>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Race Results Table (7 cols) */}
          <section className="lg:col-span-7 rounded-xl border border-slate-800 bg-[#141E33] overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between">
              <h2 className="font-display text-2xl font-bold text-white">Ordem de Chegada</h2>
              <span className="text-xs text-slate-400">Tempo oficial e incidentes</span>
            </div>
            <div className="divide-y divide-slate-800/80">
              {report.results.map((entry) => {
                const cr = state.creatures.find((c) => c.id === entry.creatureId);
                if (!cr) return null;
                const owner = cr.sponsorId
                  ? state.tycoons.find((t) => t.id === cr.sponsorId)
                  : null;
                const isPlayerCr = cr.sponsorId === PLAYER_ID;

                return (
                  <div
                    key={cr.id}
                    className={`px-5 py-3.5 flex items-center justify-between gap-4 ${
                      entry.placement === 1 ? 'bg-amber-500/10' : isPlayerCr ? 'bg-sky-500/[0.06]' : ''
                    }`}
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <span
                        className={`font-mono-num text-lg font-bold w-6 ${
                          entry.placement === 1
                            ? 'text-amber-400'
                            : entry.placement <= 3
                            ? 'text-emerald-400'
                            : 'text-slate-500'
                        }`}
                      >
                        {entry.placement}º
                      </span>
                      <CreatureAvatar
                        speciesId={cr.speciesId}
                        stage={cr.stage}
                        branch={cr.branch}
                        size={44}
                      />
                      <div className="min-w-0">
                        <p className="font-semibold text-white truncate">
                          {cr.name}{' '}
                          <span className="text-xs font-normal text-slate-400">
                            · {SPECIES_CATALOG[cr.speciesId].name}
                          </span>
                        </p>
                        <p className="text-xs text-slate-400">
                          {owner ? (isPlayerCr ? 'Sua Equipe' : `Sponsor: ${owner.name}`) : 'Agente Livre'}
                          {entry.stumbles > 0 ? ` · ${entry.stumbles} tropeço(s)` : ' · Corrida limpa'}
                        </p>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <p className="font-mono-num text-sm font-semibold text-slate-100">
                        {entry.finishTimeSec.toFixed(2)}s
                      </p>
                      <p className="font-mono-num text-[11px] text-amber-400">
                        Odds {cr.odds.toFixed(1)}x
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Right Column: Financial Ledger, Evolution & Sabotage Report (5 cols) */}
          <aside className="lg:col-span-5 space-y-5">
            {/* Financial Ledger */}
            <div className="rounded-xl border border-slate-800 bg-[#141E33] p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-2xl font-bold text-white">Seu Extrato da Rodada</h2>
                <span
                  className={`font-mono-num text-base font-bold ${
                    report.playerNetDelta >= 0 ? 'text-emerald-400' : 'text-rose-400'
                  }`}
                >
                  {report.playerNetDelta >= 0 ? '+' : ''}CR$ {report.playerNetDelta.toLocaleString('pt-BR')}
                </span>
              </div>

              {report.playerLedger.length === 0 ? (
                <p className="text-xs text-slate-400">Nenhuma movimentação financeira nesta rodada.</p>
              ) : (
                <ul className="space-y-2 text-xs pt-2 border-t border-slate-800">
                  {report.playerLedger.map((item, idx) => (
                    <li key={idx} className="flex items-center justify-between gap-3">
                      <span className="text-slate-300">{item.label}</span>
                      <span
                        className={`font-mono-num font-semibold shrink-0 ${
                          item.kind === 'income'
                            ? 'text-emerald-400'
                            : item.kind === 'expense'
                            ? 'text-rose-400'
                            : 'text-slate-400'
                        }`}
                      >
                        {item.amount > 0 ? '+' : ''}CR$ {item.amount}
                      </span>
                    </li>
                  ))}
                </ul>
              )}

              {report.contractStatusNote && (
                <div className="pt-3 border-t border-slate-800 text-xs text-amber-300 flex items-start gap-2">
                  <Award className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{report.contractStatusNote}</span>
                </div>
              )}
            </div>

            {/* Ready to Evolve Notice */}
            {report.evolvedCreatureIds.length > 0 && (
              <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 flex items-center gap-3 text-xs text-amber-200">
                <Sparkles className="w-5 h-5 text-amber-400 shrink-0" />
                <span>
                  Criatura pronta para evoluir! Acesse a aba <strong>Estábulo</strong> na próxima rodada para ativar a evolução.
                </span>
              </div>
            )}

            {/* Sabotage & Steward Report */}
            {report.incidents.length > 0 && (
              <div className="rounded-xl border border-slate-800 bg-[#141E33] p-5 space-y-2.5">
                <div className="flex items-center gap-2">
                  <ShieldAlert className="w-4 h-4 text-rose-400" />
                  <h3 className="font-display text-xl font-bold text-white">Relatório dos Fiscais</h3>
                </div>
                <ul className="space-y-2 text-xs text-slate-300">
                  {report.incidents.map((inc, idx) => {
                    const opName =
                      OPERATIONS_CATALOG.find((o) => o.id === inc.operation)?.name ?? inc.operation;
                    return (
                      <li key={idx} className="leading-snug">
                        {inc.caughtByGuard ? (
                          <span className="text-emerald-300">
                            Segurança de <strong>{inc.targetCreatureName}</strong> flagrou{' '}
                            <strong>{inc.culpritName}</strong> ({opName}) — multa de CR$ {inc.fineAmount}.
                          </span>
                        ) : inc.caught ? (
                          <span className="text-rose-300">
                            Comissão multou <strong>{inc.culpritName}</strong> em CR$ {inc.fineAmount}{' '}
                            por {opName} em {inc.targetCreatureName}.
                          </span>
                        ) : (
                          <span className="text-slate-400">
                            Rumores de {opName} envolvendo {inc.targetCreatureName} (sem culpado formal).
                          </span>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}

            {/* Updated League Standings */}
            <div className="rounded-xl border border-slate-800 bg-[#141E33] p-5 space-y-2.5">
              <h3 className="font-display text-xl font-bold text-white">Classificação Geral</h3>
              <ol className="divide-y divide-slate-800/80 text-xs">
                {report.standingsAfter.map((st, idx) => {
                  const tyc = state.tycoons.find((t) => t.id === st.tycoonId);
                  if (!tyc) return null;
                  return (
                    <li key={tyc.id} className="py-2 flex items-center justify-between">
                      <span className={tyc.isHuman ? 'font-semibold text-amber-400' : 'text-slate-200'}>
                        {idx + 1}º {tyc.name}
                      </span>
                      <span className="font-mono-num font-bold text-slate-100">
                        CR$ {st.netWorth.toLocaleString('pt-BR')}
                      </span>
                    </li>
                  );
                })}
              </ol>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
