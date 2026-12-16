import {Pipe, PipeTransform} from '@angular/core';

export type ZonedTimeFormat = 'dateTime' | 'time';

const OPTIONS: Record<ZonedTimeFormat, Intl.DateTimeFormatOptions> = {
  dateTime: {day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23'},
  time: {hour: '2-digit', minute: '2-digit', hourCycle: 'h23'},
};

@Pipe({
    name: 'zonedTime',
    standalone: false
})
export class ZonedTimePipe implements PipeTransform {

  transform(value: Date | string | null | undefined, format: ZonedTimeFormat = 'dateTime', timeZone = 'Europe/Warsaw'): string {
    if (value === null || value === undefined || value === '') {
      return '';
    }
    const moment = value instanceof Date ? value : new Date(ZonedTimePipe.asUtc(value));
    if (Number.isNaN(moment.getTime())) {
      return '';
    }
    return new Intl.DateTimeFormat('pl-PL', {...OPTIONS[format], timeZone}).format(moment);
  }

  private static asUtc(value: string): string {
    return /(Z|[+-]\d\d:?\d\d)$/.test(value) ? value : `${value}Z`;
  }
}
