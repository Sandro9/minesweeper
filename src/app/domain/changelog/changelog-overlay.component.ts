import {
  ChangeDetectionStrategy,
  Component,
  HostListener,
  inject,
  output,
  signal,
} from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import {
  ChangelogEntry,
  ChangelogItem,
  ChangelogItemType,
  ChangelogService,
} from './changelog.service';

const DEFAULT_PREVIEW_COUNT = 3;

@Component({
  selector: 'app-changelog-overlay',
  imports: [TranslocoPipe],
  template: `
    <div
      class="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
      (click)="closeRequested.emit()"
    >
      <div
        class="w-full max-w-3xl max-h-[68vh] flex flex-col rounded-2xl border border-surface-border-strong bg-surface-card text-surface-text shadow-2xl overflow-hidden"
        role="dialog"
        aria-modal="true"
        aria-labelledby="changelog-dialog-title"
        (click)="$event.stopPropagation()"
      >
        <header
          class="flex items-center justify-between gap-3 border-b border-surface-border px-5 py-4 shrink-0"
        >
          <div class="flex items-center gap-2.5">
            <div
              class="flex h-8 w-8 items-center justify-center rounded-xl border border-accent-strong/40 bg-accent-strong/15 text-accent-text"
            >
              <svg
                class="h-4 w-4"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
                aria-hidden="true"
              >
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                <path d="M14 2v6h6" />
                <path d="M8 13h8" />
                <path d="M8 17h5" />
              </svg>
            </div>
            <div>
              <h2 id="changelog-dialog-title" class="text-base font-bold leading-tight">
                {{ 'changelog.title' | transloco }}
              </h2>
              <p class="text-[11px] text-surface-text-muted">
                {{ 'changelog.subtitle' | transloco }}
              </p>
            </div>
          </div>
          <button
            type="button"
            class="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-transparent text-surface-text-muted transition-colors hover:border-surface-border hover:bg-surface-elevated hover:text-surface-text cursor-pointer"
            [attr.aria-label]="'changelog.close' | transloco"
            (click)="closeRequested.emit()"
          >
            <svg
              class="h-4 w-4"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
              aria-hidden="true"
            >
              <path d="M18 6 6 18" />
              <path d="m6 6 12 12" />
            </svg>
          </button>
        </header>

        <div class="flex-1 overflow-y-auto px-5 py-4 flex flex-col gap-3">
          @if (changelog.loading()) {
            <p class="text-xs text-surface-text-muted text-center py-6">
              {{ 'changelog.loading' | transloco }}
            </p>
          } @else if (changelog.error()) {
            <p class="text-xs text-status-danger-soft text-center py-6">
              {{ 'changelog.error' | transloco }}
            </p>
          } @else {
            @for (entry of changelog.entries(); track entry.version; let isFirst = $first) {
              @let expanded = isExpanded(entry.version);
              @let visibleItems = getVisibleItems(entry, isFirst);
              @let hasHiddenItems = entry.items.length > visibleItems.length;

              <article
                class="flex flex-col rounded-xl border transition-colors"
                [class]="
                  expanded || isFirst
                    ? 'border-surface-border bg-surface-elevated/25'
                    : 'border-surface-border/70 bg-transparent hover:border-surface-border'
                "
              >
                <button
                  type="button"
                  class="flex w-full items-center justify-between gap-3 px-4 py-3 text-left cursor-pointer"
                  [attr.aria-expanded]="expanded"
                  (click)="toggleVersion(entry.version)"
                >
                  <div class="flex items-center gap-2.5 min-w-0">
                    <span
                      class="inline-flex items-center rounded-md px-2 py-0.5 font-mono text-xs font-bold shrink-0"
                      [class]="
                        isFirst
                          ? 'bg-accent text-accent-contrast'
                          : 'bg-surface-elevated text-surface-text-secondary border border-surface-border'
                      "
                    >
                      v{{ entry.version }}
                    </span>
                    @if (isFirst) {
                      <span
                        class="text-[10px] font-semibold uppercase tracking-wider text-accent-text shrink-0"
                      >
                        {{ 'changelog.latest' | transloco }}
                      </span>
                    }
                    <span class="text-[11px] text-surface-text-subtle truncate">
                      {{ 'changelog.entriesCount' | transloco: { count: entry.items.length } }}
                    </span>
                  </div>

                  <div class="flex items-center gap-2.5 shrink-0">
                    @if (entry.date) {
                      <span class="font-mono text-[11px] text-surface-text-subtle">{{
                        entry.date
                      }}</span>
                    }
                    <svg
                      class="h-4 w-4 text-surface-text-muted transition-transform duration-150"
                      [class.rotate-180]="expanded"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      stroke-width="2"
                      stroke-linecap="round"
                      stroke-linejoin="round"
                      aria-hidden="true"
                    >
                      <path d="m6 9 6 6 6-6" />
                    </svg>
                  </div>
                </button>

                @if (visibleItems.length > 0) {
                  <div class="px-4 pb-3 flex flex-col gap-2 border-t border-surface-border/60 pt-3">
                    <ul class="flex flex-col gap-1.5">
                      @for (item of visibleItems; track $index) {
                        <li
                          class="flex items-center gap-2.5 text-xs leading-relaxed text-surface-text-secondary"
                        >
                          <span
                            class="inline-flex min-w-[66px] shrink-0 items-center justify-center rounded px-1.5 py-1 text-[10px] font-semibold uppercase leading-none tracking-wide"
                            [class]="badgeClass(item.type)"
                          >
                            {{ 'changelog.types.' + item.type | transloco }}
                          </span>
                          <span class="min-w-0">
                            @for (seg of item.segments; track $index) {
                              @if (seg.isCode) {
                                <code
                                  class="rounded bg-surface-elevated px-1 py-0.5 font-mono text-[11px] text-surface-text"
                                  >{{ seg.text }}</code
                                >
                              } @else {
                                {{ seg.text }}
                              }
                            }
                          </span>
                        </li>
                      }
                    </ul>

                    @if (hasHiddenItems || (expanded && isFirst && canCollapsePreview(entry))) {
                      <button
                        type="button"
                        class="self-start text-[11px] font-semibold text-accent-text hover:underline cursor-pointer pt-0.5"
                        (click)="toggleVersion(entry.version)"
                      >
                        @if (expanded) {
                          {{ 'changelog.showLess' | transloco }}
                        } @else {
                          {{ 'changelog.showAll' | transloco: { count: entry.items.length } }}
                        }
                      </button>
                    }
                  </div>
                }
              </article>
            }
          }
        </div>
      </div>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ChangelogOverlayComponent {
  public readonly changelog = inject(ChangelogService);
  public readonly closeRequested = output<void>();
  public readonly previewCount = DEFAULT_PREVIEW_COUNT;

  private readonly _expandedVersions = signal<ReadonlySet<string>>(new Set());

  @HostListener('window:keydown.escape')
  public onEscape(): void {
    this.closeRequested.emit();
  }

  public isExpanded(version: string): boolean {
    return this._expandedVersions().has(version);
  }

  public toggleVersion(version: string): void {
    this._expandedVersions.update((current) => {
      const next = new Set(current);
      if (next.has(version)) {
        next.delete(version);
      } else {
        next.add(version);
      }
      return next;
    });
  }

  public getVisibleItems(entry: ChangelogEntry, isLatest: boolean): readonly ChangelogItem[] {
    if (this.isExpanded(entry.version)) {
      return entry.items;
    }
    if (!isLatest) {
      return [];
    }
    return this.getPreviewItems(entry);
  }

  public canCollapsePreview(entry: ChangelogEntry): boolean {
    return entry.items.length > this.getPreviewItems(entry).length;
  }

  private getPreviewItems(entry: ChangelogEntry): readonly ChangelogItem[] {
    const addedItems = entry.items.filter((item) => item.type === 'added');
    const previewSource = addedItems.length > 0 ? addedItems : entry.items;
    return previewSource.slice(0, this.previewCount);
  }

  public badgeClass(type: ChangelogItemType): string {
    switch (type) {
      case 'added':
        return 'bg-emerald-500/15 text-status-success border border-emerald-500/30';
      case 'changed':
        return 'bg-accent-strong/15 text-accent-text border border-accent-strong/30';
      case 'fixed':
        return 'bg-rose-500/15 text-status-danger-soft border border-rose-500/30';
    }
  }
}
