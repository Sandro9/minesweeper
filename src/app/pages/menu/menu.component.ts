import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { Router } from '@angular/router';
import { BestTimesService } from '../../domain/game/domain/services/best-times.service';
import {
  MenuControlsCardComponent,
  MenuEndlessBannerComponent,
  MenuHeroComponent,
  MenuPresetGridComponent,
  MenuStatsCardComponent,
} from '../../domain/menu/ui';
import { DifficultyPresetId } from '../../domain/playground/domain/models/playground.model';
import { SettingsService } from '../../domain/settings/domain/services/settings.service';

@Component({
  selector: 'app-menu',
  imports: [
    MenuHeroComponent,
    MenuEndlessBannerComponent,
    MenuPresetGridComponent,
    MenuStatsCardComponent,
    MenuControlsCardComponent,
  ],
  templateUrl: './menu.component.html',
  styleUrl: './menu.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MenuComponent {
  private readonly _router = inject(Router);
  public readonly settingsService = inject(SettingsService);
  public readonly bestTimes = inject(BestTimesService);

  public readonly presets = this.settingsService.presets;
  public readonly stats = this.bestTimes.stats;

  public readonly winRate = computed(() => {
    const s = this.stats();
    if (s.gamesPlayed === 0) return 0;
    return Math.round((s.gamesWon / s.gamesPlayed) * 100);
  });

  public startPreset(presetId: Exclude<DifficultyPresetId, 'custom'>): void {
    this.settingsService.applyPreset(presetId, true);
    this._router.navigate(['/game']);
  }

  public startWithCurrentSettings(): void {
    this.settingsService.generateSeed();
    this._router.navigate(['/game']);
  }

  public resetStats(): void {
    this.bestTimes.resetStats();
  }
}
