import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { GameStateService } from '../../../control/domain/services/game-state.service';
import { TimePipe } from '../../../time/time.pipe';

@Component({
  selector: 'app-win',
  imports: [TimePipe, RouterLink, TranslocoPipe],
  templateUrl: './win.component.html',
  styleUrl: './win.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class WinComponent {
  private readonly _gameService = inject(GameStateService);

  public readonly isNewRecord = input<boolean>(false);
  public readonly replaySameSeed = output<void>();
  public readonly newSeedGame = output<void>();

  public readonly seedCopied = signal(false);
  public readonly timeMS = toSignal(this._gameService.timeMS, { initialValue: 0 });
  private readonly _meta = toSignal(this._gameService.gameMetadata, { initialValue: null });

  public readonly seed = computed(() => this._meta()?.seed ?? '—');
  public readonly dimensionsLabel = computed(() => {
    const meta = this._meta();
    return meta ? `${meta.dimensions.width}×${meta.dimensions.height}` : '—';
  });
  public readonly totalMines = computed(() => this._meta()?.totalMines ?? 0);

  public async copySeed(): Promise<void> {
    const seed = this.seed();
    if (!seed || seed === '—') return;
    try {
      await navigator.clipboard.writeText(seed);
      this.seedCopied.set(true);
      setTimeout(() => this.seedCopied.set(false), 1800);
    } catch {
      // Ignore clipboard failures
    }
  }
}
