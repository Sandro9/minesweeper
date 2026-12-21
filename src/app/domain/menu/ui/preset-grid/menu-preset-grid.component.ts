import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import {
  DifficultyPreset,
  DifficultyPresetId,
} from '../../../playground/domain/models/playground.model';
import { TimePipe } from '../../../time/time.pipe';

@Component({
  selector: 'app-menu-preset-grid',
  imports: [TimePipe, TranslocoPipe],
  templateUrl: './menu-preset-grid.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MenuPresetGridComponent {
  public readonly presets = input.required<readonly DifficultyPreset[]>();
  public readonly bestTimes =
    input.required<Partial<Record<Exclude<DifficultyPresetId, 'custom'>, number>>>();

  public readonly presetSelected = output<Exclude<DifficultyPresetId, 'custom'>>();

  public readonly presetBadgeStyles: Record<Exclude<DifficultyPresetId, 'custom'>, string> = {
    easy: 'border-emerald-500/35 hover:border-emerald-400/70 hover:bg-emerald-500/5',
    medium: 'border-amber-500/35 hover:border-amber-400/70 hover:bg-amber-500/5',
    hard: 'border-rose-500/35 hover:border-rose-400/70 hover:bg-rose-500/5',
  };

  public readonly presetAccentStyles: Record<Exclude<DifficultyPresetId, 'custom'>, string> = {
    easy: 'text-status-success bg-emerald-500/15',
    medium: 'text-status-warning bg-amber-500/15',
    hard: 'text-status-danger bg-rose-500/15',
  };
}
