import { effect, Injectable, signal } from '@angular/core';

export type ThemeId = 'ember' | 'ocean' | 'forest' | 'classic';

export interface ThemeOption {
  readonly id: ThemeId;
  readonly label: string;
  readonly description: string;
  readonly scheme: 'dark' | 'light';
  readonly preview: {
    readonly base: string;
    readonly card: string;
    readonly accent: string;
    readonly tile: string;
  };
}

export const THEME_OPTIONS: readonly ThemeOption[] = [
  {
    id: 'ember',
    label: 'Glut',
    description: 'Dunkel & warm',
    scheme: 'dark',
    preview: {
      base: '#12100e',
      card: '#292524',
      accent: '#ea6f3b',
      tile: '#57534e',
    },
  },
  {
    id: 'ocean',
    label: 'Ozean',
    description: 'Tiefsee & Cyan',
    scheme: 'dark',
    preview: {
      base: '#0b1220',
      card: '#1e293b',
      accent: '#38bdf8',
      tile: '#475569',
    },
  },
  {
    id: 'forest',
    label: 'Wald',
    description: 'Moos & Smaragd',
    scheme: 'dark',
    preview: {
      base: '#0c1411',
      card: '#1c2b24',
      accent: '#34d399',
      tile: '#3f574c',
    },
  },
  {
    id: 'classic',
    label: 'Klassik',
    description: 'Hell & kontrastreich',
    scheme: 'light',
    preview: {
      base: '#e2e8f0',
      card: '#ffffff',
      accent: '#2563eb',
      tile: '#cbd5e1',
    },
  },
] as const;

const STORAGE_KEY = 'minesweeper.theme.v1';
const DEFAULT_THEME: ThemeId = 'ember';

@Injectable({
  providedIn: 'root',
})
export class ThemeService {
  public readonly themes = THEME_OPTIONS;
  public readonly currentThemeId = signal<ThemeId>(this.loadInitialTheme());

  constructor() {
    effect(() => {
      const themeId = this.currentThemeId();
      this.applyTheme(themeId);
      this.persistTheme(themeId);
    });
  }

  public setTheme(themeId: ThemeId): void {
    if (!this.isValidTheme(themeId)) return;
    this.currentThemeId.set(themeId);
  }

  public resetTheme(): void {
    this.currentThemeId.set(DEFAULT_THEME);
  }

  private applyTheme(themeId: ThemeId): void {
    if (typeof document === 'undefined') return;
    document.documentElement.dataset['theme'] = themeId;
  }

  private loadInitialTheme(): ThemeId {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored && this.isValidTheme(stored)) {
        return stored;
      }
    } catch {
      // Ignore storage errors (e.g. private mode)
    }
    return DEFAULT_THEME;
  }

  private persistTheme(themeId: ThemeId): void {
    try {
      localStorage.setItem(STORAGE_KEY, themeId);
    } catch {
      // Ignore storage errors (e.g. private mode)
    }
  }

  private isValidTheme(value: string): value is ThemeId {
    return this.themes.some((theme) => theme.id === value);
  }
}
