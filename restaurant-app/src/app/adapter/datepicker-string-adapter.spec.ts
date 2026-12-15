import {NgbDateToStringAdapter} from './datepicker-string-adapter';

describe('NgbDateToStringAdapter', () => {
  const adapter = new NgbDateToStringAdapter();

  describe('fromModel', () => {
    it('shows a day stored as a UTC date string at midnight as that day in every timezone', () => {
      const utcMidnight = 'Tue, 08 Dec 2026 00:00:00 GMT';

      const result = adapter.fromModel(utcMidnight);

      expect(result).toEqual({year: 2026, month: 12, day: 8});
    });

    it('numbers January as month 1', () => {
      const newYear = 'Thu, 01 Jan 2026 00:00:00 GMT';

      const result = adapter.fromModel(newYear);

      expect(result).toEqual({year: 2026, month: 1, day: 1});
    });

    it('shows the picked day again after storing it', () => {
      const picked = {year: 2026, month: 12, day: 8};

      const result = adapter.fromModel(adapter.toModel(picked));

      expect(result).toEqual(picked);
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
