import { Type } from '../../app/model/meal/type';

/** A meal type as the backend sends it to a Polish user. */
export function aType(overrides: Partial<Type> = {}): Type {
	const names = { PL: 'Zupy', EN: 'Soups', ...overrides.names };

	return {
		id: 1,
		name: names.PL,
		imageUrl: 'http://localhost:9000/menu/image/type-soups.jpg',
		onMenu: true,
		...overrides,
		names,
	};
}
