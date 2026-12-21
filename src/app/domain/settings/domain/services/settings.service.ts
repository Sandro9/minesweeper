import { inject, Injectable } from '@angular/core';
import { FormBuilder, Validators } from '@angular/forms';
import { map, startWith } from 'rxjs';
import {
  DIFFICULTY_PRESETS,
  DifficultyPresetId,
  FirstClickSafety,
  MineConfigMode,
  PlaygroundGeneratorConfig,
} from '../../../playground/domain/models/playground.model';
import { generateSeed } from '../../../seed/domain/seed.generator';

const STORAGE_KEY = 'minesweeper.settings.v1';

interface PersistedSettings {
  presetId: DifficultyPresetId;
  x: number;
  y: number;
  mineMode: MineConfigMode;
  mineCount: number;
  mineDensity: number;
  firstClickSafety: FirstClickSafety;
  deterministicSeed: boolean;
  enableChording: boolean;
  limitFlags: boolean;
}

@Injectable({
  providedIn: 'root',
})
export class SettingsService {
  private readonly _fb = inject(FormBuilder);
  private readonly _defaultPreset = DIFFICULTY_PRESETS[0];

  public readonly presets = DIFFICULTY_PRESETS;

  public readonly settingsForm = this._fb.group({
    presetId: this._fb.nonNullable.control<DifficultyPresetId>(this._defaultPreset.id),
    x: this._fb.nonNullable.control<number>(this._defaultPreset.width, {
      validators: [Validators.required, Validators.min(5), Validators.max(30)],
    }),
    y: this._fb.nonNullable.control<number>(this._defaultPreset.height, {
      validators: [Validators.required, Validators.min(5), Validators.max(24)],
    }),
    mineMode: this._fb.nonNullable.control<MineConfigMode>('count'),
    mineCount: this._fb.nonNullable.control<number>(this._defaultPreset.mineCount, {
      validators: [Validators.required, Validators.min(1)],
    }),
    mineDensity: this._fb.nonNullable.control<number>(15, {
      validators: [Validators.required, Validators.min(5), Validators.max(40)],
    }),
    seed: this._fb.nonNullable.control<string>(generateSeed(12)),
    firstClickSafety: this._fb.nonNullable.control<FirstClickSafety>('opening'),
    deterministicSeed: this._fb.nonNullable.control<boolean>(true),
    enableChording: this._fb.nonNullable.control<boolean>(true),
    limitFlags: this._fb.nonNullable.control<boolean>(true),
  });

  public readonly formValue$ = this.settingsForm.valueChanges.pipe(
    startWith(this.settingsForm.getRawValue()),
  );

  public readonly isFormValid$ = this.formValue$.pipe(
    map(() => {
      const config = this.getGeneratorConfig();
      const maxMines = this.getMaxMines(
        config.dimensions.width,
        config.dimensions.height,
        config.firstClickSafety,
      );
      return this.settingsForm.valid && config.mineCount >= 1 && config.mineCount <= maxMines;
    }),
  );

  constructor() {
    this.loadFromStorage();
    this.settingsForm.valueChanges.subscribe(() => this.saveToStorage());
  }

  public getMaxMines(width: number, height: number, safety: FirstClickSafety): number {
    const total = Math.max(25, width * height);
    const reserved = safety === 'opening' ? 9 : 1;
    return Math.max(1, total - reserved);
  }

  public computeEffectiveMineCount(): number {
    const v = this.settingsForm.getRawValue();
    const width = Math.max(5, Math.min(30, Number(v.x) || 9));
    const height = Math.max(5, Math.min(24, Number(v.y) || 9));
    const maxMines = this.getMaxMines(width, height, v.firstClickSafety);
    const raw =
      v.mineMode === 'density'
        ? Math.round((width * height * (Number(v.mineDensity) || 15)) / 100)
        : Math.round(Number(v.mineCount) || 10);
    return Math.max(1, Math.min(raw, maxMines));
  }

  public applyPreset(
    presetId: Exclude<DifficultyPresetId, 'custom'>,
    regenerateSeed = false,
  ): void {
    const preset = this.presets.find((p) => p.id === presetId);
    if (!preset) return;
    const density = Math.round((preset.mineCount / (preset.width * preset.height)) * 100);
    this.settingsForm.patchValue({
      presetId: preset.id,
      x: preset.width,
      y: preset.height,
      mineMode: 'count',
      mineCount: preset.mineCount,
      mineDensity: Math.max(5, Math.min(40, density)),
      ...(regenerateSeed ? { seed: generateSeed(12) } : {}),
    });
  }

  public markCustom(): void {
    if (this.settingsForm.controls.presetId.value !== 'custom') {
      this.settingsForm.controls.presetId.setValue('custom', { emitEvent: false });
      this.saveToStorage();
    }
  }

  public clampMineCountToBounds(): void {
    const v = this.settingsForm.getRawValue();
    const maxMines = this.getMaxMines(v.x, v.y, v.firstClickSafety);
    if (v.mineCount > maxMines) {
      this.settingsForm.controls.mineCount.setValue(maxMines, { emitEvent: false });
    } else if (v.mineCount < 1) {
      this.settingsForm.controls.mineCount.setValue(1, { emitEvent: false });
    }
  }

  public resetSettings(): void {
    this.settingsForm.patchValue({
      presetId: this._defaultPreset.id,
      x: this._defaultPreset.width,
      y: this._defaultPreset.height,
      mineMode: 'count',
      mineCount: this._defaultPreset.mineCount,
      mineDensity: 12,
      seed: generateSeed(12),
      firstClickSafety: 'opening',
      deterministicSeed: true,
      enableChording: true,
      limitFlags: true,
    });
  }

  public generateSeed(): string {
    const next = generateSeed(12);
    this.settingsForm.controls.seed.setValue(next);
    return next;
  }

  public getGeneratorConfig(overrideSeed?: string): PlaygroundGeneratorConfig {
    const v = this.settingsForm.getRawValue();
    const width = Math.max(5, Math.min(30, Number(v.x) || 9));
    const height = Math.max(5, Math.min(24, Number(v.y) || 9));
    const rawSeed = (overrideSeed ?? v.seed ?? '').trim();
    const seed = rawSeed.length > 0 ? rawSeed : this.generateSeed();
    const mineCount = this.computeEffectiveMineCount();

    return {
      dimensions: { width, height },
      mineCount,
      seed,
      firstClickSafety: v.firstClickSafety,
      deterministicSeed: v.deterministicSeed,
      enableChording: v.enableChording,
      limitFlags: v.limitFlags,
      presetId: v.presetId,
    };
  }

  private saveToStorage(): void {
    try {
      const v = this.settingsForm.getRawValue();
      const persisted: PersistedSettings = {
        presetId: v.presetId,
        x: v.x,
        y: v.y,
        mineMode: v.mineMode,
        mineCount: v.mineCount,
        mineDensity: v.mineDensity,
        firstClickSafety: v.firstClickSafety,
        deterministicSeed: v.deterministicSeed,
        enableChording: v.enableChording,
        limitFlags: v.limitFlags,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(persisted));
    } catch {
      // Ignore storage errors (e.g. private mode quota)
    }
  }

  private loadFromStorage(): void {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as Partial<PersistedSettings>;
      this.settingsForm.patchValue(
        {
          ...(parsed.presetId ? { presetId: parsed.presetId } : {}),
          ...(typeof parsed.x === 'number' ? { x: parsed.x } : {}),
          ...(typeof parsed.y === 'number' ? { y: parsed.y } : {}),
          ...(parsed.mineMode ? { mineMode: parsed.mineMode } : {}),
          ...(typeof parsed.mineCount === 'number' ? { mineCount: parsed.mineCount } : {}),
          ...(typeof parsed.mineDensity === 'number' ? { mineDensity: parsed.mineDensity } : {}),
          ...(parsed.firstClickSafety ? { firstClickSafety: parsed.firstClickSafety } : {}),
          ...(typeof parsed.deterministicSeed === 'boolean'
            ? { deterministicSeed: parsed.deterministicSeed }
            : {}),
          ...(typeof parsed.enableChording === 'boolean'
            ? { enableChording: parsed.enableChording }
            : {}),
          ...(typeof parsed.limitFlags === 'boolean' ? { limitFlags: parsed.limitFlags } : {}),
        },
        { emitEvent: false },
      );
      this.clampMineCountToBounds();
    } catch {
      // Ignore malformed storage entries
    }
  }
}
