import { SeedRandom } from '../../seed/domain/seed.random';
import { PlaygroundGrid } from '../playground-grid.class';
import {
  FirstClickSafety,
  PlaygroundBase,
  PlaygroundGeneratorConfig,
} from './models/playground.model';
import { Playground } from './playground';

export class PlaygroundGenerator {
  public constructor(private readonly _seedGenerator: SeedRandom) {}

  public generatePlayground(config: PlaygroundGeneratorConfig): Playground {
    const { width, height } = config.dimensions;
    const totalCells = width * height;
    const clampedMines = Math.max(1, Math.min(config.mineCount, totalCells - 1));
    const normalizedConfig: PlaygroundGeneratorConfig = {
      ...config,
      mineCount: clampedMines,
    };

    const deterministicSeed = config.deterministicSeed ?? true;
    const shouldDeferPlacement = !deterministicSeed && config.firstClickSafety !== 'none';
    const numericSeed = this._seedGenerator.getSeed();
    const base = shouldDeferPlacement
      ? this.createEmptyBase(width, height)
      : this.generatePopulatedBase(width, height, clampedMines, config.firstClickSafety);

    const actualMines = shouldDeferPlacement ? clampedMines : this.countMines(base);
    const playground = new Playground(
      {
        dimensions: { width, height },
        seed: config.seed,
        numericSeed,
        totalMines: actualMines,
        totalSafeFields: totalCells - actualMines,
        firstClickSafety: config.firstClickSafety,
        deterministicSeed,
        enableChording: config.enableChording,
        limitFlags: config.limitFlags,
        presetId: config.presetId ?? 'custom',
      },
      new PlaygroundGrid(base),
      shouldDeferPlacement
        ? (safeX: number, safeY: number) =>
            this.generatePopulatedBase(
              width,
              height,
              clampedMines,
              normalizedConfig.firstClickSafety,
              safeX,
              safeY,
            )
        : undefined,
    );

    if (deterministicSeed && config.firstClickSafety !== 'none') {
      const startCell = this.pickStartingCell(base, width, height, config.firstClickSafety);
      if (startCell) {
        playground.revealInitialCell(`${startCell.x}-${startCell.y}`);
      }
    }

    return playground;
  }

  private pickStartingCell(
    base: PlaygroundBase,
    width: number,
    height: number,
    firstClickSafety: FirstClickSafety,
  ): { x: number; y: number } | null {
    const zeroCells: Array<{ x: number; y: number }> = [];
    let minValue = Number.POSITIVE_INFINITY;
    let bestSafeCells: Array<{ x: number; y: number }> = [];
    const allSafeCells: Array<{ x: number; y: number }> = [];

    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const cell = base[y][x];
        if (cell === 'mine') {
          continue;
        }
        const coord = { x, y };
        allSafeCells.push(coord);
        if (cell === 0) {
          zeroCells.push(coord);
        }
        if (cell < minValue) {
          minValue = cell;
          bestSafeCells = [coord];
        } else if (cell === minValue) {
          bestSafeCells.push(coord);
        }
      }
    }

    const pool =
      firstClickSafety === 'opening'
        ? zeroCells.length > 0
          ? zeroCells
          : bestSafeCells
        : allSafeCells;

    if (pool.length === 0) {
      return null;
    }
    return pool[this._seedGenerator.nextInt(pool.length)];
  }

  private createEmptyBase(width: number, height: number): PlaygroundBase {
    return Array.from({ length: height }, () => Array.from({ length: width }, () => 0));
  }

  private generatePopulatedBase(
    width: number,
    height: number,
    mineCount: number,
    firstClickSafety: FirstClickSafety,
    safeX?: number,
    safeY?: number,
  ): PlaygroundBase {
    const placeholder = this.createEmptyBase(width, height);
    const candidates: Array<{ x: number; y: number }> = [];
    const fallbackCandidates: Array<{ x: number; y: number }> = [];

    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        if (safeX !== undefined && safeY !== undefined) {
          const dx = Math.abs(x - safeX);
          const dy = Math.abs(y - safeY);
          if (dx === 0 && dy === 0) {
            continue;
          }
          if (firstClickSafety === 'opening' && dx <= 1 && dy <= 1) {
            fallbackCandidates.push({ x, y });
            continue;
          }
        }
        candidates.push({ x, y });
      }
    }

    // Fisher-Yates shuffle guarantees exact mine count while staying deterministic for the seed
    this.shuffle(candidates);
    if (candidates.length < mineCount) {
      this.shuffle(fallbackCandidates);
      candidates.push(...fallbackCandidates);
    }

    const minesToPlace = Math.min(mineCount, candidates.length);
    for (let i = 0; i < minesToPlace; i++) {
      const { x, y } = candidates[i];
      placeholder[y][x] = 'mine';
    }

    return this.fillBaseNeighbours(placeholder);
  }

  private shuffle<T>(items: T[]): void {
    for (let i = items.length - 1; i > 0; i--) {
      const j = this._seedGenerator.nextInt(i + 1);
      const tmp = items[i];
      items[i] = items[j];
      items[j] = tmp;
    }
  }

  private fillBaseNeighbours(placeholder: PlaygroundBase): PlaygroundBase {
    for (let y = 0; y < placeholder.length; y++) {
      for (let x = 0; x < placeholder[y].length; x++) {
        if (placeholder[y][x] === 0) {
          let mineCount = 0;
          for (let dy = -1; dy <= 1; dy++) {
            for (let dx = -1; dx <= 1; dx++) {
              if (dy === 0 && dx === 0) continue;
              const nx = x + dx;
              const ny = y + dy;
              if (nx >= 0 && nx < placeholder[y].length && ny >= 0 && ny < placeholder.length) {
                mineCount += placeholder[ny][nx] === 'mine' ? 1 : 0;
              }
            }
          }
          placeholder[y][x] = mineCount;
        }
      }
    }
    return placeholder;
  }

  private countMines(base: PlaygroundBase): number {
    return base.reduce((count, row) => count + row.filter((cell) => cell === 'mine').length, 0);
  }
}
