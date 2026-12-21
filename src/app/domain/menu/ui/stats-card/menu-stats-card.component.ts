import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';

@Component({
  selector: 'app-menu-stats-card',
  imports: [TranslocoPipe],
  templateUrl: './menu-stats-card.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MenuStatsCardComponent {
  public readonly gamesPlayed = input.required<number>();
  public readonly gamesWon = input.required<number>();
  public readonly winRate = input.required<number>();

  public readonly resetRequested = output<void>();
}
