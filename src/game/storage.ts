import { CareerArchive, GameState } from './types';

const SAVE_KEY = 'quibble_grand_prix_save_v1';
const ARCHIVE_KEY = 'quibble_grand_prix_archive_v1';

const DEFAULT_ARCHIVE: CareerArchive = {
  seasonsPlayed: 0,
  championshipsWon: 0,
  quickWins: 0,
  bestNetWorth: 0,
  discoveredEvolutions: [],
  trackRecords: {},
};

export function saveActiveGame(state: GameState): void {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(state));
  } catch {
    // ignore quota errors
  }
}

export function loadActiveGame(): GameState | null {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as GameState;
    if (!parsed || !Array.isArray(parsed.creatures) || !Array.isArray(parsed.tycoons)) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function clearActiveGame(): void {
  try {
    localStorage.removeItem(SAVE_KEY);
  } catch {
    // ignore
  }
}

export function loadCareerArchive(): CareerArchive {
  try {
    const raw = localStorage.getItem(ARCHIVE_KEY);
    if (!raw) return { ...DEFAULT_ARCHIVE };
    const parsed = JSON.parse(raw) as Partial<CareerArchive>;
    return {
      ...DEFAULT_ARCHIVE,
      ...parsed,
      discoveredEvolutions: Array.isArray(parsed.discoveredEvolutions)
        ? parsed.discoveredEvolutions
        : [],
      trackRecords: parsed.trackRecords ?? {},
    };
  } catch {
    return { ...DEFAULT_ARCHIVE };
  }
}

export function saveCareerArchive(archive: CareerArchive): void {
  try {
    localStorage.setItem(ARCHIVE_KEY, JSON.stringify(archive));
  } catch {
    // ignore
  }
}
