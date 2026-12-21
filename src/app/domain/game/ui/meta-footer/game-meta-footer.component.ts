import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { PlaygroundGenerationMeta } from '../../../playground/domain/models/playground.model';

@Component({
  selector: 'app-game-meta-footer',
  imports: [TranslocoPipe],
  templateUrl: './game-meta-footer.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GameMetaFooterComponent {
  public readonly meta = input.required<PlaygroundGenerationMeta>();
  public readonly seedCopied = input.required<boolean>();

  public readonly copySeedRequested = output<void>();

  public readonly presetKey = computed(() => `presets.${this.meta().presetId}.label`);

  public readonly safetyKey = computed(() => {
    const safety = this.meta().firstClickSafety;
    if (safety === 'opening') return 'game.safetyOpening';
    if (safety === 'safe') return 'game.safetySafe';
    return 'game.safetyNone';
  });
}
