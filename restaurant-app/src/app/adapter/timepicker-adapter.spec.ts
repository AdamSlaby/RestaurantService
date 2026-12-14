import {NgbTimeDateAdapter} from './timepicker-adapter';

describe('NgbTimeDateAdapter', () => {
  const adapter = new NgbTimeDateAdapter();

  describe('fromModel', () => {
    it('shows the time of day of a time stored in UTC, in every timezone', () => {
      const stored = new Date(Date.UTC(2026, 11, 8, 14, 30, 15));

      const result = adapter.fromModel(stored);

      expect(result).toEqual({hour: 14, minute: 30, second: 15});
    });

    it('shows nothing for a missing time', () => {
      const result = adapter.fromModel(null);

      expect(result).toBeNull();
    });
  });

  describe('toModel', () => {
    // Only the time of day is asserted: the date part comes from the real clock.
    it('stores the picked time as that time of day in UTC', () => {
      const picked = {hour: 14, minute: 30, second: 15};

      const result = adapter.toModel(picked);

      expect([result?.getUTCHours(), result?.getUTCMinutes(), result?.getUTCSeconds()]).toEqual([14, 30, 15]);
    });

    it('shows the picked time again after storing it', () => {
      const picked = {hour: 22, minute: 45, second: 0};

      const result = adapter.fromModel(adapter.toModel(picked));

      expect(result).toEqual(picked);
    });

    it('stores nothing when no time is picked', () => {
      const result = adapter.toModel(null);

      expect(result).toBeNull();
    });
  });
});
