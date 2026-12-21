import { BehaviorSubject } from 'rxjs';
import { PlaygroundGrid } from '../playground-grid.class';
import { PlaygroundBase, PlaygroundGenerationMeta } from './models/playground.model';

export class Playground {
  private _grid: PlaygroundGrid;
  private _minesPlaced: boolean;
  private readonly _deferredBaseFactory?: (safeX: number, safeY: number) => PlaygroundBase;

  public readonly flagModeActive$ = new BehaviorSubject(false);
  public readonly hasWon = new BehaviorSubject(false);
  public readonly hasLost = new BehaviorSubject(false);
  public readonly started$ = new BehaviorSubject(false);
  public readonly flagsCount$ = new BehaviorSubject(0);
  public readonly remainingMines$: BehaviorSubject<number>;
  public readonly revealedSafeCount$ = new BehaviorSubject(0);
  public readonly explodedNodeId$ = new BehaviorSubject<string | null>(null);
  public readonly boardRevision$ = new BehaviorSubject(0);

  constructor(
    public readonly meta: PlaygroundGenerationMeta,
    grid: PlaygroundGrid,
    deferredBaseFactory?: (safeX: number, safeY: number) => PlaygroundBase,
  ) {
    this._grid = grid;
    this._deferredBaseFactory = deferredBaseFactory;
    this._minesPlaced = deferredBaseFactory === undefined;
    this.remainingMines$ = new BehaviorSubject(meta.totalMines);
  }

  public get grid(): PlaygroundGrid {
    return this._grid;
  }

  public fieldInteraction(index: string): void {
    if (this.hasWon.value || this.hasLost.value) {
      return;
    }
    if (this.flagModeActive$.value) {
      this.flagField(index);
    } else {
      this.unrevealField(index);
    }
  }

  public unrevealField(index: string): void {
    if (this.hasWon.value || this.hasLost.value) {
      return;
    }

    let node = this._grid.getGraph()?.getNodeById(index);
    if (!node || node.getIsFlagged()) {
      return;
    }

    if (!this._minesPlaced && this._deferredBaseFactory) {
      const flaggedIds = new Set(
        this._grid
          .getGraph()
          .nodes.filter((n) => n.getIsFlagged())
          .map((n) => n.id),
      );
      const populatedBase = this._deferredBaseFactory(node.position.x, node.position.y);
      this._grid = new PlaygroundGrid(populatedBase);
      this._minesPlaced = true;
      // Preserve flags placed before the first reveal click
      for (const flaggedId of flaggedIds) {
        if (flaggedId !== index) {
          this._grid.getGraph().getNodeById(flaggedId)?.toggleFlag();
        }
      }
      node = this._grid.getGraph().getNodeById(index);
      if (!node) return;
    }

    if (!this.started$.value) {
      this.started$.next(true);
    }

    if (node.getIsRevealed()) {
      if (this.meta.enableChording && node.type === 'field' && node.value > 0) {
        this.chordField(index);
      }
      return;
    }

    this.revealIterative(index);
    this.syncCounters();
  }

  public revealInitialCell(index: string): void {
    if (this.hasWon.value || this.hasLost.value || this.started$.value) {
      return;
    }

    const node = this._grid.getGraph()?.getNodeById(index);
    if (!node || node.type === 'mine' || node.getIsRevealed()) {
      return;
    }

    // Keep started$ false so the timer waits for the player's first interaction
    this.revealIterative(index);
    this.syncCounters();
  }

  public flagField(index: string): void {
    if (this.hasWon.value || this.hasLost.value) {
      return;
    }

    const node = this._grid.getGraph()?.getNodeById(index);
    if (!node || node.getIsRevealed()) {
      return;
    }

    const currentFlags = this.countFlags();
    if (!node.getIsFlagged() && this.meta.limitFlags && currentFlags >= this.meta.totalMines) {
      return;
    }

    node.toggleFlag();
    this.syncCounters();
  }

  public toggleFlagMode(): void {
    this.flagModeActive$.next(!this.flagModeActive$.value);
  }

  private chordField(index: string): void {
    const node = this._grid.getGraph().getNodeById(index);
    if (!node || node.type !== 'field' || !node.getIsRevealed() || node.value === 0) {
      return;
    }

    const neighbors = node.connections
      .map((connection) => this._grid.getGraph().getNodeById(connection.target_id))
      .filter((neighbor): neighbor is NonNullable<typeof neighbor> => neighbor !== undefined);

    const adjacentFlags = neighbors.filter((n) => n.getIsFlagged()).length;
    if (adjacentFlags !== node.value) {
      return;
    }

    for (const neighbor of neighbors) {
      if (!neighbor.getIsFlagged() && !neighbor.getIsRevealed()) {
        this.revealIterative(neighbor.id);
        if (this.hasLost.value) {
          break;
        }
      }
    }

    this.syncCounters();
  }

  private revealIterative(startId: string): void {
    const queue: string[] = [startId];
    const graph = this._grid.getGraph();

    while (queue.length > 0) {
      const currentId = queue.shift()!;
      const node = graph.getNodeById(currentId);
      if (!node || node.getIsRevealed() || node.getIsFlagged()) {
        continue;
      }

      node.reveal();

      if (node.type === 'mine') {
        this.explodedNodeId$.next(currentId);
        this.revealAllMines();
        this.hasLost.next(true);
        return;
      }

      if (node.value === 0) {
        for (const connection of node.connections) {
          const nextNode = graph.getNodeById(connection.target_id);
          if (
            nextNode &&
            !nextNode.getIsRevealed() &&
            !nextNode.getIsFlagged() &&
            nextNode.type !== 'mine'
          ) {
            queue.push(nextNode.id);
          }
        }
      }
    }

    if (this.checkWinCondition()) {
      this.autoFlagRemainingMines();
      this.hasWon.next(true);
    }
  }

  private revealAllMines(): void {
    for (const node of this._grid.getGraph().nodes) {
      if (node.type === 'mine' && !node.getIsFlagged()) {
        node.reveal();
      }
    }
  }

  private autoFlagRemainingMines(): void {
    for (const node of this._grid.getGraph().nodes) {
      if (node.type === 'mine' && !node.getIsFlagged()) {
        node.toggleFlag();
      }
    }
  }

  private countFlags(): number {
    return this._grid.getGraph()?.nodes.filter((n) => n.getIsFlagged()).length ?? 0;
  }

  private syncCounters(): void {
    const nodes = this._grid.getGraph()?.nodes ?? [];
    const flagsCount = nodes.filter((n) => n.getIsFlagged()).length;
    const revealedSafeCount = nodes.filter((n) => n.type === 'field' && n.getIsRevealed()).length;

    this.flagsCount$.next(flagsCount);
    this.remainingMines$.next(this.meta.totalMines - flagsCount);
    this.revealedSafeCount$.next(revealedSafeCount);
    this.boardRevision$.next(this.boardRevision$.value + 1);
  }

  private checkWinCondition(): boolean {
    const nodes = this._grid.getGraph()?.nodes ?? [];
    const revealedSafeCount = nodes.filter((n) => n.type === 'field' && n.getIsRevealed()).length;
    return revealedSafeCount === this.meta.totalSafeFields;
  }
}
