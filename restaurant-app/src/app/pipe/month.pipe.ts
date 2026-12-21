import { Pipe, PipeTransform } from '@angular/core';

const MONTHS = [
	'Styczeń',
	'Luty',
	'Marzec',
	'Kwiecień',
	'Maj',
	'Czerwiec',
	'Lipiec',
	'Sierpień',
	'Wrzesień',
	'Październik',
	'Listopad',
	'Grudzień',
];

@Pipe({ name: 'month' })
export class MonthPipe implements PipeTransform {
	public transform(value: number): unknown {
		return MONTHS[value - 1] ?? '';
	}
}
