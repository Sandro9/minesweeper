import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';

@Component({
  selector: 'app-map-preview',
  imports: [TranslocoPipe],
  templateUrl: './map-preview.component.html',
  styleUrl: './map-preview.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MapPreviewComponent {
  public readonly width = input.required<number>();
  public readonly height = input.required<number>();
  public readonly mineCount = input.required<number>();

  public readonly totalCells = computed(() => this.width() * this.height());

  public readonly density = computed(() => {
    const total = this.totalCells();
    if (total <= 0) return 0;
    return Math.round((this.mineCount() / total) * 1000) / 10;
  });

  public readonly difficultyLabel = computed(() => {
    const d = this.density();
    if (d < 12)
      return {
        key: 'preview.relaxed',
        tone: 'text-status-success bg-emerald-500/10 border-emerald-500/30',
      };
    if (d < 18)
      return {
        key: 'preview.balanced',
        tone: 'text-status-warning bg-amber-500/10 border-amber-500/30',
      };
    if (d < 24)
      return {
        key: 'preview.challenging',
        tone: 'text-accent-text bg-accent-strong/10 border-accent-strong/30',
      };
    return { key: 'preview.extreme', tone: 'text-status-danger bg-rose-500/10 border-rose-500/30' };
  });

  public readonly previewCells = computed(() => {
    const w = Math.max(5, Math.min(30, this.width()));
    const h = Math.max(5, Math.min(24, this.height()));
    const total = w * h;
    const ratio = Math.min(1, Math.max(0, this.mineCount() / total));
    // Visual deterministic sample pattern reflecting mine density without revealing the real game seed
    return Array.from({ length: total }, (_, idx) => {
      const hash = ((idx + 1) * 2654435761) >>> 0;
      return (hash % 1000) / 1000 < ratio;
    });
  });

  public readonly gridTemplateColumns = computed(
    () => `repeat(${Math.max(1, this.width())}, minmax(0, 1fr))`,
  );
  public readonly aspectRatio = computed(
    () => `${Math.max(1, this.width())} / ${Math.max(1, this.height())}`,
  );
}
