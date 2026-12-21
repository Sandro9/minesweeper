import { Injectable, signal } from '@angular/core';
import { DifficultyPresetId } from '../../../playground/domain/models/playground.model';

const STORAGE_KEY = 'minesweeper.stats.v1';

export interface PersistedStats {
  bestTimesMs: Partial<Record<Exclude<DifficultyPresetId, 'custom'>, number>>;
  gamesPlayed: number;
  gamesWon: number;
  endlessBestRevealed: number;
}

const DEFAULT_STATS: PersistedStats = {
  bestTimesMs: {},
  gamesPlayed: 0,
  gamesWon: 0,
  endlessBestRevealed: 0,
};

@Injectable({
  providedIn: 'root',
})
export class BestTimesService {
  private readonly _stats = signal<PersistedStats>(this.load());
  public readonly stats = this._stats.asReadonly();

  public recordRoundStarted(): void {
    const current = this._stats();
    this.update({ ...current, gamesPlayed: current.gamesPlayed + 1 });
  }

  public recordWin(presetId: DifficultyPresetId, timeMs: number): boolean {
    const current = this._stats();
    let isNewRecord = false;
    const nextBestTimes = { ...current.bestTimesMs };

    if (presetId !== 'custom' && timeMs >= 0) {
      const existing = nextBestTimes[presetId];
      if (existing === undefined || timeMs < existing) {
        nextBestTimes[presetId] = timeMs;
        isNewRecord = true;
      }
    }

    this.update({
      ...current,
      gamesWon: current.gamesWon + 1,
      bestTimesMs: nextBestTimes,
    });
    return isNewRecord;
  }

  public getBestTime(presetId: Exclude<DifficultyPresetId, 'custom'>): number | undefined {
    return this._stats().bestTimesMs[presetId];
  }

  public recordEndlessRevealed(count: number): void {
    const current = this._stats();
    if (count > current.endlessBestRevealed) {
      this.update({ ...current, endlessBestRevealed: count });
    }
  }

  public resetStats(): void {
    this.update({ ...DEFAULT_STATS, bestTimesMs: {} });
  }

  private update(next: PersistedStats): void {
    this._stats.set(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage errors
    }
  }

  private load(): PersistedStats {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return { ...DEFAULT_STATS, bestTimesMs: {} };
      const parsed = JSON.parse(raw) as Partial<PersistedStats>;
      return {
        bestTimesMs: parsed.bestTimesMs ?? {},
        gamesPlayed: typeof parsed.gamesPlayed === 'number' ? parsed.gamesPlayed : 0,
        gamesWon: typeof parsed.gamesWon === 'number' ? parsed.gamesWon : 0,
        endlessBestRevealed:
          typeof parsed.endlessBestRevealed === 'number' ? parsed.endlessBestRevealed : 0,
      };
    } catch {
      return { ...DEFAULT_STATS, bestTimesMs: {} };
    }
  }
}
