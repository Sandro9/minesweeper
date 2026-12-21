import { SeedRandom } from '../../seed/domain/seed.random';
import { PlaygroundGenerator } from './playground.generator';

describe('SeedRandom & PlaygroundGenerator', () => {
  it('produces distinct seeds for anagrams', () => {
    expect(new SeedRandom('ab').getSeed()).not.toEqual(new SeedRandom('ba').getSeed());
  });

  it('generates exact mine count deterministically for a seed', () => {
    const makeBoard = () =>
      new PlaygroundGenerator(new SeedRandom('test-seed-123')).generatePlayground({
        dimensions: { width: 12, height: 8 },
        mineCount: 15,
        seed: 'test-seed-123',
        firstClickSafety: 'none',
        enableChording: true,
        limitFlags: true,
      });

    const boardA = makeBoard();
    const boardB = makeBoard();
    const minesA = boardA.grid
      .getGraph()
      .nodes.filter((n) => n.type === 'mine')
      .map((n) => n.id);
    const minesB = boardB.grid
      .getGraph()
      .nodes.filter((n) => n.type === 'mine')
      .map((n) => n.id);

    expect(minesA.length).toBe(15);
    expect(minesA).toEqual(minesB);
  });

  it('produces identical mine positions for the same seed across safety modes when deterministicSeed is enabled', () => {
    const mineIdsFor = (firstClickSafety: 'opening' | 'safe' | 'none') => {
      const pg = new PlaygroundGenerator(new SeedRandom('fixed-seed-42')).generatePlayground({
        dimensions: { width: 10, height: 10 },
        mineCount: 18,
        seed: 'fixed-seed-42',
        firstClickSafety,
        deterministicSeed: true,
        enableChording: true,
        limitFlags: true,
      });
      return {
        pg,
        mines: pg.grid
          .getGraph()
          .nodes.filter((n) => n.type === 'mine')
          .map((n) => n.id),
      };
    };

    const none = mineIdsFor('none');
    const safe = mineIdsFor('safe');
    const opening = mineIdsFor('opening');

    expect(safe.mines).toEqual(none.mines);
    expect(opening.mines).toEqual(none.mines);
    expect(opening.mines.length).toBe(18);
    expect(opening.pg.revealedSafeCount$.value).toBeGreaterThan(0);
    expect(safe.pg.revealedSafeCount$.value).toBeGreaterThan(0);
    expect(opening.pg.started$.value).toBeFalse();
    expect(safe.pg.started$.value).toBeFalse();
    expect(opening.pg.meta.numericSeed).toBe(none.pg.meta.numericSeed);

    const revealedOpening = opening.pg.grid.getGraph().nodes.filter((n) => n.getIsRevealed());
    expect(revealedOpening.every((n) => n.type === 'field')).toBeTrue();
    expect(revealedOpening.some((n) => n.type === 'field' && n.value === 0)).toBeTrue();
  });

  it('keeps the 3x3 area around the first click safe when deterministicSeed is disabled', () => {
    const pg = new PlaygroundGenerator(new SeedRandom('opening-seed')).generatePlayground({
      dimensions: { width: 10, height: 10 },
      mineCount: 20,
      seed: 'opening-seed',
      firstClickSafety: 'opening',
      deterministicSeed: false,
      enableChording: true,
      limitFlags: true,
    });

    pg.unrevealField('4-4');
    const graph = pg.grid.getGraph();
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        expect(graph.getNodeById(`${4 + dx}-${4 + dy}`)?.type).toBe('field');
      }
    }
    expect(graph.nodes.filter((n) => n.type === 'mine').length).toBe(20);
    expect(pg.started$.value).toBeTrue();
  });

  it('falls back to the safest cell when opening mode has no zero-value cells', () => {
    const pg = new PlaygroundGenerator(new SeedRandom('dense-opening')).generatePlayground({
      dimensions: { width: 5, height: 5 },
      mineCount: 16,
      seed: 'dense-opening',
      firstClickSafety: 'opening',
      deterministicSeed: true,
      enableChording: true,
      limitFlags: true,
    });

    const revealed = pg.grid.getGraph().nodes.filter((n) => n.getIsRevealed());
    expect(revealed.length).toBeGreaterThan(0);
    expect(revealed.every((n) => n.type === 'field')).toBeTrue();
    expect(pg.started$.value).toBeFalse();
  });

  it('protects flagged fields from reveal and enforces flag limit without throwing', () => {
    const pg = new PlaygroundGenerator(new SeedRandom('flag-test')).generatePlayground({
      dimensions: { width: 5, height: 5 },
      mineCount: 2,
      seed: 'flag-test',
      firstClickSafety: 'none',
      enableChording: true,
      limitFlags: true,
    });

    pg.flagField('0-0');
    pg.unrevealField('0-0');
    expect(pg.grid.getGraph().getNodeById('0-0')?.getIsRevealed()).toBeFalse();

    pg.flagField('0-1');
    expect(() => pg.flagField('0-2')).not.toThrow();
    expect(pg.flagsCount$.value).toBe(2);
    expect(pg.remainingMines$.value).toBe(0);

    // Unflagging still works at the limit
    pg.flagField('0-1');
    expect(pg.flagsCount$.value).toBe(1);
    expect(pg.remainingMines$.value).toBe(1);
  });

  it('wins when all safe cells are revealed and auto-flags remaining mines', () => {
    const pg = new PlaygroundGenerator(new SeedRandom('win-test')).generatePlayground({
      dimensions: { width: 5, height: 5 },
      mineCount: 3,
      seed: 'win-test',
      firstClickSafety: 'none',
      enableChording: true,
      limitFlags: true,
    });

    const safeNodes = pg.grid.getGraph().nodes.filter((n) => n.type === 'field');
    for (const node of safeNodes) {
      if (!pg.hasWon.value) {
        pg.unrevealField(node.id);
      }
    }

    expect(pg.hasWon.value).toBeTrue();
    const unflaggedMines = pg.grid
      .getGraph()
      .nodes.filter((n) => n.type === 'mine' && !n.getIsFlagged());
    expect(unflaggedMines.length).toBe(0);
  });
});
