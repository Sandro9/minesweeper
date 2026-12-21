import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { TranslocoPipe } from '@jsverse/transloco';
import { FirstClickSafety } from '../../../playground/domain/models/playground.model';

export interface SafetyOption {
  readonly id: FirstClickSafety;
  readonly label: string;
  readonly hint: string;
}

@Component({
  selector: 'app-settings-rules-config',
  imports: [ReactiveFormsModule, TranslocoPipe],
  templateUrl: './settings-rules-config.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SettingsRulesConfigComponent {
  public readonly safetyOptions = input.required<readonly SafetyOption[]>();
  public readonly firstClickSafety = input.required<FirstClickSafety>();
  public readonly enableChordingControl = input.required<FormControl<boolean>>();
  public readonly limitFlagsControl = input.required<FormControl<boolean>>();

  public readonly safetyChanged = output<FirstClickSafety>();
}
