import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';

@Component({
  selector: 'app-endless-hud',
  imports: [RouterLink, TranslocoPipe],
  templateUrl: './endless-hud.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EndlessHudComponent {
  public readonly revealedCount = input.required<number>();
  public readonly flagsCount = input.required<number>();
  public readonly mistakesCount = input.required<number>();
  public readonly loadedChunkCount = input.required<number>();
  public readonly bestRevealed = input.required<number>();
}
