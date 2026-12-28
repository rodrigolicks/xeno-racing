import { useCallback, useEffect, useState } from 'react';
import { BestiaryModal } from './components/BestiaryModal';
import { LiveRaceCanvas } from './components/LiveRaceCanvas';
import { PreRaceHub } from './components/PreRaceHub';
import { RoundSummary } from './components/RoundSummary';
import { OfflineIndicator } from './components/OfflineIndicator';
import { TitleScreen } from './components/TitleScreen';
import {
  advanceToNextRound,
  clearPlayerBet,
  createNewGame,
  evolveCreature,
  executePlayerOperation,
  placePlayerBet,
  prepareRaceAndRunAi,
  recoverCreature,
  releaseCreature,
  repayLoan,
  settleRound,
  signSponsorContract,
  sponsorCreature,
  takeLoan,
  trainCreature,
} from './game/engine';
import { soundEngine } from './game/sound';
import {
  clearActiveGame,
  loadActiveGame,
  loadCareerArchive,
  saveActiveGame,
  saveCareerArchive,
} from './game/storage';
import {
  CareerArchive,
  EvolutionBranch,
  GameMode,
  GameState,
  HubTab,
  OperationType,
  RaceFinishEntry,
  StatKey,
} from './game/types';

export default function App() {
  const [savedGame, setSavedGame] = useState<GameState | null>(() => loadActiveGame());
  const [game, setGame] = useState<GameState | null>(null);
  const [archive, setArchive] = useState<CareerArchive>(() => loadCareerArchive());
  const [activeTab, setActiveTab] = useState<HubTab>('track');
  const [showBestiary, setShowBestiary] = useState(false);
  const [muted, setMuted] = useState(() => soundEngine.isMuted());
  const [feedbackBanner, setFeedbackBanner] = useState<{
    text: string;
    tone: 'info' | 'success' | 'danger';
  } | null>(null);

  // Auto-save active season whenever game state updates outside title menu
  useEffect(() => {
    if (!game) return;
    if (game.phase === 'SEASON_FINALE') {
      clearActiveGame();
      setSavedGame(null);
    } else if (game.phase === 'PRE_RACE_HUB' || game.phase === 'ROUND_SUMMARY') {
      saveActiveGame(game);
      setSavedGame(game);
    }
  }, [game]);

  const showToast = (text: string, tone: 'info' | 'success' | 'danger' = 'info') => {
    setFeedbackBanner({ text, tone });
  };

  const handleToggleMute = () => {
    const nextMuted = soundEngine.toggleMute();
    setMuted(nextMuted);
  };

  const handleStartNew = (mode: GameMode) => {
    soundEngine.playClick();
    const fresh = createNewGame(mode);
    setGame(fresh);
    setActiveTab('track');
    setFeedbackBanner(null);
  };

  const handleContinue = () => {
    if (!savedGame) return;
    soundEngine.playClick();
    setGame(savedGame);
    setActiveTab('track');
    setFeedbackBanner(null);
  };

  const handlePlaceBet = (creatureId: string, amount: number) => {
    if (!game) return;
    soundEngine.playCoin();
    setGame(placePlayerBet(game, creatureId, amount));
  };

  const handleClearBet = (creatureId: string) => {
    if (!game) return;
    soundEngine.playClick();
    setGame(clearPlayerBet(game, creatureId));
  };

  const handleSponsorCreature = (creatureId: string) => {
    if (!game) return;
    soundEngine.playCoin();
    const next = sponsorCreature(game, creatureId);
    setGame(next);
    const cr = next.creatures.find((c) => c.id === creatureId);
    if (cr) {
      showToast(`${cr.name} agora faz parte do seu Estábulo! Todos os stats foram revelados.`, 'success');
    }
  };

  const handleReleaseCreature = (creatureId: string) => {
    if (!game) return;
    soundEngine.playClick();
    const cr = game.creatures.find((c) => c.id === creatureId);
    setGame(releaseCreature(game, creatureId));
    if (cr) {
      showToast(`Contrato de ${cr.name} encerrado com reembolso parcial.`, 'info');
    }
  };

  const handleTrainCreature = (creatureId: string, stat: StatKey) => {
    if (!game) return;
    soundEngine.playTrain();
    setGame(trainCreature(game, creatureId, stat));
    showToast('Treino concluído em segredo! As odds públicas permaneceram estáveis.', 'success');
  };

  const handleRecoverCreature = (creatureId: string) => {
    if (!game) return;
    soundEngine.playTrain();
    setGame(recoverCreature(game, creatureId));
    showToast('Spa Orbital concluído: fadiga reduzida e Foco aprimorado.', 'success');
  };

  const handleEvolveCreature = (creatureId: string, branch?: EvolutionBranch) => {
    if (!game) return;
    soundEngine.playEvolve();
    const next = evolveCreature(game, creatureId, branch);
    setGame(next);
    const cr = next.creatures.find((c) => c.id === creatureId);
    if (cr) {
      showToast(`${cr.name} evoluiu para o Estágio ${cr.stage}!`, 'success');
    }
  };

  const handleSignContract = (brandId: string) => {
    if (!game) return;
    soundEngine.playCoin();
    setGame(signSponsorContract(game, brandId));
    showToast('Novo contrato de marca patrocinadora assinado!', 'success');
  };

  const handleTakeLoan = () => {
    if (!game) return;
    soundEngine.playCoin();
    setGame(takeLoan(game));
    showToast('Empréstimo de CR$ 500 creditado no seu caixa.', 'info');
  };

  const handleRepayLoan = () => {
    if (!game) return;
    soundEngine.playClick();
    setGame(repayLoan(game));
    showToast('Parcela do empréstimo quitada.', 'success');
  };

  const handleExecuteOperation = (opType: OperationType, targetCreatureId: string) => {
    if (!game) return;
    const result = executePlayerOperation(game, opType, targetCreatureId);
    if (result.caught) {
      soundEngine.playSabotage();
    } else {
      soundEngine.playClick();
    }
    setGame(result.state);
    showToast(result.message, result.caught ? 'danger' : 'success');
  };

  const handleStartRace = () => {
    if (!game) return;
    soundEngine.playClick();
    setFeedbackBanner(null);
    setGame(prepareRaceAndRunAi(game));
  };

  const handleRaceFinished = useCallback(
    (results: RaceFinishEntry[]) => {
      setGame((prev) => {
        if (!prev) return prev;
        const { nextState, updatedArchive } = settleRound(prev, results, archive);
        setArchive(updatedArchive);
        saveCareerArchive(updatedArchive);
        return nextState;
      });
    },
    [archive]
  );

  const handleAdvanceRound = () => {
    if (!game) return;
    soundEngine.playClick();
    const { nextState, updatedArchive } = advanceToNextRound(game, archive);
    setArchive(updatedArchive);
    saveCareerArchive(updatedArchive);
    setGame(nextState);
    setActiveTab('track');
    setFeedbackBanner(null);
  };

  return (
    <>
      {!game && (
        <TitleScreen
          hasSavedGame={Boolean(savedGame)}
          archive={archive}
          muted={muted}
          onToggleMute={handleToggleMute}
          onStartNew={handleStartNew}
          onContinue={handleContinue}
          onOpenBestiary={() => setShowBestiary(true)}
        />
      )}

      {game && game.phase === 'PRE_RACE_HUB' && (
        <PreRaceHub
          state={game}
          activeTab={activeTab}
          muted={muted}
          feedbackBanner={feedbackBanner}
          onSelectTab={setActiveTab}
          onToggleMute={handleToggleMute}
          onOpenBestiary={() => setShowBestiary(true)}
          onReturnTitle={() => setGame(null)}
          onPlaceBet={handlePlaceBet}
          onClearBet={handleClearBet}
          onSponsorCreature={handleSponsorCreature}
          onReleaseCreature={handleReleaseCreature}
          onTrainCreature={handleTrainCreature}
          onRecoverCreature={handleRecoverCreature}
          onEvolveCreature={handleEvolveCreature}
          onSignContract={handleSignContract}
          onTakeLoan={handleTakeLoan}
          onRepayLoan={handleRepayLoan}
          onExecuteOperation={handleExecuteOperation}
          onStartRace={handleStartRace}
        />
      )}

      {game && game.phase === 'RACING_LIVE' && (
        <LiveRaceCanvas
          state={game}
          muted={muted}
          onToggleMute={handleToggleMute}
          onRaceFinished={handleRaceFinished}
        />
      )}

      {game && (game.phase === 'ROUND_SUMMARY' || game.phase === 'SEASON_FINALE') && (
        <RoundSummary
          state={game}
          onAdvance={handleAdvanceRound}
          onPlayAgain={() => handleStartNew(game.mode)}
          onReturnMenu={() => setGame(null)}
        />
      )}

      {showBestiary && (
        <BestiaryModal archive={archive} onClose={() => setShowBestiary(false)} />
      )}

      <OfflineIndicator />
    </>
  );
}
