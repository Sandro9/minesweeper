import {
  ChangeDetectionStrategy,
  Component,
  HostListener,
  ViewChild,
  computed,
  inject,
  signal,
} from '@angular/core';
import { CHUNK_SIZE, InfiniteBoard } from '../../domain/endless/infinite-board';
import {
  EndlessControlsComponent,
  EndlessHudComponent,
  EndlessMineBannerComponent,
  EndlessViewportComponent,
} from '../../domain/endless/ui';
import { BestTimesService } from '../../domain/game/domain/services/best-times.service';
import { generateSeed } from '../../domain/seed/domain/seed.generator';

const CELL_PX = 34;
const CHUNK_PX = CHUNK_SIZE * CELL_PX;
const MIN_ZOOM = 0.2;
const MAX_ZOOM = 2.4;
const DRAG_THRESHOLD_PX = 6;

@Component({
  selector: 'app-endless',
  imports: [
    EndlessHudComponent,
    EndlessControlsComponent,
    EndlessMineBannerComponent,
    EndlessViewportComponent,
  ],
  templateUrl: './endless.component.html',
  styleUrl: './endless.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EndlessComponent {
  private readonly _bestTimes = inject(BestTimesService);

  @ViewChild(EndlessViewportComponent)
  private readonly _viewport?: EndlessViewportComponent;

  public readonly chunkSize = CHUNK_SIZE;
  public readonly cellPx = CELL_PX;
  public readonly chunkPx = CHUNK_PX;
  public readonly densityOptions: readonly number[] = [12, 16, 20];

  public readonly seed = signal(generateSeed(10));
  public readonly densityPercent = signal(16);
  public readonly showChunkBorders = signal(false);
  public readonly seedCopied = signal(false);

  public readonly panX = signal(0);
  public readonly panY = signal(0);
  public readonly zoom = signal(1);
  public readonly isDragging = signal(false);

  private readonly _viewportWidth = signal(960);
  private readonly _viewportHeight = signal(560);
  public readonly revision = signal(0);

  public readonly board = signal<InfiniteBoard>(
    this.createBoard(this.seed(), this.densityPercent()),
  );
  private _initialized = false;
  private _pointerDown = false;
  private _didDrag = false;
  private _dragStartX = 0;
  private _dragStartY = 0;
  private _panStartX = 0;
  private _panStartY = 0;

  public readonly bestRevealed = computed(() => this._bestTimes.stats().endlessBestRevealed);
  public readonly zoomPercent = computed(() => Math.round(this.zoom() * 100));

  public readonly revealedCount = computed(() => {
    this.revision();
    return this.board().revealedCount;
  });

  public readonly flagsCount = computed(() => {
    this.revision();
    return this.board().flagsCount;
  });

  public readonly mistakesCount = computed(() => {
    this.revision();
    return this.board().mistakesCount;
  });

  public readonly loadedChunkCount = computed(() => {
    this.revision();
    return this.board().loadedChunkCount;
  });

  public readonly hitMine = computed(() => {
    this.revision();
    return this.board().hitMine;
  });

  public readonly flagMode = computed(() => {
    this.revision();
    return this.board().flagMode;
  });

  public readonly centerCoords = computed(() => {
    const z = this.zoom();
    return {
      x: Math.floor((this._viewportWidth() / 2 - this.panX()) / (CELL_PX * z)),
      y: Math.floor((this._viewportHeight() / 2 - this.panY()) / (CELL_PX * z)),
    };
  });

  @HostListener('window:resize')
  public onResize(): void {
    this._viewport?.emitSize();
  }

  @HostListener('window:keydown', ['$event'])
  public onKeyDown(event: KeyboardEvent): void {
    if (
      event.target instanceof HTMLInputElement ||
      event.target instanceof HTMLTextAreaElement ||
      event.target instanceof HTMLSelectElement
    ) {
      return;
    }
    const key = event.key.toLowerCase();
    if (key === 'f') {
      this.toggleFlagMode();
    } else if (key === '+' || key === '=') {
      this.zoomBy(1.18);
    } else if (key === '-') {
      this.zoomBy(0.84);
    } else if (key === '0') {
      this.centerOnOrigin();
    } else if (key === 'r') {
      this.restartSameSeed();
    } else if (key === 'n') {
      this.startNewWorld();
    }
  }

  public onViewportResized(size: { width: number; height: number }): void {
    this._viewportWidth.set(size.width);
    this._viewportHeight.set(size.height);
    if (!this._initialized) {
      this._initialized = true;
      this.centerOnOrigin();
      this.board().openStartArea();
      this.syncAfterAction();
    }
  }

  public onPointerDown(event: PointerEvent): void {
    if (event.button === 2) return;
    this._pointerDown = true;
    this._didDrag = false;
    this._dragStartX = event.clientX;
    this._dragStartY = event.clientY;
    this._panStartX = this.panX();
    this._panStartY = this.panY();
  }

  public onPointerMove(event: PointerEvent): void {
    if (!this._pointerDown) return;
    const dx = event.clientX - this._dragStartX;
    const dy = event.clientY - this._dragStartY;
    if (!this._didDrag && Math.hypot(dx, dy) > DRAG_THRESHOLD_PX) {
      this._didDrag = true;
      this.isDragging.set(true);
    }
    if (this._didDrag) {
      this.panX.set(this._panStartX + dx);
      this.panY.set(this._panStartY + dy);
    }
  }

  public onPointerUp(): void {
    this._pointerDown = false;
    this.isDragging.set(false);
  }

  public onWheel(payload: { event: WheelEvent; cursorX: number; cursorY: number }): void {
    const factor = payload.event.deltaY < 0 ? 1.12 : 0.89;
    this.zoomAt(payload.cursorX, payload.cursorY, factor);
  }

  public zoomBy(factor: number): void {
    this.zoomAt(this._viewportWidth() / 2, this._viewportHeight() / 2, factor);
  }

  public centerOnOrigin(): void {
    const z = this.zoom();
    this.panX.set(Math.round(this._viewportWidth() / 2 - (CELL_PX * z) / 2));
    this.panY.set(Math.round(this._viewportHeight() / 2 - (CELL_PX * z) / 2));
  }

  public onCellClick(cell: { x: number; y: number }): void {
    if (this._didDrag) {
      this._didDrag = false;
      return;
    }
    if (this.board().interact(cell.x, cell.y)) {
      this.syncAfterAction();
    }
  }

  public onCellRightClick(cell: { x: number; y: number }): void {
    if (this.board().toggleFlag(cell.x, cell.y)) {
      this.syncAfterAction();
    }
  }

  public toggleFlagMode(): void {
    const board = this.board();
    board.flagMode = !board.flagMode;
    this.revision.update((v) => v + 1);
  }

  public toggleChunkBorders(): void {
    this.showChunkBorders.update((v) => !v);
  }

  public continueAfterMine(): void {
    this.board().continueAfterMine();
    this.revision.update((v) => v + 1);
  }

  public setDensity(percent: number): void {
    if (this.densityPercent() === percent) return;
    this.densityPercent.set(percent);
    this.restartSameSeed();
  }

  public restartSameSeed(): void {
    const nextBoard = this.createBoard(this.seed(), this.densityPercent());
    nextBoard.openStartArea();
    this.board.set(nextBoard);
    this.centerOnOrigin();
    this.syncAfterAction();
  }

  public startNewWorld(): void {
    this.seed.set(generateSeed(10));
    this.seedCopied.set(false);
    this.restartSameSeed();
  }

  public async copySeed(): Promise<void> {
    try {
      await navigator.clipboard.writeText(this.seed());
      this.seedCopied.set(true);
      setTimeout(() => this.seedCopied.set(false), 1800);
    } catch {
      // Ignore clipboard failures
    }
  }

  private zoomAt(screenX: number, screenY: number, factor: number): void {
    const oldZoom = this.zoom();
    const nextZoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, oldZoom * factor));
    if (nextZoom === oldZoom) return;

    const worldX = (screenX - this.panX()) / oldZoom;
    const worldY = (screenY - this.panY()) / oldZoom;
    this.zoom.set(nextZoom);
    this.panX.set(screenX - worldX * nextZoom);
    this.panY.set(screenY - worldY * nextZoom);
  }

  private syncAfterAction(): void {
    this.revision.update((v) => v + 1);
    const board = this.board();
    if (board.mistakesCount === 0) {
      this._bestTimes.recordEndlessRevealed(board.revealedCount);
    }
  }

  private createBoard(seed: string, densityPercent: number): InfiniteBoard {
    return new InfiniteBoard({ seed, densityPercent });
  }
}
