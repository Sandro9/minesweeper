import { Injectable } from '@angular/core';
import { BehaviorSubject, interval, Subject, takeUntil } from 'rxjs';
import { PlaygroundGenerationMeta } from '../../../playground/domain/models/playground.model';

@Injectable({
  providedIn: 'root',
})
export class GameStateService {
  public readonly gameOver = new BehaviorSubject(false);
  public readonly gameWon = new BehaviorSubject(false);
  public readonly minesCount = new BehaviorSubject<number>(0);
  public readonly remainingMines = new BehaviorSubject<number>(0);
  public readonly timeMS = new BehaviorSubject<number>(0);
  public readonly gameMetadata = new BehaviorSubject<PlaygroundGenerationMeta | null>(null);
  private readonly timerReset = new Subject<void>();
  private timerRunning = false;

  public prepareRound(meta: PlaygroundGenerationMeta): void {
    this.timerReset.next();
    this.timerRunning = false;
    this.gameOver.next(false);
    this.gameWon.next(false);
    this.timeMS.next(0);
    this.gameMetadata.next(meta);
    this.minesCount.next(meta.totalMines);
    this.remainingMines.next(meta.totalMines);
  }

  public startRound(): void {
    if (this.timerRunning) return;
    this.timerReset.next();
    this.timerRunning = true;
    this.timeMS.next(0);
    interval(1000)
      .pipe(takeUntil(this.timerReset))
      .subscribe((count) => {
        this.timeMS.next((count + 1) * 1000);
      });
  }

  public endRound(): void {
    this.timerRunning = false;
    this.timerReset.next();
  }
}
