import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { TranslocoPipe } from '@jsverse/transloco';
import { MineConfigMode } from '../../../playground/domain/models/playground.model';

@Component({
  selector: 'app-settings-mine-config',
  imports: [ReactiveFormsModule, TranslocoPipe],
  templateUrl: './settings-mine-config.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SettingsMineConfigComponent {
  public readonly mode = input.required<MineConfigMode>();
  public readonly maxMines = input.required<number>();
  public readonly effectiveMines = input.required<number>();
  public readonly totalCells = input.required<number>();
  public readonly mineDensity = input.required<number>();
  public readonly mineCountControl = input.required<FormControl<number>>();
  public readonly mineDensityControl = input.required<FormControl<number>>();

  public readonly modeChanged = output<MineConfigMode>();
  public readonly mineCountChanged = output<void>();
  public readonly mineDensityChanged = output<void>();
}
