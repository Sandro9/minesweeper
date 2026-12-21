import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { of, switchMap } from 'rxjs';
import { Playground } from '../../../playground/domain/playground';
import { RangePipe } from '../../../range/range.pipe';

@Component({
  selector: 'app-domrenderer',
  imports: [RangePipe],
  templateUrl: './DOMRenderer.component.html',
  styleUrl: './DOMRenderer.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DOMRendererComponent {
  public readonly playground = input.required<Playground>();

  public readonly width = computed(() => this.playground().meta.dimensions.width);
  public readonly height = computed(() => this.playground().meta.dimensions.height);

  private readonly _revision = toSignal(
    toObservable(this.playground).pipe(switchMap((pg) => (pg ? pg.boardRevision$ : of(0)))),
    { initialValue: 0 },
  );

  private readonly _explodedId = toSignal(
    toObservable(this.playground).pipe(switchMap((pg) => (pg ? pg.explodedNodeId$ : of(null)))),
    { initialValue: null },
  );

  public readonly hasLost = toSignal(
    toObservable(this.playground).pipe(switchMap((pg) => (pg ? pg.hasLost : of(false)))),
    { initialValue: false },
  );

  public readonly hasWon = toSignal(
    toObservable(this.playground).pipe(switchMap((pg) => (pg ? pg.hasWon : of(false)))),
    { initialValue: false },
  );

  public readonly isFlagMode = toSignal(
    toObservable(this.playground).pipe(switchMap((pg) => (pg ? pg.flagModeActive$ : of(false)))),
    { initialValue: false },
  );

  public readonly cellSizeClass = computed(() => {
    const w = this.width();
    if (w <= 10) return 'w-10 h-10 sm:w-11 sm:h-11 text-xl';
    if (w <= 16) return 'w-8 h-8 sm:w-9 sm:h-9 text-base sm:text-lg';
    if (w <= 22) return 'w-7 h-7 sm:w-8 sm:h-8 text-sm sm:text-base';
    return 'w-6 h-6 sm:w-7 sm:h-7 text-xs sm:text-sm';
  });

  public getNodeInformation(index: string) {
    // Establish reactive dependency so OnPush re-renders on every board mutation
    this._revision();
    const graph = this.playground().grid.getGraph();
    const node = graph?.getNodeById(index);
    if (!node) return null;

    const isMine = node.type === 'mine';
    const isFlagged = node.getIsFlagged();
    const isRevealed = node.getIsRevealed();
    const exploded = this._explodedId() === index;
    const isWrongFlag = this.hasLost() && isFlagged && !isMine;

    return {
      isRevealed,
      isFlagged,
      isMine,
      exploded,
      isWrongFlag,
      value: node.type === 'field' ? node.value : 0,
    };
  }

  public getCellClasses(info: {
    isRevealed: boolean;
    isFlagged: boolean;
    isMine: boolean;
    exploded: boolean;
    isWrongFlag: boolean;
    value: number;
  }): string {
    if (!info.isRevealed) {
      if (info.isWrongFlag) {
        return 'bg-rose-950/90 border border-rose-500/60';
      }
      if (info.isFlagged) {
        return 'tile-hidden tile-flagged';
      }
      return this.isFlagMode() ? 'tile-hidden tile-flag-cursor' : 'tile-hidden';
    }

    if (info.isMine) {
      return info.exploded
        ? 'bg-rose-600 border border-rose-300/70 shadow-inner'
        : 'bg-surface-elevated/90 border border-rose-500/40';
    }

    const color = info.value > 0 && info.value <= 8 ? `tile-num-${info.value}` : '';
    const chordReady = info.value > 0 && this.playground().meta.enableChording ? 'tile-chord' : '';
    return `tile-revealed ${color} ${chordReady}`;
  }

  public onLeftClick(index: string): void {
    this.playground().fieldInteraction(index);
  }

  public onRightClick(event: MouseEvent, index: string): void {
    event.preventDefault();
    this.playground().flagField(index);
  }
}
