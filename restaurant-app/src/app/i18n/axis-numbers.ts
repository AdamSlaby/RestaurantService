import { computed, inject, Signal } from '@angular/core';

import { numberFormat } from './formats';
import { LanguageService } from './language.service';

/**
 * The formatter of a chart axis' numbers in the current language; a new one after a language change, so the chart
 * draws its axis again. Call it in an injection context.
 */
export function axisNumbers(): Signal<(value: number) => string> {
	const { locale } = inject(LanguageService);

	return computed(() => {
		const format = numberFormat(locale(), { useGrouping: 'always' });

		return (value: number) => format.format(value);
	});
}
