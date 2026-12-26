import { Type } from '../../app/model/meal/type';

/** A meal type as the backend sends it to a Polish user. */
export function aType(overrides: Partial<Type> = {}): Type {
	const names = { PL: 'Zupy', EN: 'Soups', ...overrides.names };

	return { id: 1, name: names.PL, ...overrides, names };
}
