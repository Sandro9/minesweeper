import { TestBed } from '@angular/core/testing';
import { ThemeService } from './theme.service';

describe('ThemeService', () => {
  const storageKey = 'minesweeper.theme.v1';

  beforeEach(() => {
    localStorage.clear();
    delete document.documentElement.dataset['theme'];
    TestBed.configureTestingModule({});
  });

  afterEach(() => {
    localStorage.clear();
    delete document.documentElement.dataset['theme'];
  });

  it('defaults to ember theme and applies data-theme attribute', () => {
    const service = TestBed.inject(ThemeService);
    TestBed.flushEffects();

    expect(service.currentThemeId()).toBe('ember');
    expect(document.documentElement.dataset['theme']).toBe('ember');
  });

  it('persists and applies selected theme', () => {
    const service = TestBed.inject(ThemeService);
    service.setTheme('ocean');
    TestBed.flushEffects();

    expect(service.currentThemeId()).toBe('ocean');
    expect(document.documentElement.dataset['theme']).toBe('ocean');
    expect(localStorage.getItem(storageKey)).toBe('ocean');
  });

  it('restores valid persisted theme and resets back to ember', () => {
    localStorage.setItem(storageKey, 'classic');
    const service = TestBed.inject(ThemeService);
    TestBed.flushEffects();

    expect(service.currentThemeId()).toBe('classic');
    expect(document.documentElement.dataset['theme']).toBe('classic');

    service.resetTheme();
    TestBed.flushEffects();

    expect(service.currentThemeId()).toBe('ember');
    expect(localStorage.getItem(storageKey)).toBe('ember');
  });

  it('ignores invalid persisted theme values', () => {
    localStorage.setItem(storageKey, 'unknown-theme');
    const service = TestBed.inject(ThemeService);
    TestBed.flushEffects();

    expect(service.currentThemeId()).toBe('ember');
    expect(document.documentElement.dataset['theme']).toBe('ember');
  });
});
