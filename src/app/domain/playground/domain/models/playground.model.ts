export type MineConfigMode = 'count' | 'density';
export type FirstClickSafety = 'opening' | 'safe' | 'none';
export type DifficultyPresetId = 'easy' | 'medium' | 'hard' | 'custom';

export interface DifficultyPreset {
  id: Exclude<DifficultyPresetId, 'custom'>;
  label: string;
  description: string;
  width: number;
  height: number;
  mineCount: number;
}

export const DIFFICULTY_PRESETS: readonly DifficultyPreset[] = [
  {
    id: 'easy',
    label: 'Leicht',
    description: 'Entspanntes Aufwärmen',
    width: 9,
    height: 9,
    mineCount: 10,
  },
  {
    id: 'medium',
    label: 'Mittel',
    description: 'Der klassische Standard',
    width: 16,
    height: 16,
    mineCount: 40,
  },
  {
    id: 'hard',
    label: 'Schwer',
    description: 'Für echte Profis',
    width: 30,
    height: 16,
    mineCount: 99,
  },
] as const;

export interface PlaygroundDimensions {
  width: number;
  height: number;
}

export interface PlaygroundGeneratorConfig {
  dimensions: PlaygroundDimensions;
  mineCount: number;
  seed: string;
  firstClickSafety: FirstClickSafety;
  deterministicSeed?: boolean;
  enableChording: boolean;
  limitFlags: boolean;
  presetId?: DifficultyPresetId;
}

export type PlaygroundBase = ('mine' | number)[][];

export type PlaygroundGenerationMeta = {
  totalMines: number;
  totalSafeFields: number;
  dimensions: PlaygroundDimensions;
  seed: string;
  numericSeed: number;
  firstClickSafety: FirstClickSafety;
  deterministicSeed: boolean;
  enableChording: boolean;
  limitFlags: boolean;
  presetId: DifficultyPresetId;
};
