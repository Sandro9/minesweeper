import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import {
  DifficultyPresetId,
  FirstClickSafety,
  MineConfigMode,
} from '../../domain/playground/domain/models/playground.model';
import { SettingsService } from '../../domain/settings/domain/services/settings.service';
import { MapPreviewComponent } from '../../domain/settings/feature/map-preview/map-preview.component';
import {
  SafetyOption,
  SettingsBoardSizeComponent,
  SettingsMineConfigComponent,
  SettingsPresetPickerComponent,
  SettingsRulesConfigComponent,
  SettingsSeedConfigComponent,
  SettingsThemePickerComponent,
} from '../../domain/settings/ui';
import { ThemeId, ThemeService } from '../../domain/theme/theme.service';

@Component({
  selector: 'app-settings',
  imports: [
    RouterLink,
    TranslocoPipe,
    MapPreviewComponent,
    SettingsPresetPickerComponent,
    SettingsBoardSizeComponent,
    SettingsMineConfigComponent,
    SettingsSeedConfigComponent,
    SettingsRulesConfigComponent,
    SettingsThemePickerComponent,
  ],
  templateUrl: './settings.component.html',
  styleUrl: './settings.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SettingsComponent {
  private readonly _router = inject(Router);
  public readonly settingsService = inject(SettingsService);
  public readonly themeService = inject(ThemeService);

  public readonly presets = this.settingsService.presets;
  public readonly themes = this.themeService.themes;
  public readonly controls = this.settingsService.settingsForm.controls;
  public readonly seedCopied = signal(false);

  public readonly formValues = toSignal(this.settingsService.formValue$, {
    initialValue: this.settingsService.settingsForm.getRawValue(),
  });

  public readonly isFormValid = toSignal(this.settingsService.isFormValid$, {
    initialValue: true,
  });

  public readonly width = computed(() =>
    Math.max(5, Math.min(30, Number(this.formValues().x) || 9)),
  );
  public readonly height = computed(() =>
    Math.max(5, Math.min(24, Number(this.formValues().y) || 9)),
  );
  public readonly totalCells = computed(() => this.width() * this.height());
  public readonly firstClickSafety = computed(
    () => this.formValues().firstClickSafety ?? 'opening',
  );
  public readonly deterministicSeed = computed(() => this.formValues().deterministicSeed ?? true);
  public readonly mineDensity = computed(() => Number(this.formValues().mineDensity) || 15);
  public readonly maxMines = computed(() =>
    this.settingsService.getMaxMines(this.width(), this.height(), this.firstClickSafety()),
  );
  public readonly effectiveMines = computed(() => {
    // Depend on formValues so preview stays reactive
    this.formValues();
    return this.settingsService.computeEffectiveMineCount();
  });

  public readonly safetyOptions: readonly SafetyOption[] = [
    {
      id: 'opening',
      label: '3×3 Öffnung',
      hint: 'Erster Klick öffnet garantiert eine freie Fläche',
    },
    { id: 'safe', label: 'Nur Feld sicher', hint: 'Erster Klick ist niemals eine Mine' },
    { id: 'none', label: 'Klassisch', hint: 'Minen werden sofort fest platziert' },
  ];

  public selectPreset(presetId: Exclude<DifficultyPresetId, 'custom'>): void {
    this.settingsService.applyPreset(presetId);
  }

  public onDimensionChange(): void {
    this.settingsService.markCustom();
    this.settingsService.clampMineCountToBounds();
  }

  public onMineCountChange(): void {
    this.settingsService.markCustom();
    this.settingsService.clampMineCountToBounds();
  }

  public setMineMode(mode: MineConfigMode): void {
    const current = this.settingsService.settingsForm.getRawValue();
    if (current.mineMode === mode) return;
    if (mode === 'density') {
      const pct = Math.round((this.effectiveMines() / this.totalCells()) * 100);
      this.settingsService.settingsForm.patchValue({
        mineMode: 'density',
        mineDensity: Math.max(5, Math.min(40, pct)),
      });
    } else {
      this.settingsService.settingsForm.patchValue({
        mineMode: 'count',
        mineCount: this.effectiveMines(),
      });
    }
  }

  public setFirstClickSafety(safety: FirstClickSafety): void {
    this.controls.firstClickSafety.setValue(safety);
    this.settingsService.clampMineCountToBounds();
  }

  public selectTheme(themeId: ThemeId): void {
    this.themeService.setTheme(themeId);
  }

  public resetSettings(): void {
    this.settingsService.resetSettings();
    this.themeService.resetTheme();
  }

  public randomSeed(): void {
    this.settingsService.generateSeed();
    this.seedCopied.set(false);
  }

  public async copySeed(): Promise<void> {
    const seed = this.controls.seed.value;
    if (!seed) return;
    try {
      await navigator.clipboard.writeText(seed);
      this.seedCopied.set(true);
      setTimeout(() => this.seedCopied.set(false), 1800);
    } catch {
      // Ignore clipboard failures
    }
  }

  public startGame(): void {
    if (!this.isFormValid()) return;
    this._router.navigateByUrl('/game');
  }
}
