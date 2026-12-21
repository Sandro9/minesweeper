import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { TranslocoPipe } from '@jsverse/transloco';
import { of, switchMap } from 'rxjs';
import { Playground } from '../../../playground/domain/playground';
import { TimePipe } from '../../../time/time.pipe';
import { GameStateService } from '../../domain/services/game-state.service';

@Component({
  selector: 'app-info-bar',
  imports: [TimePipe, TranslocoPipe],
  templateUrl: './info-bar.component.html',
  styleUrl: './info-bar.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class InfoBarComponent {
  public readonly playground = input.required<Playground>();
  private readonly _gameState = inject(GameStateService);

  public readonly time = toSignal(this._gameState.timeMS, { initialValue: 0 });

  public readonly isFlagModeActive = toSignal(
    toObservable(this.playground).pipe(switchMap((pg) => (pg ? pg.flagModeActive$ : of(false)))),
    { initialValue: false },
  );

  public readonly remainingMines = toSignal(
    toObservable(this.playground).pipe(switchMap((pg) => (pg ? pg.remainingMines$ : of(0)))),
    { initialValue: 0 },
  );

  public readonly revealedSafe = toSignal(
    toObservable(this.playground).pipe(switchMap((pg) => (pg ? pg.revealedSafeCount$ : of(0)))),
    { initialValue: 0 },
  );

  public readonly totalSafe = computed(() => this.playground().meta.totalSafeFields);

  public readonly progressPercent = computed(() => {
    const total = this.totalSafe();
    if (total <= 0) return 0;
    return Math.min(100, Math.round((this.revealedSafe() / total) * 100));
  });

  public toggleFlagMode(): void {
    this.playground().toggleFlagMode();
  }
}
