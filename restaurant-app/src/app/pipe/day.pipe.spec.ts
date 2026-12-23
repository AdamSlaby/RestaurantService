import { TestBed } from '@angular/core/testing';

import { translationsIn } from '../../testing/translations';
import { DayPipe } from './day.pipe';

describe('DayPipe', () => {
	let pipe: DayPipe;

	beforeEach(async () => {
		await translationsIn({});
		pipe = TestBed.runInInjectionContext(() => new DayPipe());
	});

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

	[0, 8].forEach((dayNr) => {
		it(`throws "Invalid day number" for ${dayNr}, outside 1–7`, () => {
			const transform = (): unknown => pipe.transform(dayNr);

			expect(transform).toThrow('Invalid day number');
		});
	});
});
