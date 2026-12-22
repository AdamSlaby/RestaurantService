/** A filter draft without its empty entries: text left empty and unset choices are not sent, as before any was typed. */
export function withoutEmpty<T extends object>(draft: T): Partial<T> {
	const kept: Partial<T> = {};

	for (const key in draft) {
		const value = draft[key];

		if (Object.hasOwn(draft, key) && value !== '' && value !== null && value !== undefined) {
			kept[key] = value;
		}
	}

	return kept;
}
