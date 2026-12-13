import {NgbDateToDateAdapter} from './datepicker-date-adapter';

describe('NgbDateToDateAdapter', () => {
  const adapter = new NgbDateToDateAdapter();

  describe('fromModel', () => {
    it('shows a day stored as UTC midnight as that day in every timezone', () => {
      const stored = new Date(Date.UTC(2026, 11, 8));

      const result = adapter.fromModel(stored);

      expect(result).toEqual({year: 2026, month: 12, day: 8});
    });

    it('numbers January as month 1', () => {
      const newYear = new Date(Date.UTC(2026, 0, 1));

      const result = adapter.fromModel(newYear);

      expect(result).toEqual({year: 2026, month: 1, day: 1});
    });

    it('passes a value that is already a date struct through unchanged', () => {
      const struct = {year: 2026, month: 12, day: 8};

      const result = adapter.fromModel(struct as unknown as Date);

      expect(result).toBe(struct);
    });

    it('shows nothing for a missing date', () => {
      const result = adapter.fromModel(null);

      expect(result).toBeNull();
    });
  });

  describe('toModel', () => {
    it('stores the picked day as a Date at midnight UTC', () => {
      const picked = {year: 2026, month: 12, day: 8};

      const result = adapter.toModel(picked);

      expect(result?.toISOString()).toBe('2026-12-08T00:00:00.000Z');
    });

    it('shows the picked day again after storing it', () => {
      const picked = {year: 2026, month: 3, day: 1};

      const result = adapter.fromModel(adapter.toModel(picked));

      expect(result).toEqual(picked);
    });

    it('stores nothing when no day is picked', () => {
      const result = adapter.toModel(null);

      expect(result).toBeNull();
    });
  });
});
