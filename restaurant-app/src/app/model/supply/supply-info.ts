export interface SupplyInfo {
	restaurantId: number;
	ingredientId: number;
	ingredientName?: string;
	quantity: number;
	unitId: number;
}

/** A row of the stock as the worker saves it: the quantity is null when the field was emptied. */
export interface SupplyChange extends Omit<SupplyInfo, 'quantity'> {
	quantity: number | null;
}
