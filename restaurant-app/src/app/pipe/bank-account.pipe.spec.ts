import {BankAccountPipe} from './bank-account.pipe';

describe('BankAccountPipe', () => {
  const pipe = new BankAccountPipe();

  const cases: [string, string, string][] = [
    ['groups a 26-digit account number as 2 + 4 + 4 + 4 + 4 + 4 + 4',
      '12345678901234567890123456', '12 3456 7890 1234 5678 9012 3456'],
    ['keeps an already grouped account number unchanged',
      '12 3456 7890 1234 5678 9012 3456', '12 3456 7890 1234 5678 9012 3456'],
    ['regroups an account number with irregular spaces',
      ' 1234 5678901234 567890123456 ', '12 3456 7890 1234 5678 9012 3456'],
    ['groups a number that ends in an incomplete group',
      '1234567', '12 3456 7'],
    ['leaves a two-digit number without spaces',
      '12', '12'],
    ['returns an empty string for an empty account number',
      '', ''],
  ];
  cases.forEach(([behaviour, input, expected]) => {
    it(`${behaviour}: "${input}" → "${expected}"`, () => {
      const result = pipe.transform(input);

      expect(result).toBe(expected);
    });
  });

  // BUG? A missing account number (for example while data is loading) throws
  // instead of rendering nothing.
  it('throws a TypeError when the account number is missing', () => {
    const missing = null as unknown as string;

    const transform = () => pipe.transform(missing);

    expect(transform).toThrowError(TypeError);
  });
});
