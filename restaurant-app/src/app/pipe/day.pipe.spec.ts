import {DayPipe} from './day.pipe';

describe('DayPipe', () => {
  const pipe = new DayPipe();

  const days: [number, string][] = [
    [1, 'Poniedziałek'],
    [2, 'Wtorek'],
    [3, 'Środa'],
    [4, 'Czwartek'],
    [5, 'Piątek'],
    [6, 'Sobota'],
    [7, 'Niedziela'],
  ];
  days.forEach(([dayNr, name]) => {
    it(`shows day ${dayNr} as "${name}" (the week starts on Monday)`, () => {
      const result = pipe.transform(dayNr);

      expect(result).toBe(name);
    });
  });

  [0, 8].forEach(dayNr => {
    it(`throws "Invalid day number" for ${dayNr}, outside 1–7`, () => {
      const transform = () => pipe.transform(dayNr);

      expect(transform).toThrowError('Invalid day number');
    });
  });
});
