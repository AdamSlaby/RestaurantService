/** Everything in `storage` as one object, so a test can compare it as a whole value. */
export function contentsOf(storage: Storage): Record<string, string> {
	const keys = Array.from({ length: storage.length }, (_, i) => storage.key(i)).filter(
		(key): key is string => key !== null,
	);

	return Object.fromEntries(keys.map((key) => [key, storage.getItem(key) ?? '']));
}
