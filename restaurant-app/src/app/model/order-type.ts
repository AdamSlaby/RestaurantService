export enum OrderType {
	ONLINE = 'ONLINE',
	RESTAURANT = 'RESTAURANT',
	ALL = 'ALL',
}

/** What the app shows for each order type. */
export const ORDER_TYPE_LABELS: Record<OrderType, string> = {
	[OrderType.ONLINE]: 'Online',
	[OrderType.RESTAURANT]: 'W restauracji',
	[OrderType.ALL]: 'Wszystkie',
};
