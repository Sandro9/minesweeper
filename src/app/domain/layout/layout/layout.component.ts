import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { ChangelogService } from '../../changelog/changelog.service';
import { ChangelogOverlayComponent } from '../../changelog/changelog-overlay.component';
import { LanguageSwitcherComponent } from '../../i18n/language-switcher.component';

@Component({
  selector: 'app-layout',
  imports: [RouterOutlet, TranslocoPipe, LanguageSwitcherComponent, ChangelogOverlayComponent],
  templateUrl: './layout.component.html',
  styleUrl: './layout.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LayoutComponent {
  public readonly changelog = inject(ChangelogService);
  public readonly changelogOpen = signal(false);
}
