import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  HostListener,
  inject,
  signal,
  type OnDestroy,
  type OnInit,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { GameStateService } from '../../domain/control/domain/services/game-state.service';
import { InfoBarComponent } from '../../domain/control/feature/info-bar/info-bar.component';
import { BestTimesService } from '../../domain/game/domain/services/best-times.service';
import { LostComponent } from '../../domain/game/ui/lost/lost.component';
import { GameMetaFooterComponent } from '../../domain/game/ui/meta-footer/game-meta-footer.component';
import { GameToolbarComponent } from '../../domain/game/ui/toolbar/game-toolbar.component';
import { WinComponent } from '../../domain/game/ui/win/win.component';
import { Playground } from '../../domain/playground/domain/playground';
import { PlaygroundGenerator } from '../../domain/playground/domain/playground.generator';
import { DOMRendererComponent } from '../../domain/renderer/DOMbased/DOMRenderer/DOMRenderer.component';
import { SeedRandom } from '../../domain/seed/domain/seed.random';
import { SettingsService } from '../../domain/settings/domain/services/settings.service';
import { Subscription } from 'rxjs';

@Component({
  selector: 'app-game',
  imports: [
    GameToolbarComponent,
    GameMetaFooterComponent,
    DOMRendererComponent,
    InfoBarComponent,
    WinComponent,
    LostComponent,
  ],
  templateUrl: './game.component.html',
  styleUrl: './game.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GameComponent implements OnInit, OnDestroy {
  private readonly _gameState = inject(GameStateService);
  private readonly _settings = inject(SettingsService);
  private readonly _bestTimes = inject(BestTimesService);
  private readonly _destroyRef = inject(DestroyRef);

  private _roundSubs = new Subscription();
  private _roundRecorded = false;

  public readonly playground = signal<Playground | undefined>(undefined);
  public readonly hasLost = signal(false);
  public readonly hasWon = signal(false);
  public readonly isNewRecord = signal(false);
  public readonly seedCopied = signal(false);

  public ngOnInit(): void {
    this.startNewRound(false);
  }

  public ngOnDestroy(): void {
    this._roundSubs.unsubscribe();
    this._gameState.endRound();
  }

  @HostListener('window:keydown', ['$event'])
  public onKeyDown(event: KeyboardEvent): void {
    if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement) {
      return;
    }
    const key = event.key.toLowerCase();
    if (key === 'r') {
      this.restartSameSeed();
    } else if (key === 'n') {
      this.startNewSeedGame();
    } else if (key === 'f') {
      this.playground()?.toggleFlagMode();
    }
  }

  public restartSameSeed(): void {
    this.startNewRound(false);
  }

  public startNewSeedGame(): void {
    this.startNewRound(true);
  }

  public async copySeed(): Promise<void> {
    const seed = this.playground()?.meta.seed;
    if (!seed) return;
    try {
      await navigator.clipboard.writeText(seed);
      this.seedCopied.set(true);
      setTimeout(() => this.seedCopied.set(false), 1800);
    } catch {
      // Ignore clipboard failures
    }
  }

  private startNewRound(regenerateSeed: boolean): void {
    this._roundSubs.unsubscribe();
    this._roundSubs = new Subscription();
    this._roundRecorded = false;
    this.hasLost.set(false);
    this.hasWon.set(false);
    this.isNewRecord.set(false);

    const seed = regenerateSeed ? this._settings.generateSeed() : undefined;
    const config = this._settings.getGeneratorConfig(seed);
    const generator = new SeedRandom(config.seed);
    const playground = new PlaygroundGenerator(generator).generatePlayground(config);

    this.playground.set(playground);
    this._gameState.prepareRound(playground.meta);

    this._roundSubs.add(
      playground.started$.pipe(takeUntilDestroyed(this._destroyRef)).subscribe((started) => {
        if (started) {
          if (!this._roundRecorded) {
            this._roundRecorded = true;
            this._bestTimes.recordRoundStarted();
          }
          this._gameState.startRound();
        }
      }),
    );

    this._roundSubs.add(
      playground.hasLost.pipe(takeUntilDestroyed(this._destroyRef)).subscribe((lost) => {
        if (lost) {
          this.hasLost.set(true);
          this._gameState.endRound();
        }
      }),
    );

    this._roundSubs.add(
      playground.hasWon.pipe(takeUntilDestroyed(this._destroyRef)).subscribe((won) => {
        if (won) {
          this._gameState.endRound();
          const newRecord = this._bestTimes.recordWin(
            playground.meta.presetId,
            this._gameState.timeMS.value,
          );
          this.isNewRecord.set(newRecord);
          this.hasWon.set(true);
        }
      }),
    );
  }
}
