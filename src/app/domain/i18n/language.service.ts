import { inject, Injectable, signal } from '@angular/core';
import { TranslocoService } from '@jsverse/transloco';

export type SupportedLang = 'de' | 'en';
const STORAGE_KEY = 'minesweeper.lang.v1';

@Injectable({ providedIn: 'root' })
export class LanguageService {
  private readonly _transloco = inject(TranslocoService);
  public readonly activeLang = signal<SupportedLang>(this.detectInitialLang());

  constructor() {
    this.applyLang(this.activeLang(), false);
  }

  public setLang(lang: SupportedLang): void {
    this.applyLang(lang, true);
  }

  public toggleLang(): void {
    this.setLang(this.activeLang() === 'de' ? 'en' : 'de');
  }

  private applyLang(lang: SupportedLang, persist: boolean): void {
    this.activeLang.set(lang);
    this._transloco.setActiveLang(lang);
    if (typeof document !== 'undefined') {
      document.documentElement.lang = lang;
    }
    if (persist) {
      try {
        localStorage.setItem(STORAGE_KEY, lang);
      } catch {
        // Ignore storage errors
      }
    }
  }

  private detectInitialLang(): SupportedLang {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored === 'de' || stored === 'en') {
        return stored;
      }
    } catch {
      // Ignore storage errors
    }
    if (typeof navigator !== 'undefined' && navigator.language?.toLowerCase().startsWith('en')) {
      return 'en';
    }
    return 'de';
  }
}
