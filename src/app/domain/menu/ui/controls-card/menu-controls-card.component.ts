import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';

@Component({
  selector: 'app-menu-controls-card',
  imports: [TranslocoPipe],
  templateUrl: './menu-controls-card.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MenuControlsCardComponent {
  public readonly shortcuts = [
    { labelKey: 'menu.ctrlReveal', keyKey: 'menu.ctrlRevealKey' },
    { labelKey: 'menu.ctrlFlag', keyKey: 'menu.ctrlFlagKey' },
    { labelKey: 'menu.ctrlChord', keyKey: 'menu.ctrlChordKey' },
    { labelKey: 'menu.ctrlRestart', keyKey: 'menu.ctrlRestartKey' },
  ] as const;
}
