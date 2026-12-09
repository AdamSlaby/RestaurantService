import {NgbTimeDateAdapter} from './timepicker-adapter';

describe('NgbTimeDateAdapter', () => {
  const adapter = new NgbTimeDateAdapter();

  describe('fromModel', () => {
    it('shows the local time of day of a Date', () => {
      const afternoon = new Date(2026, 11, 8, 14, 30, 15);

      const result = adapter.fromModel(afternoon);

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

    it('stores nothing when no time is picked', () => {
      const result = adapter.toModel(null);

      expect(result).toBeNull();
    });
  });
});
