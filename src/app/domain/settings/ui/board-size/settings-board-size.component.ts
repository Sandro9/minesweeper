import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { TranslocoPipe } from '@jsverse/transloco';

@Component({
  selector: 'app-settings-board-size',
  imports: [ReactiveFormsModule, TranslocoPipe],
  templateUrl: './settings-board-size.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SettingsBoardSizeComponent {
  public readonly widthControl = input.required<FormControl<number>>();
  public readonly heightControl = input.required<FormControl<number>>();

  public readonly dimensionChanged = output<void>();
}
