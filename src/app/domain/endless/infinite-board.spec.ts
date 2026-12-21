import { CHUNK_SIZE, InfiniteBoard } from './infinite-board';

describe('InfiniteBoard', () => {
  it('deterministically maps negative and positive world coordinates to chunks and mine states', () => {
    const a = new InfiniteBoard({ seed: 'endless-seed', densityPercent: 16 });
    const b = new InfiniteBoard({ seed: 'endless-seed', densityPercent: 16 });

    expect(InfiniteBoard.toChunkCoord(-1)).toBe(-1);
    expect(InfiniteBoard.toLocalCoord(-1)).toBe(CHUNK_SIZE - 1);

    for (let y = -12; y <= 12; y++) {
      for (let x = -12; x <= 12; x++) {
        expect(a.isMineAt(x, y)).toBe(b.isMineAt(x, y));
      }
    }
  });

  it('keeps the 3x3 starting area around (0, 0) permanently safe and loads chunks lazily', () => {
    const board = new InfiniteBoard({ seed: 'safe-origin', densityPercent: 30 });
    expect(board.loadedChunkCount).toBe(0);

    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        expect(board.isMineAt(dx, dy)).toBeFalse();
      }
    }

    board.openStartArea();
    expect(board.revealedCount).toBeGreaterThan(0);
    expect(board.loadedChunkCount).toBeGreaterThan(0);
    expect(board.hitMine).toBeFalse();
  });

  it('allows flagging cells and handles mines with continueAfterMine', () => {
    const board = new InfiniteBoard({ seed: 'mine-hit-test', densityPercent: 25 });
    expect(board.toggleFlag(5, 5)).toBeTrue();
    expect(board.flagsCount).toBe(1);
    expect(board.reveal(5, 5)).toBeFalse();
    expect(board.toggleFlag(5, 5)).toBeTrue();
    expect(board.flagsCount).toBe(0);

    // Find a nearby mine outside origin
    let minePos: [number, number] | null = null;
    for (let y = 2; y < 25 && !minePos; y++) {
      for (let x = 2; x < 25 && !minePos; x++) {
        if (board.isMineAt(x, y)) minePos = [x, y];
      }
    }
    expect(minePos).not.toBeNull();
    board.reveal(minePos![0], minePos![1]);
    expect(board.hitMine).toBeTrue();
    expect(board.mistakesCount).toBe(1);

    board.continueAfterMine();
    expect(board.hitMine).toBeFalse();
  });

  it('peeks chunks without allocating untouched ones', () => {
    const board = new InfiniteBoard({ seed: 'peek-test', densityPercent: 16 });
    expect(board.peekChunk(5, 5)).toBeUndefined();
    expect(board.loadedChunkCount).toBe(0);

    const loaded = board.getChunk(5, 5);
    expect(board.peekChunk(5, 5)).toBe(loaded);
    expect(board.loadedChunkCount).toBe(1);
  });
});
