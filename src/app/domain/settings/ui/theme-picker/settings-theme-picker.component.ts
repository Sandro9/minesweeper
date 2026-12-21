import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { ThemeId, ThemeOption } from '../../../theme/theme.service';

@Component({
  selector: 'app-settings-theme-picker',
  imports: [TranslocoPipe],
  templateUrl: './settings-theme-picker.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SettingsThemePickerComponent {
  public readonly themes = input.required<readonly ThemeOption[]>();
  public readonly activeThemeId = input.required<ThemeId>();

  public readonly themeSelected = output<ThemeId>();
}
