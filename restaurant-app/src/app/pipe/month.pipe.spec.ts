import { TestBed } from '@angular/core/testing';

import { translationsIn } from '../../testing/translations';
import { MonthPipe } from './month.pipe';

describe('MonthPipe', () => {
	let pipe: MonthPipe;

	beforeEach(async () => {
		await translationsIn({});
		pipe = TestBed.runInInjectionContext(() => new MonthPipe());
	});

	const months: [number, string][] = [
		[1, 'Styczeń'],
		[2, 'Luty'],
		[3, 'Marzec'],
		[4, 'Kwiecień'],
		[5, 'Maj'],
		[6, 'Czerwiec'],
		[7, 'Lipiec'],
		[8, 'Sierpień'],
		[9, 'Wrzesień'],
		[10, 'Październik'],
		[11, 'Listopad'],
		[12, 'Grudzień'],
	];

	months.forEach(([monthNr, name]) => {
		it(`shows month ${monthNr} as "${name}" (January is 1)`, () => {
			const result = pipe.transform(monthNr);

			expect(result).toBe(name);
		});
	});

	[0, 13].forEach((monthNr) => {
		it(`shows an empty string for ${monthNr}, outside 1–12`, () => {
			const result = pipe.transform(monthNr);

			expect(result).toBe('');
		});
	});
});
