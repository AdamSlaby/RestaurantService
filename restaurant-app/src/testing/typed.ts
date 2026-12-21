/** The value as the kind a test expects (an element, `FormData`); fails the test, naming what it found, when it is another. */
export function asInstance<T>(value: unknown, kind: abstract new (...args: never[]) => T): T {
	if (value instanceof kind) {
		return value;
	}

	const found = value instanceof Element ? `<${value.tagName.toLowerCase()}>` : String(value);

	throw new Error(`Expected ${kind.name}, found ${found}`);
}

/** The value at `path` in a request body as the backend received it (field names, array indexes); undefined when it has none. */
export function fieldOf(body: unknown, ...path: (string | number)[]): unknown {
	return path.reduce<unknown>((value, step) => {
		if (Array.isArray(value) && typeof step === 'number') {
			return value.at(step);
		}

		return typeof value === 'object' && value !== null
			? new Map<string, unknown>(Object.entries(value)).get(String(step))
			: undefined;
	}, body);
}

/** The value as an array, for mapping over a list in a request body; empty when it is no array. */
export function itemsOf(value: unknown): unknown[] {
	return Array.isArray(value) ? value : [];
}

/** The keys of a test's value object, typed as its keys. */
export function keysOf<T extends object>(value: T): Extract<keyof T, string>[] {
	return Object.keys(value).filter((key): key is Extract<keyof T, string> => key in value);
}

/** What a form field shows: the value of an input, a text area or a list; fails the test for any other element. */
export function shownValue(element: Element): string {
	if (
		element instanceof HTMLInputElement ||
		element instanceof HTMLTextAreaElement ||
		element instanceof HTMLSelectElement
	) {
		return element.value;
	}

	throw new Error(`Expected a form field, found <${element.tagName.toLowerCase()}>`);
}
