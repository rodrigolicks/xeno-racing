import { useState } from 'react';
import { Award, X } from 'lucide-react';
import { EVOLUTION_BRANCH_INFO, SPECIES_LIST } from '../game/data';
import { CareerArchive, EvolutionBranch } from '../game/types';
import { CreatureAvatar } from './CreatureAvatar';

const TROPHY_IMG = '/src/assets/images/galactic_cup_trophy_1796789607084.jpg';

interface BestiaryModalProps {
  archive: CareerArchive;
  onClose: () => void;
}

export function BestiaryModal({ archive, onClose }: BestiaryModalProps) {
  const [trophyErr, setTrophyErr] = useState(false);

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Bestiário e Troféus"
    >
      <div className="bg-[#141E33] border border-slate-700 rounded-xl max-w-4xl w-full max-h-[88vh] flex flex-col overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between">
          <div>
            <h2 className="font-display text-2xl font-bold text-white">Bestiário, Evoluções &amp; Troféus</h2>
            <p className="text-xs text-slate-400">
              Guia de espécies, ramos evolutivos do Estágio 3 e recordes da sua carreira
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-[#1C2942] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-8">
          {/* Career Trophy Summary */}
          <section className="flex flex-col sm:flex-row items-center gap-6 pb-6 border-b border-slate-800">
            <div className="w-24 h-24 rounded-xl overflow-hidden border border-slate-700 bg-[#0B1221] shrink-0 flex items-center justify-center">
              {!trophyErr ? (
                <img
                  src={TROPHY_IMG}
                  alt="Troféu da Copa Galáctica XenoDerby"
                  referrerPolicy="no-referrer"
                  onError={() => setTrophyErr(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <Award className="w-10 h-10 text-amber-400" />
              )}
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-6 flex-1 w-full">
              <div>
                <p className="text-xs text-slate-400">Copas da Liga</p>
                <p className="font-mono-num text-2xl font-bold text-amber-400">{archive.championshipsWon}</p>
              </div>
              <div>
                <p className="text-xs text-slate-400">Modos Rápidos</p>
                <p className="font-mono-num text-2xl font-bold text-emerald-400">{archive.quickWins}</p>
              </div>
              <div>
                <p className="text-xs text-slate-400">Melhor Patrimônio</p>
                <p className="font-mono-num text-2xl font-bold text-white">
                  CR$ {archive.bestNetWorth.toLocaleString('pt-BR')}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-400">Temporadas Jogadas</p>
                <p className="font-mono-num text-2xl font-bold text-sky-400">{archive.seasonsPlayed}</p>
              </div>
            </div>
          </section>

          {/* 3 Evolution Branches */}
          <section>
            <h3 className="font-display text-xl font-bold text-white mb-3">
              Ramos de Evolução do Estágio 3 (Ápice)
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {(['turbo', 'armored', 'spectral'] as EvolutionBranch[]).map((br) => {
                const info = EVOLUTION_BRANCH_INFO[br];
                return (
                  <div key={br} className="rounded-lg bg-[#0E1729] border border-slate-800 p-4 space-y-1.5">
                    <p className="font-display text-lg font-bold text-amber-400">{info.name}</p>
                    <p className="text-xs font-semibold text-slate-200">{info.title}</p>
                    <p className="text-xs text-slate-400 leading-relaxed">{info.bonusDesc}</p>
                  </div>
                );
              })}
            </div>
          </section>

          {/* 6 Species Reference */}
          <section>
            <h3 className="font-display text-xl font-bold text-white mb-3">Espécies da Liga</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {SPECIES_LIST.map((sp) => (
                <div
                  key={sp.id}
                  className="rounded-lg bg-[#0E1729] border border-slate-800 p-4 flex items-start gap-4"
                >
                  <CreatureAvatar speciesId={sp.id} stage={3} branch="turbo" size={62} />
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-baseline gap-2">
                      <h4 className="font-display text-lg font-bold text-white">{sp.name}</h4>
                      <span className="text-xs text-slate-400">· {sp.archetype}</span>
                    </div>
                    <p className="text-xs text-slate-300 leading-relaxed">{sp.description}</p>
                    <p className="text-xs text-emerald-400">
                      Passiva ({sp.passiveName}): {sp.passiveDescription}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      Estágios: {sp.stageNames.join(' → ')}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
