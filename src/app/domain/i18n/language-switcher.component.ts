import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { LanguageService, SupportedLang } from './language.service';

@Component({
  selector: 'app-language-switcher',
  template: `
    <div
      class="inline-flex items-center rounded-xl border border-surface-border-strong/80 bg-surface-card/90 p-0.5 text-xs font-semibold shadow-lg backdrop-blur-md"
      role="group"
      aria-label="Language"
    >
      @for (lang of langs; track lang.code) {
        <button
          type="button"
          class="px-2.5 py-1 rounded-lg transition-all duration-150 cursor-pointer"
          [class]="
            langService.activeLang() === lang.code
              ? 'bg-accent text-accent-contrast shadow-sm'
              : 'text-surface-text-muted hover:text-surface-text'
          "
          (click)="select(lang.code)"
          [attr.aria-pressed]="langService.activeLang() === lang.code"
        >
          {{ lang.label }}
        </button>
      }
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LanguageSwitcherComponent {
  public readonly langService = inject(LanguageService);

  public readonly langs: ReadonlyArray<{ code: SupportedLang; label: string }> = [
    { code: 'de', label: 'DE' },
    { code: 'en', label: 'EN' },
  ];

  public select(lang: SupportedLang): void {
    this.langService.setLang(lang);
  }
}
