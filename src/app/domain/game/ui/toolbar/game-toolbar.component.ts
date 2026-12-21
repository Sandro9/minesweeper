import { ChangeDetectionStrategy, Component, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';

@Component({
  selector: 'app-game-toolbar',
  imports: [RouterLink, TranslocoPipe],
  templateUrl: './game-toolbar.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GameToolbarComponent {
  public readonly retryRequested = output<void>();
  public readonly newSeedRequested = output<void>();
}
