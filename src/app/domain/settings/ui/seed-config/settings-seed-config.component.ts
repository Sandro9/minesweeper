import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { TranslocoPipe } from '@jsverse/transloco';

@Component({
  selector: 'app-settings-seed-config',
  imports: [ReactiveFormsModule, TranslocoPipe],
  templateUrl: './settings-seed-config.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SettingsSeedConfigComponent {
  public readonly seedControl = input.required<FormControl<string>>();
  public readonly deterministicSeedControl = input.required<FormControl<boolean>>();
  public readonly deterministicSeed = input.required<boolean>();
  public readonly copied = input.required<boolean>();

  public readonly copyRequested = output<void>();
  public readonly randomizeRequested = output<void>();
}
