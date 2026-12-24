import { Type } from '../../app/model/meal/type';

/** A meal type as the backend sends it to a Polish user. */
export function aType(overrides: Partial<Type> = {}): Type {
	const { namePl = 'Zupy' } = overrides;

	return { id: 1, name: namePl, namePl, nameEn: 'Soups', ...overrides };
}
