import { Type } from '../meal/type';

/** A meal type as the public pages show it: a section of the menu and a tab of the order page. */
export interface DishSection {
	typeId: number;
	/** The section's id on the menu page, which the header's links lead to. */
	anchor: string;
	image: string;
	/** The type's name in the user's language; null until the types are loaded. */
	name: string | null;
	/** The text shown while there is no name. */
	fallback: string;
}

/** The types the database starts with, by their ids; each has a section even without dishes. */
const FIRST_SECTIONS: readonly Omit<DishSection, 'name'>[] = [
	{ typeId: 1, anchor: 'soup', image: 'assets/soup-image.jpg', fallback: 'shared.dishTypes.soups' },
	{ typeId: 2, anchor: 'main-dish', image: 'assets/main_dish_image.jpg', fallback: 'shared.dishTypes.mainDishes' },
	{ typeId: 3, anchor: 'fish', image: 'assets/fish_image.jpg', fallback: 'shared.dishTypes.fish' },
	{ typeId: 4, anchor: 'salad', image: 'assets/salad-image.jpg', fallback: 'shared.dishTypes.salads' },
	{ typeId: 5, anchor: 'dessert', image: 'assets/dessert_image.jpg', fallback: 'shared.dishTypes.desserts' },
	{ typeId: 6, anchor: 'beverage', image: 'assets/beverage-picture.jpg', fallback: 'shared.dishTypes.beverages' },
];

const ADDED_TYPE_IMAGE = 'assets/table.jpg';

/** The first types' sections, then one for each type added later that has a dish among `dishes`. */
export function dishSections(types: readonly Type[], dishes: readonly { typeId: number }[]): DishSection[] {
	const names = new Map(types.map((type) => [type.id, type.name]));
	const firstIds = new Set(FIRST_SECTIONS.map(({ typeId }) => typeId));
	const usedIds = new Set(dishes.map((dish) => dish.typeId));
	const added = types
		.filter(({ id }) => !firstIds.has(id) && usedIds.has(id))
		.sort((first, second) => first.id - second.id)
		.map(({ id }) => ({ typeId: id, anchor: `type-${id}`, image: ADDED_TYPE_IMAGE, fallback: '' }));

	return [...FIRST_SECTIONS, ...added].map((shown) => ({ ...shown, name: names.get(shown.typeId) ?? null }));
}
