import {PhonePipe} from './phone.pipe';

describe('PhonePipe', () => {
  const pipe = new PhonePipe();

  const formatted: [string, string, string][] = [
    ['formats a Polish mobile number in groups of three', '512345678', '512 345 678'],
    ['formats a Polish landline number with its area code', '221234567', '22 123 45 67'],
    ['drops the +48 country code from a Polish number', '+48512345678', '512 345 678'],
  ];
  formatted.forEach(([behaviour, input, expected]) => {
    it(`${behaviour}: "${input}" → "${expected}"`, () => {
      const result = pipe.transform(input, 'PL');

      expect(result).toBe(expected);
    });
  });

  it('formats a phone number given as a number, not a string', () => {
    const numericPhone = 512345678 as unknown as string;

    const result = pipe.transform(numericPhone, 'PL');

    expect(result).toBe('512 345 678');
  });

  const unchanged: [string, string, string][] = [
    ['text that is not a phone number', 'brak numeru', 'PL'],
    ['an empty value', '', 'PL'],
    ['a number with an unknown country code', '512345678', 'XX'],
  ];
  unchanged.forEach(([description, input, country]) => {
    it(`shows ${description} unchanged: "${input}"`, () => {
      const result = pipe.transform(input, country);

      expect(result).toBe(input);
    });
  });
});
