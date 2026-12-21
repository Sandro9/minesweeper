import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';

@Component({
  selector: 'app-endless-controls',
  imports: [TranslocoPipe],
  templateUrl: './endless-controls.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EndlessControlsComponent {
  public readonly flagMode = input.required<boolean>();
  public readonly densityPercent = input.required<number>();
  public readonly densityOptions = input.required<readonly number[]>();
  public readonly showChunkBorders = input.required<boolean>();
  public readonly zoomPercent = input.required<number>();

  public readonly flagModeToggled = output<void>();
  public readonly densityChanged = output<number>();
  public readonly chunkBordersToggled = output<void>();
  public readonly zoomOutRequested = output<void>();
  public readonly zoomInRequested = output<void>();
  public readonly centerRequested = output<void>();
  public readonly restartSeedRequested = output<void>();
  public readonly newWorldRequested = output<void>();
}
