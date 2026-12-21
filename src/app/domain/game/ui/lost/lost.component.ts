import { ChangeDetectionStrategy, Component, computed, inject, output } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { GameStateService } from '../../../control/domain/services/game-state.service';
import { TimePipe } from '../../../time/time.pipe';

@Component({
  selector: 'app-lost',
  imports: [TimePipe, RouterLink, TranslocoPipe],
  templateUrl: './lost.component.html',
  styleUrl: './lost.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LostComponent {
  private readonly _gameService = inject(GameStateService);

  public readonly replaySameSeed = output<void>();
  public readonly newSeedGame = output<void>();

  public readonly timeMS = toSignal(this._gameService.timeMS, { initialValue: 0 });
  private readonly _meta = toSignal(this._gameService.gameMetadata, { initialValue: null });
  public readonly seed = computed(() => this._meta()?.seed ?? '—');
}
