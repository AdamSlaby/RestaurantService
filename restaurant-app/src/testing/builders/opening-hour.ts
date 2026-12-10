import {OpeningHour} from '../../app/model/opening-hour';

/** Monday 10:00–22:00, as the backend sends it: wall-clock times without a zone. */
export function anOpeningHour(overrides: Partial<Record<keyof OpeningHour, unknown>> = {}): OpeningHour {
  return {
    hourId: 1,
    weekDayNr: 1,
    fromHour: '2026-12-14T10:00:00',
    toHour: '2026-12-14T22:00:00',
    ...overrides,
  } as unknown as OpeningHour;
}
