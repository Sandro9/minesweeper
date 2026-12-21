import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  OnDestroy,
  ViewChild,
  effect,
  inject,
  input,
  output,
} from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { ThemeService } from '../../../theme/theme.service';
import { InfiniteBoard, InfiniteCell, InfiniteChunk } from '../../infinite-board';

type LodTier = 'high' | 'medium' | 'low';

interface CachedChunkCanvas {
  canvas: HTMLCanvasElement;
  version: number;
  lod: Exclude<LodTier, 'low'>;
  themeId: string;
}

interface CanvasThemePalette {
  panelBg: string;
  tileHiddenFrom: string;
  tileHiddenTo: string;
  tileHiddenFlat: string;
  tileBorderLight: string;
  tileBorderDark: string;
  tileFlaggedFrom: string;
  tileFlaggedTo: string;
  tileFlaggedBorder: string;
  tileRevealedBg: string;
  tileRevealedBorder: string;
  tileMineBg: string;
  tileDetonatedBg: string;
  tileDetonatedBorder: string;
  statusDanger: string;
  statusInfo: string;
  accent: string;
  cardBg: string;
  hoverOverlay: string;
  numberColors: readonly string[];
}

@Component({
  selector: 'app-endless-viewport',
  imports: [TranslocoPipe],
  templateUrl: './endless-viewport.component.html',
  styleUrl: './endless-viewport.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EndlessViewportComponent implements AfterViewInit, OnDestroy {
  private readonly _themeService = inject(ThemeService);

  @ViewChild('viewportRef', { static: true })
  private readonly _viewportRef!: ElementRef<HTMLDivElement>;

  @ViewChild('canvasRef', { static: true })
  private readonly _canvasRef!: ElementRef<HTMLCanvasElement>;

  public readonly board = input.required<InfiniteBoard>();
  public readonly revision = input.required<number>();
  public readonly chunkSize = input.required<number>();
  public readonly cellPx = input.required<number>();
  public readonly chunkPx = input.required<number>();
  public readonly panX = input.required<number>();
  public readonly panY = input.required<number>();
  public readonly zoom = input.required<number>();
  public readonly isDragging = input.required<boolean>();
  public readonly flagMode = input.required<boolean>();
  public readonly showChunkBorders = input.required<boolean>();
  public readonly centerCoords = input.required<{ x: number; y: number }>();
  public readonly seed = input.required<string>();
  public readonly seedCopied = input.required<boolean>();

  public readonly viewportResized = output<{ width: number; height: number }>();
  public readonly pointerDownEvent = output<PointerEvent>();
  public readonly pointerMoveEvent = output<PointerEvent>();
  public readonly pointerUpEvent = output<void>();
  public readonly wheelEvent = output<{ event: WheelEvent; cursorX: number; cursorY: number }>();
  public readonly cellClicked = output<{ x: number; y: number }>();
  public readonly cellRightClicked = output<{ x: number; y: number }>();
  public readonly copySeedRequested = output<void>();

  private _ctx: CanvasRenderingContext2D | null = null;
  private _resizeObserver: ResizeObserver | null = null;
  private _rafId: number | null = null;
  private _width = 960;
  private _height = 560;
  private _dpr = 1;
  private _hoveredCell: { x: number; y: number } | null = null;
  private _palette: CanvasThemePalette | null = null;
  private _paletteThemeId = '';
  private _chunkCache = new Map<string, CachedChunkCanvas>();
  private _blankChunkCache = new Map<string, HTMLCanvasElement>();
  private _lastBoardRef: InfiniteBoard | null = null;

  private readonly _flagImg = new Image();
  private readonly _bombImg = new Image();
  private _spritesReady = false;

  constructor() {
    effect(() => {
      // Track reactive inputs & theme changes to coalesce repaints onto one animation frame
      this.board();
      this.revision();
      this.panX();
      this.panY();
      this.zoom();
      this.showChunkBorders();
      this.flagMode();
      this._themeService.currentThemeId();
      this.scheduleRender();
    });

    this.preloadSprites();
  }

  public ngAfterViewInit(): void {
    this._ctx = this._canvasRef.nativeElement.getContext('2d', { alpha: false });
    this.emitSize();

    if (typeof ResizeObserver !== 'undefined') {
      this._resizeObserver = new ResizeObserver(() => this.emitSize());
      this._resizeObserver.observe(this._viewportRef.nativeElement);
    }

    this.scheduleRender();
  }

  public ngOnDestroy(): void {
    if (this._rafId !== null) {
      cancelAnimationFrame(this._rafId);
      this._rafId = null;
    }
    this._resizeObserver?.disconnect();
    this._chunkCache.clear();
    this._blankChunkCache.clear();
  }

  public emitSize(): void {
    const el = this._viewportRef.nativeElement;
    const width = el.clientWidth || 960;
    const height = el.clientHeight || 560;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    this._width = width;
    this._height = height;
    this._dpr = dpr;

    const canvas = this._canvasRef.nativeElement;
    const targetW = Math.round(width * dpr);
    const targetH = Math.round(height * dpr);
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }

    this.viewportResized.emit({ width, height });
    this.scheduleRender();
  }

  public onPointerDown(event: PointerEvent): void {
    this.pointerDownEvent.emit(event);
  }

  public onPointerMove(event: PointerEvent): void {
    this.pointerMoveEvent.emit(event);
    const cell = this.screenToCell(event.clientX, event.clientY);
    if (
      !this.isDragging() &&
      (this._hoveredCell?.x !== cell.x || this._hoveredCell?.y !== cell.y)
    ) {
      this._hoveredCell = cell;
      this.scheduleRender();
    }
  }

  public onPointerLeave(): void {
    this.pointerUpEvent.emit();
    if (this._hoveredCell !== null) {
      this._hoveredCell = null;
      this.scheduleRender();
    }
  }

  public onCanvasClick(event: MouseEvent): void {
    const cell = this.screenToCell(event.clientX, event.clientY);
    this.cellClicked.emit(cell);
  }

  public onContextMenu(event: MouseEvent): void {
    event.preventDefault();
    const cell = this.screenToCell(event.clientX, event.clientY);
    this.cellRightClicked.emit(cell);
  }

  public onWheel(event: WheelEvent): void {
    event.preventDefault();
    const rect = this._viewportRef.nativeElement.getBoundingClientRect();
    this.wheelEvent.emit({
      event,
      cursorX: event.clientX - rect.left,
      cursorY: event.clientY - rect.top,
    });
  }

  private screenToCell(clientX: number, clientY: number): { x: number; y: number } {
    const rect = this._viewportRef.nativeElement.getBoundingClientRect();
    const localX = clientX - rect.left;
    const localY = clientY - rect.top;
    const cellScreenPx = this.cellPx() * this.zoom();
    return {
      x: Math.floor((localX - this.panX()) / cellScreenPx),
      y: Math.floor((localY - this.panY()) / cellScreenPx),
    };
  }

  private scheduleRender(): void {
    if (this._rafId !== null || !this._ctx) return;
    this._rafId = requestAnimationFrame(() => {
      this._rafId = null;
      this.render();
    });
  }

  private preloadSprites(): void {
    if (typeof Image === 'undefined') return;
    let loaded = 0;
    const onLoad = () => {
      loaded++;
      if (loaded >= 2) {
        this._spritesReady = true;
        this._chunkCache.clear();
        this.scheduleRender();
      }
    };
    this._flagImg.onload = onLoad;
    this._bombImg.onload = onLoad;
    this._flagImg.src = 'assets/flag.png';
    this._bombImg.src = 'assets/bomb.png';
  }

  private ensurePalette(): CanvasThemePalette {
    const themeId = this._themeService.currentThemeId();
    if (this._palette && this._paletteThemeId === themeId) {
      return this._palette;
    }

    const styles = getComputedStyle(document.documentElement);
    const v = (name: string, fallback: string) => styles.getPropertyValue(name).trim() || fallback;
    const rgb = (name: string, fallback: string) => {
      const raw = styles.getPropertyValue(name).trim();
      return raw ? `rgb(${raw.replace(/\s+/g, ', ')})` : fallback;
    };

    const isLight = styles.colorScheme === 'light';
    this._palette = {
      panelBg: rgb('--surface-panel', '#0c0a09'),
      tileHiddenFrom: v('--tile-hidden-from', '#44403c'),
      tileHiddenTo: v('--tile-hidden-to', '#2f2b28'),
      tileHiddenFlat: v('--tile-hidden-to', '#2f2b28'),
      tileBorderLight: v('--tile-border-light', 'rgba(255,255,255,0.14)'),
      tileBorderDark: v('--tile-border-dark', 'rgba(0,0,0,0.45)'),
      tileFlaggedFrom: v('--tile-flagged-from', '#4a3a2d'),
      tileFlaggedTo: v('--tile-flagged-to', '#322720'),
      tileFlaggedBorder: v('--tile-flagged-border', 'rgba(234,111,59,0.5)'),
      tileRevealedBg: v('--tile-revealed-bg', '#1a1715'),
      tileRevealedBorder: v('--tile-revealed-border', 'rgba(68,64,60,0.45)'),
      tileMineBg: rgb('--surface-elevated', '#292524'),
      tileDetonatedBg: '#e11d48',
      tileDetonatedBorder: 'rgba(254, 205, 211, 0.85)',
      statusDanger: v('--status-danger', '#fb7185'),
      statusInfo: v('--status-info', '#38bdf8'),
      accent: v('--accent', '#ea6f3b'),
      cardBg: rgb('--surface-card', '#1c1917'),
      hoverOverlay: isLight ? 'rgba(15, 23, 42, 0.08)' : 'rgba(255, 255, 255, 0.09)',
      numberColors: [
        '',
        v('--tile-num-1', '#38bdf8'),
        v('--tile-num-2', '#34d399'),
        v('--tile-num-3', '#fb7185'),
        v('--tile-num-4', '#a5b4fc'),
        v('--tile-num-5', '#fbbf24'),
        v('--tile-num-6', '#67e8f9'),
        v('--tile-num-7', '#f0abfc'),
        v('--tile-num-8', '#e7e5e4'),
      ],
    };

    this._paletteThemeId = themeId;
    this._chunkCache.clear();
    this._blankChunkCache.clear();
    return this._palette;
  }

  private getLod(cellScreenPx: number): LodTier {
    if (cellScreenPx >= 22) return 'high';
    if (cellScreenPx >= 10) return 'medium';
    return 'low';
  }

  private render(): void {
    const ctx = this._ctx;
    if (!ctx) return;

    const board = this.board();
    if (this._lastBoardRef !== board) {
      this._lastBoardRef = board;
      this._chunkCache.clear();
    }

    const palette = this.ensurePalette();
    const zoom = this.zoom();
    const panX = this.panX();
    const panY = this.panY();
    const chunkPx = this.chunkPx();
    const cellPx = this.cellPx();
    const chunkSize = this.chunkSize();
    const cellScreenPx = cellPx * zoom;
    const lod = this.getLod(cellScreenPx);
    const showChunkBorders = this.showChunkBorders();

    ctx.setTransform(this._dpr, 0, 0, this._dpr, 0, 0);
    ctx.fillStyle = palette.panelBg;
    ctx.fillRect(0, 0, this._width, this._height);

    // Viewport culling: iterate strictly over visible chunks
    const minCx = Math.floor(-panX / zoom / chunkPx);
    const maxCx = Math.floor((this._width - panX) / zoom / chunkPx);
    const minCy = Math.floor(-panY / zoom / chunkPx);
    const maxCy = Math.floor((this._height - panY) / zoom / chunkPx);

    ctx.save();
    ctx.translate(panX, panY);
    ctx.scale(zoom, zoom);

    if (lod === 'low') {
      this.renderLowLod(
        ctx,
        board,
        palette,
        minCx,
        maxCx,
        minCy,
        maxCy,
        chunkSize,
        cellPx,
        chunkPx,
      );
    } else {
      const blankCanvas = this.getOrBuildBlankChunk(lod, palette, chunkSize, cellPx, chunkPx);
      ctx.imageSmoothingEnabled = true;

      for (let cy = minCy; cy <= maxCy; cy++) {
        for (let cx = minCx; cx <= maxCx; cx++) {
          const left = cx * chunkPx;
          const top = cy * chunkPx;
          const chunk = board.peekChunk(cx, cy);
          if (!chunk) {
            ctx.drawImage(blankCanvas, left, top, chunkPx, chunkPx);
          } else {
            const cached = this.getOrBuildChunkCanvas(
              chunk,
              lod,
              palette,
              chunkSize,
              cellPx,
              chunkPx,
            );
            ctx.drawImage(cached, left, top, chunkPx, chunkPx);
          }
        }
      }
    }

    // Hover highlight for the single cell under the pointer (only when close enough to click accurately)
    if (this._hoveredCell && !this.isDragging() && lod !== 'low') {
      const hx = this._hoveredCell.x * cellPx;
      const hy = this._hoveredCell.y * cellPx;
      ctx.fillStyle = palette.hoverOverlay;
      ctx.fillRect(hx + 1, hy + 1, cellPx - 2, cellPx - 2);
      if (this.flagMode()) {
        ctx.strokeStyle = palette.accent;
        ctx.lineWidth = Math.max(1, 1.5 / zoom);
        ctx.strokeRect(hx + 1, hy + 1, cellPx - 2, cellPx - 2);
      }
    }

    if (showChunkBorders) {
      this.renderChunkBorders(ctx, palette, minCx, maxCx, minCy, maxCy, chunkPx, zoom, lod);
    }

    ctx.restore();
  }

  private renderLowLod(
    ctx: CanvasRenderingContext2D,
    board: InfiniteBoard,
    palette: CanvasThemePalette,
    minCx: number,
    maxCx: number,
    minCy: number,
    maxCy: number,
    chunkSize: number,
    cellPx: number,
    chunkPx: number,
  ): void {
    const gap = 1;
    for (let cy = minCy; cy <= maxCy; cy++) {
      for (let cx = minCx; cx <= maxCx; cx++) {
        const left = cx * chunkPx;
        const top = cy * chunkPx;
        const chunk = board.peekChunk(cx, cy);

        // Single fill for the entire unrevealed chunk background
        ctx.fillStyle = palette.tileHiddenFlat;
        ctx.fillRect(left + gap, top + gap, chunkPx - gap * 2, chunkPx - gap * 2);

        if (!chunk) continue;

        for (let ly = 0; ly < chunkSize; ly++) {
          const rowTop = top + ly * cellPx;
          for (let lx = 0; lx < chunkSize; lx++) {
            const cell = chunk.cells[ly * chunkSize + lx];
            if (!cell.isRevealed && !cell.isFlagged) continue;

            const x = left + lx * cellPx;
            if (cell.isFlagged && !cell.isRevealed) {
              ctx.fillStyle = palette.accent;
              ctx.fillRect(x + 2, rowTop + 2, cellPx - 4, cellPx - 4);
            } else if (cell.isMine) {
              ctx.fillStyle = cell.isDetonated ? palette.tileDetonatedBg : palette.statusDanger;
              ctx.fillRect(x + 1, rowTop + 1, cellPx - 2, cellPx - 2);
            } else {
              ctx.fillStyle = palette.tileRevealedBg;
              ctx.fillRect(x, rowTop, cellPx, cellPx);
              if (cell.value > 0) {
                ctx.fillStyle = palette.numberColors[cell.value] ?? palette.tileBorderLight;
                ctx.fillRect(
                  x + cellPx * 0.28,
                  rowTop + cellPx * 0.28,
                  cellPx * 0.44,
                  cellPx * 0.44,
                );
              }
            }
          }
        }
      }
    }
  }

  private renderChunkBorders(
    ctx: CanvasRenderingContext2D,
    palette: CanvasThemePalette,
    minCx: number,
    maxCx: number,
    minCy: number,
    maxCy: number,
    chunkPx: number,
    zoom: number,
    lod: LodTier,
  ): void {
    ctx.save();
    ctx.strokeStyle = palette.statusInfo;
    ctx.lineWidth = Math.max(1, 1.25 / zoom);
    ctx.setLineDash([6 / zoom, 4 / zoom]);

    for (let cy = minCy; cy <= maxCy; cy++) {
      for (let cx = minCx; cx <= maxCx; cx++) {
        const left = cx * chunkPx;
        const top = cy * chunkPx;
        ctx.strokeRect(left, top, chunkPx, chunkPx);
      }
    }

    if (lod !== 'low') {
      ctx.setLineDash([]);
      const fontSize = Math.round(11 / zoom);
      ctx.font = `600 ${fontSize}px ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace`;
      ctx.textBaseline = 'top';
      for (let cy = minCy; cy <= maxCy; cy++) {
        for (let cx = minCx; cx <= maxCx; cx++) {
          const label = `${cx}, ${cy}`;
          const left = cx * chunkPx + 6 / zoom;
          const top = cy * chunkPx + 6 / zoom;
          const w = ctx.measureText(label).width + 10 / zoom;
          const h = fontSize + 6 / zoom;
          ctx.fillStyle = palette.cardBg;
          ctx.globalAlpha = 0.9;
          ctx.fillRect(left, top, w, h);
          ctx.globalAlpha = 1;
          ctx.strokeStyle = palette.statusInfo;
          ctx.lineWidth = 1 / zoom;
          ctx.strokeRect(left, top, w, h);
          ctx.fillStyle = palette.statusInfo;
          ctx.fillText(label, left + 5 / zoom, top + 3 / zoom);
        }
      }
    }

    ctx.restore();
  }

  private getOrBuildBlankChunk(
    lod: Exclude<LodTier, 'low'>,
    palette: CanvasThemePalette,
    chunkSize: number,
    cellPx: number,
    chunkPx: number,
  ): HTMLCanvasElement {
    const key = `${this._paletteThemeId}:${lod}`;
    const existing = this._blankChunkCache.get(key);
    if (existing) return existing;

    const canvas = document.createElement('canvas');
    canvas.width = chunkPx;
    canvas.height = chunkPx;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = palette.panelBg;
    ctx.fillRect(0, 0, chunkPx, chunkPx);

    for (let ly = 0; ly < chunkSize; ly++) {
      for (let lx = 0; lx < chunkSize; lx++) {
        this.drawHiddenTile(ctx, lx * cellPx, ly * cellPx, cellPx, lod, palette);
      }
    }

    this._blankChunkCache.set(key, canvas);
    return canvas;
  }

  private getOrBuildChunkCanvas(
    chunk: InfiniteChunk,
    lod: Exclude<LodTier, 'low'>,
    palette: CanvasThemePalette,
    chunkSize: number,
    cellPx: number,
    chunkPx: number,
  ): HTMLCanvasElement {
    const existing = this._chunkCache.get(chunk.key);
    if (
      existing &&
      existing.version === chunk.version &&
      existing.lod === lod &&
      existing.themeId === this._paletteThemeId
    ) {
      return existing.canvas;
    }

    const canvas = existing?.canvas ?? document.createElement('canvas');
    if (canvas.width !== chunkPx || canvas.height !== chunkPx) {
      canvas.width = chunkPx;
      canvas.height = chunkPx;
    }

    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = palette.panelBg;
    ctx.fillRect(0, 0, chunkPx, chunkPx);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `800 ${lod === 'high' ? 16 : 20}px ui-sans-serif, system-ui, -apple-system, sans-serif`;

    for (let ly = 0; ly < chunkSize; ly++) {
      const y = ly * cellPx;
      for (let lx = 0; lx < chunkSize; lx++) {
        const cell = chunk.cells[ly * chunkSize + lx];
        this.drawCell(ctx, cell, lx * cellPx, y, cellPx, lod, palette);
      }
    }

    this._chunkCache.set(chunk.key, {
      canvas,
      version: chunk.version,
      lod,
      themeId: this._paletteThemeId,
    });
    return canvas;
  }

  private drawHiddenTile(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    size: number,
    lod: Exclude<LodTier, 'low'>,
    palette: CanvasThemePalette,
  ): void {
    const pad = 1;
    const inner = size - pad * 2;
    const rx = x + pad;
    const ry = y + pad;

    if (lod === 'high') {
      const grad = ctx.createLinearGradient(rx, ry, rx + inner, ry + inner);
      grad.addColorStop(0, palette.tileHiddenFrom);
      grad.addColorStop(1, palette.tileHiddenTo);
      ctx.fillStyle = grad;
      this.roundRect(ctx, rx, ry, inner, inner, 4);
      ctx.fill();

      // Crisp bevel edges matching the classic game board tiles
      ctx.fillStyle = palette.tileBorderLight;
      ctx.fillRect(rx + 2, ry, inner - 4, 1);
      ctx.fillRect(rx, ry + 2, 1, inner - 4);
      ctx.fillStyle = palette.tileBorderDark;
      ctx.fillRect(rx + 2, ry + inner - 2, inner - 4, 2);
      ctx.fillRect(rx + inner - 2, ry + 2, 2, inner - 4);
    } else {
      ctx.fillStyle = palette.tileHiddenFlat;
      ctx.fillRect(rx, ry, inner, inner);
    }
  }

  private drawCell(
    ctx: CanvasRenderingContext2D,
    cell: InfiniteCell,
    x: number,
    y: number,
    size: number,
    lod: Exclude<LodTier, 'low'>,
    palette: CanvasThemePalette,
  ): void {
    const pad = 1;
    const inner = size - pad * 2;
    const rx = x + pad;
    const ry = y + pad;

    if (!cell.isRevealed) {
      if (cell.isFlagged) {
        if (lod === 'high') {
          const grad = ctx.createLinearGradient(rx, ry, rx + inner, ry + inner);
          grad.addColorStop(0, palette.tileFlaggedFrom);
          grad.addColorStop(1, palette.tileFlaggedTo);
          ctx.fillStyle = grad;
          this.roundRect(ctx, rx, ry, inner, inner, 4);
          ctx.fill();
          ctx.strokeStyle = palette.tileFlaggedBorder;
          ctx.lineWidth = 1;
          ctx.stroke();
        } else {
          ctx.fillStyle = palette.tileFlaggedFrom;
          ctx.fillRect(rx, ry, inner, inner);
        }
        this.drawFlag(ctx, rx, ry, inner, lod, palette);
      } else {
        this.drawHiddenTile(ctx, x, y, size, lod, palette);
      }
      return;
    }

    if (cell.isMine) {
      ctx.fillStyle = cell.isDetonated ? palette.tileDetonatedBg : palette.tileMineBg;
      if (lod === 'high') {
        this.roundRect(ctx, rx, ry, inner, inner, 4);
        ctx.fill();
        ctx.strokeStyle = cell.isDetonated ? palette.tileDetonatedBorder : palette.statusDanger;
        ctx.lineWidth = 1;
        ctx.stroke();
      } else {
        ctx.fillRect(rx, ry, inner, inner);
      }
      this.drawMine(ctx, rx, ry, inner, lod, palette);
      return;
    }

    ctx.fillStyle = palette.tileRevealedBg;
    if (lod === 'high') {
      this.roundRect(ctx, rx, ry, inner, inner, 4);
      ctx.fill();
      ctx.strokeStyle = palette.tileRevealedBorder;
      ctx.lineWidth = 1;
      ctx.stroke();
    } else {
      ctx.fillRect(rx, ry, inner, inner);
    }

    if (cell.value > 0) {
      ctx.fillStyle = palette.numberColors[cell.value] ?? palette.tileBorderLight;
      ctx.fillText(String(cell.value), x + size / 2, y + size / 2 + 1);
    }
  }

  private drawFlag(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    size: number,
    lod: Exclude<LodTier, 'low'>,
    palette: CanvasThemePalette,
  ): void {
    if (lod === 'high' && this._spritesReady) {
      const iconSize = size * 0.6;
      const offset = (size - iconSize) / 2;
      ctx.drawImage(this._flagImg, x + offset, y + offset, iconSize, iconSize);
      return;
    }
    ctx.fillStyle = palette.accent;
    ctx.beginPath();
    ctx.moveTo(x + size * 0.34, y + size * 0.22);
    ctx.lineTo(x + size * 0.78, y + size * 0.42);
    ctx.lineTo(x + size * 0.34, y + size * 0.6);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(x + size * 0.28, y + size * 0.2, 2, size * 0.6);
  }

  private drawMine(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    size: number,
    lod: Exclude<LodTier, 'low'>,
    palette: CanvasThemePalette,
  ): void {
    if (lod === 'high' && this._spritesReady) {
      const iconSize = size * 0.64;
      const offset = (size - iconSize) / 2;
      ctx.drawImage(this._bombImg, x + offset, y + offset, iconSize, iconSize);
      return;
    }
    ctx.fillStyle = palette.statusDanger;
    ctx.beginPath();
    ctx.arc(x + size / 2, y + size / 2, size * 0.28, 0, Math.PI * 2);
    ctx.fill();
  }

  private roundRect(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    r: number,
  ): void {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
}
