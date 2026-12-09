import {NgbDateToStringAdapter} from './datepicker-string-adapter';

describe('NgbDateToStringAdapter', () => {
  const adapter = new NgbDateToStringAdapter();

  describe('fromModel', () => {
    it('shows a local date-time string as its calendar day', () => {
      const localNoon = '2026-12-08T12:00:00';

      const result = adapter.fromModel(localNoon);

      expect(result).toEqual({year: 2026, month: 12, day: 8});
    });

    it('numbers January as month 1', () => {
      const newYear = '2026-01-01T12:00:00';

      const result = adapter.fromModel(newYear);

      expect(result).toEqual({year: 2026, month: 1, day: 1});
    });

    [null, ''].forEach(value => {
      it(`shows nothing for ${JSON.stringify(value)}`, () => {
        const result = adapter.fromModel(value);

        expect(result).toBeNull();
      });
    });
  });

  describe('toModel', () => {
    it('stores the picked day as a UTC date string at midnight', () => {
      const picked = {year: 2026, month: 12, day: 8};

      const result = adapter.toModel(picked);

      expect(result).toBe('Tue, 08 Dec 2026 00:00:00 GMT');
    });

    it('stores nothing when no day is picked', () => {
      const result = adapter.toModel(null);

      expect(result).toBeNull();
    });
  });
});
