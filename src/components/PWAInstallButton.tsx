import { useState } from 'react';
import { Download, Share, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  compact?: boolean;
}

export function PWAInstallButton({ compact = false }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        title="Instalar XenoDerby no dispositivo"
        className={
          compact
            ? 'p-1.5 rounded-md text-amber-400 hover:text-amber-300 hover:bg-[#1C2942] transition-colors inline-flex items-center gap-1'
            : 'px-4 py-3 rounded-lg border border-amber-500/50 bg-amber-500/10 text-amber-300 font-semibold text-sm flex items-center justify-center gap-2 hover:bg-amber-500/20 transition-colors whitespace-nowrap shrink-0'
        }
      >
        <Download className="w-4 h-4 shrink-0" />
        {!compact && <span>Instalar App</span>}
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          title="Instalar no iPhone ou iPad"
          className={
            compact
              ? 'p-1.5 rounded-md text-amber-400 hover:text-amber-300 hover:bg-[#1C2942] transition-colors inline-flex items-center gap-1'
              : 'px-4 py-3 rounded-lg border border-amber-500/50 bg-amber-500/10 text-amber-300 font-semibold text-sm flex items-center justify-center gap-2 hover:bg-amber-500/20 transition-colors whitespace-nowrap shrink-0'
          }
        >
          <Download className="w-4 h-4 shrink-0" />
          {!compact && <span>Instalar no iOS</span>}
        </button>

        {showIOSGuide && (
          <div
            className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            aria-label="Como instalar o XenoDerby no iOS"
          >
            <div className="w-full max-w-sm rounded-xl border border-slate-700 bg-[#141E33] p-6 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="font-display text-2xl font-bold text-white">
                    Instalar no iPhone / iPad
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Adicione o XenoDerby à sua tela de início
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="Fechar"
                  className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-[#1C2942]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <ol className="space-y-3 text-sm text-slate-200">
                <li className="flex items-start gap-2.5">
                  <span className="font-mono-num text-xs font-bold text-amber-400 mt-0.5">1.</span>
                  <span>
                    Toque no botão <Share className="inline w-4 h-4 text-sky-400 mx-0.5 -mt-0.5" />{' '}
                    <strong>Compartilhar</strong> na barra do Safari.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="font-mono-num text-xs font-bold text-amber-400 mt-0.5">2.</span>
                  <span>
                    Role para baixo e toque em <strong>Adicionar à Tela de Início</strong>.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="font-mono-num text-xs font-bold text-amber-400 mt-0.5">3.</span>
                  <span>
                    Confirme em <strong>Adicionar</strong> para abrir em tela cheia e jogar offline.
                  </span>
                </li>
              </ol>

              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="w-full py-2.5 rounded-lg bg-amber-500 text-slate-950 font-semibold text-sm hover:bg-amber-400 transition-colors"
              >
                Entendi
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
}
