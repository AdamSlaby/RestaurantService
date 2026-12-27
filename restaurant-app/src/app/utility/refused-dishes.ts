const DISH_FIELD = /^orders\[(\d+)]\./;

/** A dish of an order the backend refused, with the reason. */
export interface RefusedDish {
	name: string;
	message: string;
}

/** Sorts out an order's refusals: single dishes (`orders[1].dishId`), named by their place in the sent order, and the rest. */
export function dishRefusals(
	refusals: ReadonlyMap<string, string>,
	sent: readonly { name: string }[],
): { errors: Map<string, string>; refusedDishes: RefusedDish[] } {
	const errors = new Map<string, string>();
	const refusedDishes: RefusedDish[] = [];

	refusals.forEach((message, field) => {
		const dish = sent.at(Number(DISH_FIELD.exec(field)?.[1] ?? sent.length));

		if (dish) {
			refusedDishes.push({ name: dish.name, message });
		} else {
			errors.set(field, message);
		}
	});

	return { errors, refusedDishes };
}
