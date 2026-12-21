import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';

@Component({
  selector: 'app-endless-mine-banner',
  imports: [TranslocoPipe],
  templateUrl: './endless-mine-banner.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EndlessMineBannerComponent {
  public readonly revealedCount = input.required<number>();
  public readonly mistakesCount = input.required<number>();

  public readonly continueRequested = output<void>();
  public readonly restartSeedRequested = output<void>();
  public readonly newWorldRequested = output<void>();
}
