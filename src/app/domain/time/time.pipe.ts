import { Pipe, type PipeTransform } from '@angular/core';

@Pipe({
  name: 'appTime',
})
export class TimePipe implements PipeTransform {
  transform(ms: number | undefined | null): string {
    if (ms === undefined || ms === null || Number.isNaN(ms)) return '0:00';
    const seconds = Math.max(0, Math.floor(ms / 1000));

    const remainderSeconds = seconds % 60;
    const minutes = Math.floor(seconds / 60) % 60;
    const hours = Math.floor(seconds / 3600);

    const formattedHours = hours > 0 ? `${hours}:` : '';
    const formattedMinutes = hours > 0 && minutes < 10 ? `0${minutes}:` : `${minutes}:`;
    const formattedSeconds = remainderSeconds < 10 ? `0${remainderSeconds}` : `${remainderSeconds}`;

    return formattedHours + formattedMinutes + formattedSeconds;
  }
}
