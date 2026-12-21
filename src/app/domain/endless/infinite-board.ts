import { SeedRandom } from '../seed/domain/seed.random';

export const CHUNK_SIZE = 16;
const MAX_FLOOD_CELLS = 600;

export interface InfiniteCell {
  readonly x: number;
  readonly y: number;
  readonly isMine: boolean;
  readonly value: number;
  isRevealed: boolean;
  isFlagged: boolean;
  isDetonated: boolean;
}

export interface InfiniteChunk {
  readonly cx: number;
  readonly cy: number;
  readonly key: string;
  readonly cells: InfiniteCell[];
  version: number;
}

export interface InfiniteBoardConfig {
  seed: string;
  densityPercent: number;
}

export class InfiniteBoard {
  public readonly seed: string;
  public readonly numericSeed: number;
  public readonly density: number;

  private readonly _chunks = new Map<string, InfiniteChunk>();

  public revealedCount = 0;
  public flagsCount = 0;
  public mistakesCount = 0;
  public hitMine = false;
  public lastDetonated: { x: number; y: number } | null = null;
  public flagMode = false;

  constructor(config: InfiniteBoardConfig) {
    this.seed = config.seed;
    this.numericSeed = new SeedRandom(config.seed).getSeed();
    this.density = Math.max(0.05, Math.min(0.35, config.densityPercent / 100));
  }

  public get loadedChunkCount(): number {
    return this._chunks.size;
  }

  public static chunkKey(cx: number, cy: number): string {
    return `${cx},${cy}`;
  }

  public static toChunkCoord(worldCoord: number): number {
    return Math.floor(worldCoord / CHUNK_SIZE);
  }

  public static toLocalCoord(worldCoord: number): number {
    return ((worldCoord % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE;
  }

  public isMineAt(x: number, y: number): boolean {
    // Keep the 3x3 starting area around (0, 0) permanently safe
    if (Math.abs(x) <= 1 && Math.abs(y) <= 1) {
      return false;
    }
    return this.hashCoord(x, y) < this.density;
  }

  public peekChunk(cx: number, cy: number): InfiniteChunk | undefined {
    return this._chunks.get(InfiniteBoard.chunkKey(cx, cy));
  }

  public getChunk(cx: number, cy: number): InfiniteChunk {
    const key = InfiniteBoard.chunkKey(cx, cy);
    const existing = this._chunks.get(key);
    if (existing) {
      return existing;
    }

    const cells: InfiniteCell[] = new Array(CHUNK_SIZE * CHUNK_SIZE);
    const baseX = cx * CHUNK_SIZE;
    const baseY = cy * CHUNK_SIZE;

    for (let ly = 0; ly < CHUNK_SIZE; ly++) {
      const wy = baseY + ly;
      for (let lx = 0; lx < CHUNK_SIZE; lx++) {
        const wx = baseX + lx;
        const isMine = this.isMineAt(wx, wy);
        const value = isMine ? 0 : this.countAdjacentMines(wx, wy);
        cells[ly * CHUNK_SIZE + lx] = {
          x: wx,
          y: wy,
          isMine,
          value,
          isRevealed: false,
          isFlagged: false,
          isDetonated: false,
        };
      }
    }

    const chunk: InfiniteChunk = { cx, cy, key, cells, version: 0 };
    this._chunks.set(key, chunk);
    return chunk;
  }

  public getCell(x: number, y: number): InfiniteCell {
    const cx = InfiniteBoard.toChunkCoord(x);
    const cy = InfiniteBoard.toChunkCoord(y);
    const lx = InfiniteBoard.toLocalCoord(x);
    const ly = InfiniteBoard.toLocalCoord(y);
    const chunk = this.getChunk(cx, cy);
    return chunk.cells[ly * CHUNK_SIZE + lx];
  }

  public getLoadedChunks(): InfiniteChunk[] {
    return Array.from(this._chunks.values());
  }

  public interact(x: number, y: number): boolean {
    if (this.flagMode) {
      return this.toggleFlag(x, y);
    }
    return this.reveal(x, y);
  }

  public toggleFlag(x: number, y: number): boolean {
    if (this.hitMine) return false;
    const cell = this.getCell(x, y);
    if (cell.isRevealed) return false;

    cell.isFlagged = !cell.isFlagged;
    this.flagsCount += cell.isFlagged ? 1 : -1;
    this.bumpChunk(x, y);
    return true;
  }

  public reveal(x: number, y: number): boolean {
    if (this.hitMine) return false;
    const cell = this.getCell(x, y);
    if (cell.isFlagged) return false;

    if (cell.isRevealed) {
      if (!cell.isMine && cell.value > 0) {
        return this.chord(x, y, cell.value);
      }
      return false;
    }

    return this.revealFlood(x, y);
  }

  public continueAfterMine(): void {
    this.hitMine = false;
  }

  public openStartArea(): void {
    this.revealFlood(0, 0);
  }

  private chord(x: number, y: number, expectedValue: number): boolean {
    let adjacentFlags = 0;
    const neighbors: InfiniteCell[] = [];

    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        if (dx === 0 && dy === 0) continue;
        const neighbor = this.getCell(x + dx, y + dy);
        if (neighbor.isFlagged || (neighbor.isMine && neighbor.isRevealed)) {
          adjacentFlags++;
        }
        neighbors.push(neighbor);
      }
    }

    if (adjacentFlags !== expectedValue) return false;

    let changed = false;
    for (const neighbor of neighbors) {
      if (!neighbor.isFlagged && !neighbor.isRevealed) {
        if (this.revealFlood(neighbor.x, neighbor.y)) {
          changed = true;
        }
        if (this.hitMine) break;
      }
    }
    return changed;
  }

  private revealFlood(startX: number, startY: number): boolean {
    const queue: Array<[number, number]> = [[startX, startY]];
    let processed = 0;
    let changed = false;

    while (queue.length > 0 && processed < MAX_FLOOD_CELLS) {
      const [cx, cy] = queue.shift()!;
      const cell = this.getCell(cx, cy);
      if (cell.isRevealed || cell.isFlagged) continue;

      cell.isRevealed = true;
      changed = true;
      this.bumpChunk(cx, cy);

      if (cell.isMine) {
        cell.isDetonated = true;
        this.hitMine = true;
        this.mistakesCount++;
        this.lastDetonated = { x: cx, y: cy };
        return true;
      }

      this.revealedCount++;
      processed++;

      if (cell.value === 0) {
        for (let dy = -1; dy <= 1; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            if (dx === 0 && dy === 0) continue;
            const next = this.getCell(cx + dx, cy + dy);
            if (!next.isRevealed && !next.isFlagged && !next.isMine) {
              queue.push([next.x, next.y]);
            }
          }
        }
      }
    }

    return changed;
  }

  private bumpChunk(x: number, y: number): void {
    const key = InfiniteBoard.chunkKey(
      InfiniteBoard.toChunkCoord(x),
      InfiniteBoard.toChunkCoord(y),
    );
    const chunk = this._chunks.get(key);
    if (chunk) {
      chunk.version++;
    }
  }

  private countAdjacentMines(x: number, y: number): number {
    let count = 0;
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        if (dx === 0 && dy === 0) continue;
        if (this.isMineAt(x + dx, y + dy)) {
          count++;
        }
      }
    }
    return count;
  }

  // Deterministic 32-bit coordinate hash (Murmur3-inspired finalizer)
  private hashCoord(x: number, y: number): number {
    let h = this.numericSeed | 0;
    h = Math.imul(h ^ (x | 0), 0x27d4eb2d);
    h = Math.imul(h ^ (y | 0), 0x165667b1);
    h ^= h >>> 15;
    h = Math.imul(h, 0x85ebca6b);
    h ^= h >>> 13;
    h = Math.imul(h, 0xc2b2ae35);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  }
}
