# Unit tests

Unit tests cover pure logic: validators, pipes, utilities, datepicker/timepicker
adapters, and services with logic of their own (`BasketService`). Services that only
forward calls to the backend get no unit tests; the flow tests cover them.

The examples below are the approved shape. They are written out here on purpose instead
of pointing at spec files, which move and change. When a real spec and this file
disagree, this file wins; fix the spec or raise it with the owner.

## File and structure

- The spec sits next to its source: `foo.ts` → `foo.spec.ts`.
- `describe` follows what is tested:

  | Under test | Structure |
  |---|---|
  | Class (utility, adapter, service) | `describe('ClassName')` → `describe('methodOrProperty')` → `it` |
  | Pipe (only ever `transform`) | `describe('PipeName')` → `it` |
  | Plain function | `describe('functionName')` → `it` |

  State read through a property gets its own `describe('property')`.

  ```ts
  describe('BasketService', () => {
    let basket: BasketService;

    beforeEach(() => {
      basket = new BasketService();
    });

    describe('basket', () => {
      it('is empty when the service is created', () => { … });
    });

    describe('addOrder', () => {
      it('keeps different dishes as separate orders', () => { … });
    });
  });

  describe('DayPipe', () => {          // pipe: no describe('transform')
    const pipe = new DayPipe();

    it('shows day 1 as "Poniedziałek" (the week starts on Monday)', () => { … });
  });
  ```
- Create the unit under test with `new` when it has no dependencies
  (`new BankAccountPipe()`); no TestBed for pure logic.

## Names

- A sentence stating the behaviour, read after the `describe` names:
  `BasketService addOrder adds to the existing order when the same dish is added again, at the unit price already in the basket`.
- For table rows, put input and output in the name: `` `${behaviour}: "${input}" → "${expected}"` ``.
  This is the one place where Polish UI text appears in a name (`shows day 1 as
  "Poniedziałek"`): the name and the assertion come from the same row, so they cannot
  drift apart. Everywhere else, names are English and UI text stays in assertions.

## Arrange, act, assert

Three blocks separated by one blank line. No `// given` / `// when` / `// then`.

```ts
it('stores the picked day', () => {
  const picked = {year: 2026, month: 12, day: 8};

  const result = adapter.toModel(picked);

  expect(result?.toString()).toBe('2026-12-08');
});
```

- The act line assigns `const result = …`, and the assertion reads `result`.
- Nothing to arrange (a missing value) → act and assert only:
  `const result = adapter.fromModel(null);` blank line `expect(result).toBeNull();`
- Expected exceptions: `const transform = () => pipe.transform(dayNr);` then
  `expect(transform).toThrowError('Invalid day number');`
- No `if`, loops or `try/catch` inside a test body.

## Table-driven cases

Use tables for validators, pipes and formatters. The table and `forEach` sit in the
`describe` body and generate one named `it` per row; the test body stays plain.

```ts
const rejected: [unknown, string][] = [
  ['44051401358', 'a PESEL with a wrong check digit'],
  ['', 'an empty value'],
  [null, 'a missing value'],
];
rejected.forEach(([pesel, description]) => {
  it(`rejects ${JSON.stringify(pesel)}, ${description}`, () => {
    const result = validate(pesel);

    expect(result).toEqual(INVALID);
  });
});
```

Cover the boundaries, not one happy value: empty, missing, minimum, maximum, one past
the maximum, malformed. For a date rule: yesterday, today, tomorrow, previous month,
previous year, next year.

## Assertions

- `toEqual` for objects and arrays, `toBe` for primitives, compared as whole values.
  A `toEqual` on the full object also proves no extra fields are present.
- Spies: assert the exact arguments, or the count for "does nothing".

  ```ts
  it('smoothly scrolls the element with the given id into view', () => {
    const scroll = spyOn(section, 'scrollIntoView');

    HtmlUtility.scrollIntoView(SECTION_ID);

    expect(scroll.calls.allArgs()).toEqual([[{behavior: 'smooth'}]]);
  });
  ```
- Observables: record what each emission contained at the moment it was emitted.
  If the source emits the same mutable instance each time, copy it in the subscriber:

  ```ts
  function recordBasketEmissions(): Order[][] {
    const emissions: Order[][] = [];
    basket.basket$.subscribe(map => emissions.push([...map.values()].map(order => ({...order}))));
    return emissions;
  }

  it('notifies basket$ subscribers on subscribe and after every added dish', () => {
    const emissions = recordBasketEmissions();

    basket.addOrder(aDishOrderView({id: 7, name: 'Żurek', amount: 2, price: 18}));

    expect(emissions).toEqual([[], [{dishId: 7, name: 'Żurek', amount: 2, price: 36}]]);
  });
  ```
- A negative assertion must not pass vacuously; pair "X is absent" with a positive
  check that the thing under test actually ran.

## Test data

- Builders live in `src/testing/builders`, one file per model, named `aX` / `anX`,
  taking `Partial<X>` overrides over realistic defaults (Polish dish names, prices in PLN):

  ```ts
  export function aDishOrderView(overrides: Partial<DishOrderView> = {}): DishOrderView {
    return {
      id: 1,
      imageUrl: 'https://example.test/pierogi.jpg',
      name: 'Pierogi ruskie',
      type: 'Danie główne',
      ingredients: 'ciasto, ziemniaki, twaróg, cebula',
      amount: 1,
      price: 25,
      ...overrides,
    };
  }
  ```
- A test spells out only the values its assertion depends on:
  `aDishOrderView({id: 7, name: 'Żurek', amount: 2, price: 18})`.

## Constants and names inside a spec

- `UPPER_CASE` for fixed values shared by several tests or tying setup to a test:
  `INVALID`, `SECTION_ID`.
- `camelCase` for objects and fakes: `pipe`, `adapter`, `calendar`, `validate`.
- A literal used once stays inline when the literal itself is the point
  (`HtmlUtility.scrollIntoView('missing')`).

## Time and timezones

- Never read the real clock in a test. Pass a fake collaborator instead:
  `const calendar = {getToday: () => new NgbDate(2026, 12, 8)} as NgbCalendar;`
- Days, times and moments are `Temporal` values: a day, a time or a restaurant's clock
  time has no zone, a moment is an instant shown in the restaurant's zone. Build them from
  text (`Temporal.PlainDate.from('2026-12-08')`) and compare them with `toEqual`, or as
  text; no assertion may depend on the browser's zone.
- A page that asks for the current day or time gets it from the fake clock (`now` of the
  app renderer), which `Temporal.Now` follows too.
- After writing date tests, run the suite under `TZ=America/New_York` and
  `TZ=Pacific/Auckland` as well as the local zone (Europe/Warsaw); CI runs UTC.
- If the code reads the real clock and cannot take a fake without a production change,
  assert only the deterministic part and say so in one line:
  `// Only the time of day is asserted: the date part comes from the real clock.`
  Report it; do not change production code in a test step.

## Current behaviour and `// BUG?`

Tests describe what the code does today. When today's behaviour looks wrong, write the
test for it anyway, put the reason above it, and list it in the report:

```ts
// BUG? A missing account number (for example while data is loading) throws
// instead of rendering nothing.
it('throws a TypeError when the account number is missing', () => { … });
```

The owner decides on a fix. The fix is its own `fix(scope):` commit after the test
commit, and it rewrites that test to the corrected behaviour, here:

```ts
[null, undefined].forEach(missing => {
  it(`shows nothing when the account number is ${missing}, for example while data is loading`, () => {
    const result = pipe.transform(missing);

    expect(result).toBe('');
  });
});
```

## Comments

Comment only what a reader cannot see from the code: why an assertion is partial, why
emissions are copied, why a `// BUG?` test asserts wrong-looking behaviour.

## Runner specifics

Use the Vitest globals (`describe`, `it`, `beforeEach`, `afterEach`, `expect`,
`vi.spyOn`) and the standard matchers. No `fakeAsync`, no custom matchers, no
`expect.objectContaining` when the whole value can be compared. Unit tests run on real
timers; only flow tests use the fake clock (`renderApp`, see the flow test reference).
