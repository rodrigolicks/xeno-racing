import { useState } from 'react';
import { BookOpen, Play, RotateCcw, Trophy, Volume2, VolumeX, Zap } from 'lucide-react';
import { SPECIES_LIST } from '../game/data';
import { CareerArchive, GameMode } from '../game/types';
import { CreatureAvatar } from './CreatureAvatar';
import { PWAInstallButton } from './PWAInstallButton';

const HERO_STADIUM_IMG = '/src/assets/images/space_stadium_hero_1796789606428.jpg';

interface TitleScreenProps {
  hasSavedGame: boolean;
  archive: CareerArchive;
  muted: boolean;
  onToggleMute: () => void;
  onStartNew: (mode: GameMode) => void;
  onContinue: () => void;
  onOpenBestiary: () => void;
}

export function TitleScreen({
  hasSavedGame,
  archive,
  muted,
  onToggleMute,
  onStartNew,
  onContinue,
  onOpenBestiary,
}: TitleScreenProps) {
  const [heroError, setHeroError] = useState(false);

  return (
    <div className="min-h-screen bg-[#0B1221] text-slate-100 flex flex-col">
      {/* Clean 3-Zone Top Bar */}
      <header className="max-w-[1200px] w-full mx-auto px-6 py-5 flex items-center justify-between gap-8 border-b border-slate-800/70">
        <span className="font-display text-2xl font-bold tracking-wide text-amber-400 whitespace-nowrap shrink-0">
          XenoDerby
        </span>

        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-300">
          <button
            type="button"
            onClick={onOpenBestiary}
            className="hover:text-white transition-colors whitespace-nowrap shrink-0"
          >
            Espécies &amp; Evolução
          </button>
          <button
            type="button"
            onClick={onOpenBestiary}
            className="hover:text-white transition-colors whitespace-nowrap shrink-0"
          >
            Troféus &amp; Recordes
          </button>
          <button
            type="button"
            onClick={onToggleMute}
            className="hover:text-white transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            {muted ? 'Som Desligado' : 'Som Ligado'}
          </button>
        </nav>

        <div className="shrink-0">
          <button
            type="button"
            onClick={() => onStartNew('season')}
            className="px-4 py-2 rounded-lg text-xs font-semibold bg-amber-500 text-slate-950 hover:bg-amber-400 transition-colors whitespace-nowrap shrink-0"
          >
            Nova Temporada
          </button>
        </div>
      </header>

      {/* Main Split Hero */}
      <main className="flex-1 max-w-[1200px] w-full mx-auto px-6 py-10 flex flex-col justify-center gap-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          {/* Left Copy & Action Column */}
          <div className="lg:col-span-6 flex flex-col justify-between gap-6">
            <div className="space-y-4">
              <p className="text-xs font-medium text-amber-400 tracking-wide">
                Liga Orbital de Criaturas · Apostas · Sponsor · Sabotagem
              </p>
              <h1 className="font-display text-5xl sm:text-6xl font-bold leading-[1.02] text-white">
                Treine azarões, feche contratos e domine a pista espacial.
              </h1>
              <p className="text-base text-slate-300 leading-relaxed max-w-xl">
                Patrocine até 2 criaturas de 6 espécies alienígenas, evolua seus atributos em segredo sem derrubar as odds públicas, negocie metas com patrocinadores e comande ordens táticas ao vivo contra 3 magnatas rivais.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row flex-wrap gap-3 pt-2">
              {hasSavedGame && (
                <button
                  type="button"
                  onClick={onContinue}
                  className="px-5 py-3 rounded-lg bg-emerald-500 text-slate-950 font-semibold text-sm flex items-center justify-center gap-2 hover:bg-emerald-400 transition-colors whitespace-nowrap shrink-0"
                >
                  <RotateCcw className="w-4 h-4" />
                  Continuar Temporada
                </button>
              )}

              <button
                type="button"
                onClick={() => onStartNew('season')}
                className="px-5 py-3 rounded-lg bg-amber-500 text-slate-950 font-semibold text-sm flex items-center justify-center gap-2 hover:bg-amber-400 transition-colors whitespace-nowrap shrink-0"
              >
                <Trophy className="w-4 h-4" />
                Temporada + Final (9 Rodadas)
              </button>

              <button
                type="button"
                onClick={() => onStartNew('quick')}
                className="px-5 py-3 rounded-lg bg-[#1C2942] text-slate-100 font-semibold text-sm flex items-center justify-center gap-2 hover:bg-[#26385A] transition-colors whitespace-nowrap shrink-0"
              >
                <Zap className="w-4 h-4 text-amber-400" />
                Modo Rápido (6 Rodadas)
              </button>

              <button
                type="button"
                onClick={onOpenBestiary}
                className="px-4 py-3 rounded-lg border border-slate-700 text-slate-200 font-medium text-sm flex items-center justify-center gap-2 hover:border-slate-500 hover:text-white transition-colors whitespace-nowrap shrink-0"
              >
                <BookOpen className="w-4 h-4" />
                Bestiário
              </button>

              <PWAInstallButton />
            </div>

            {/* Quiet Unboxed Career Stats */}
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-4 border-t border-slate-800/80 text-xs text-slate-400">
              <span>
                Títulos da Liga: <strong className="font-mono-num text-slate-100">{archive.championshipsWon}</strong>
              </span>
              <span aria-hidden="true">·</span>
              <span>
                Vitórias Rápidas: <strong className="font-mono-num text-slate-100">{archive.quickWins}</strong>
              </span>
              <span aria-hidden="true">·</span>
              <span>
                Melhor Patrimônio:{' '}
                <strong className="font-mono-num text-amber-400">
                  CR$ {archive.bestNetWorth.toLocaleString('pt-BR')}
                </strong>
              </span>
              <span aria-hidden="true">·</span>
              <span>
                Formas Descobertas:{' '}
                <strong className="font-mono-num text-sky-400">{archive.discoveredEvolutions.length}</strong>
              </span>
            </div>
          </div>

          {/* Right Key Art Stadium Showcase */}
          <div className="lg:col-span-6 rounded-xl overflow-hidden border border-slate-800 bg-[#141E33] relative min-h-[280px] flex flex-col justify-end">
            {!heroError ? (
              <img
                src={HERO_STADIUM_IMG}
                alt="Estádio orbital do XenoDerby com pista iluminada em âmbar sob planeta com anéis"
                referrerPolicy="no-referrer"
                onError={() => setHeroError(true)}
                className="w-full h-full object-cover lg:h-full absolute inset-0"
              />
            ) : (
              <div className="absolute inset-0 bg-gradient-to-br from-[#141E33] via-[#0B1221] to-[#1E293B]" />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-[#0B1221] via-[#0B1221]/35 to-transparent" />
            <div className="relative p-6 flex items-end justify-between gap-4">
              <div>
                <p className="font-display text-2xl font-bold text-white">6 Espécies · 3 Estágios · 3 Ramos Ápice</p>
                <p className="text-xs text-slate-300 mt-1">
                  Odds assimétricas inspiradas no clássico dos anos 2000 — espione, treine em segredo e surpreenda a banca.
                </p>
              </div>
              <Play className="w-5 h-5 text-amber-400 shrink-0 hidden sm:block" />
            </div>
          </div>
        </div>

        {/* Full-Width Roster Strip below Hero Split */}
        <section className="border-t border-slate-800/80 pt-8">
          <div className="flex items-baseline justify-between mb-4">
            <h2 className="font-display text-2xl font-bold text-white">Elenco de Espécies da Arena</h2>
            <span className="text-xs text-slate-400">Cada espécie possui passiva exclusiva e terreno favorito</span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
            {SPECIES_LIST.map((sp) => (
              <div
                key={sp.id}
                className="rounded-xl bg-[#141E33] border border-slate-800/80 p-4 flex flex-col items-center text-center gap-2"
              >
                <CreatureAvatar speciesId={sp.id} stage={2} branch={null} size={58} animate />
                <div>
                  <p className="font-display text-lg font-bold text-white leading-tight">{sp.name}</p>
                  <p className="text-xs text-slate-400">{sp.archetype}</p>
                </div>
                <p className="text-[11px] text-amber-300/90 leading-snug">{sp.passiveName}</p>
              </div>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
