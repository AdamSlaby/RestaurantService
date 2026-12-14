import {OpeningHour} from '../../app/model/opening-hour';

/** A day's opening hours as the backend sends them: wall-clock times as zone-less strings. */
export type OpeningHourReply = Omit<OpeningHour, 'fromHour' | 'toHour'> & {fromHour: string; toHour: string};

/** Monday 10:00–22:00, as the backend sends it. */
export function anOpeningHour(overrides: Partial<OpeningHourReply> = {}): OpeningHourReply {
  return {
    hourId: 1,
    weekDayNr: 1,
    fromHour: '2026-12-14T10:00:00',
    toHour: '2026-12-14T22:00:00',
    ...overrides,
  };
}
