export enum OrderType {
	ONLINE = 'ONLINE',
	RESTAURANT = 'RESTAURANT',
	ALL = 'ALL',
}

/** The text key of each order type. */
export const ORDER_TYPE_LABELS: Record<OrderType, string> = {
	[OrderType.ONLINE]: 'shared.orderType.online',
	[OrderType.RESTAURANT]: 'shared.orderType.restaurant',
	[OrderType.ALL]: 'shared.orderType.all',
};
