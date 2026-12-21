import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';

@Component({
  selector: 'app-menu-endless-banner',
  imports: [RouterLink, TranslocoPipe],
  templateUrl: './menu-endless-banner.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MenuEndlessBannerComponent {
  public readonly bestRevealed = input.required<number>();
}
