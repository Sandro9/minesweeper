import { Pipe, PipeTransform } from '@angular/core';

@Pipe({
  name: 'range',
})
export class RangePipe implements PipeTransform {
  transform(value: number): number[] {
    return Array.from({ length: Math.max(0, value) }, (_, i) => i);
  }
}
