import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import {
  DifficultyPreset,
  DifficultyPresetId,
} from '../../../playground/domain/models/playground.model';

@Component({
  selector: 'app-settings-preset-picker',
  imports: [TranslocoPipe],
  templateUrl: './settings-preset-picker.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SettingsPresetPickerComponent {
  public readonly presets = input.required<readonly DifficultyPreset[]>();
  public readonly activePresetId = input.required<DifficultyPresetId>();

  public readonly presetSelected = output<Exclude<DifficultyPresetId, 'custom'>>();
  public readonly customSelected = output<void>();
}
