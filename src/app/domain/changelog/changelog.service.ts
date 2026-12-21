import { HttpClient } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';

export type ChangelogItemType = 'added' | 'changed' | 'fixed';

export interface ChangelogTextSegment {
  readonly text: string;
  readonly isCode: boolean;
}

export interface ChangelogItem {
  readonly type: ChangelogItemType;
  readonly segments: readonly ChangelogTextSegment[];
}

export interface ChangelogEntry {
  readonly version: string;
  readonly date: string | null;
  readonly items: readonly ChangelogItem[];
}

export function parseInlineCode(text: string): ChangelogTextSegment[] {
  const segments: ChangelogTextSegment[] = [];
  const pattern = /`([^`]+)`/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = pattern.exec(text)) !== null) {
    if (match.index > lastIndex) {
      segments.push({ text: text.slice(lastIndex, match.index), isCode: false });
    }
    segments.push({ text: match[1], isCode: true });
    lastIndex = pattern.lastIndex;
  }

  if (lastIndex < text.length) {
    segments.push({ text: text.slice(lastIndex), isCode: false });
  }

  return segments.length > 0 ? segments : [{ text, isCode: false }];
}

function normalizeItemType(heading: string): ChangelogItemType | null {
  const normalized = heading.trim().toLowerCase();
  if (normalized === 'added') return 'added';
  if (normalized === 'changed') return 'changed';
  if (normalized === 'fixed') return 'fixed';
  return null;
}

export function parseChangelogMarkdown(markdown: string): ChangelogEntry[] {
  const entries: ChangelogEntry[] = [];
  let currentEntry: { version: string; date: string | null; items: ChangelogItem[] } | null = null;
  let currentType: ChangelogItemType | null = null;

  for (const rawLine of markdown.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line) {
      continue;
    }

    const versionMatch = /^##\s+v?([^\s(]+)(?:\s*\(([^)]+)\))?/.exec(line);
    if (versionMatch) {
      currentEntry = {
        version: versionMatch[1].trim(),
        date: versionMatch[2]?.trim() ?? null,
        items: [],
      };
      entries.push(currentEntry);
      currentType = null;
      continue;
    }

    const sectionMatch = /^###\s+(.+)/.exec(line);
    if (sectionMatch && currentEntry) {
      currentType = normalizeItemType(sectionMatch[1]);
      continue;
    }

    const itemMatch = /^-\s+(.+)/.exec(line);
    if (itemMatch && currentEntry && currentType) {
      currentEntry.items.push({
        type: currentType,
        segments: parseInlineCode(itemMatch[1].trim()),
      });
    }
  }

  return entries;
}

@Injectable({
  providedIn: 'root',
})
export class ChangelogService {
  private readonly _http = inject(HttpClient);

  public readonly entries = signal<readonly ChangelogEntry[]>([]);
  public readonly loading = signal<boolean>(true);
  public readonly error = signal<boolean>(false);
  public readonly latestVersion = computed(() => this.entries()[0]?.version ?? null);

  constructor() {
    this._http.get('assets/changelog.md', { responseType: 'text' }).subscribe({
      next: (markdown) => {
        this.entries.set(parseChangelogMarkdown(markdown));
        this.loading.set(false);
      },
      error: () => {
        this.error.set(true);
        this.loading.set(false);
      },
    });
  }
}
