import { ChangeDetectionStrategy, Component, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';

@Component({
  selector: 'app-menu-hero',
  imports: [RouterLink, TranslocoPipe],
  templateUrl: './menu-hero.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MenuHeroComponent {
  public readonly playNow = output<void>();
}
