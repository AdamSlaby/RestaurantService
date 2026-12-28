/** A filter draft without its empty entries: text left empty and unset choices are not sent, as before any was typed. */
export function withoutEmpty<T extends object>(draft: T): Partial<T> {
	const kept: Partial<T> = {};

	for (const key in draft) {
		const value = draft[key];

		if (Object.hasOwn(draft, key) && value !== '' && value != null) {
			kept[key] = value;
		}
	}

	return kept;
}

/** Whether any of these filters is set, so rows may be left out of the list. */
export function isNarrowed(filters: object): boolean {
	return Object.keys(withoutEmpty(filters)).length > 0;
}

/** The text of the input or select an event came from. */
export function textOf(event: Event): string {
	const target = event.target;

	return target instanceof HTMLInputElement || target instanceof HTMLSelectElement ? target.value : '';
}

/** The number in the number input an event came from; null while it is empty or holds no number. */
export function numberOf(event: Event): number | null {
	const target = event.target;

	return target instanceof HTMLInputElement && !Number.isNaN(target.valueAsNumber) ? target.valueAsNumber : null;
}
