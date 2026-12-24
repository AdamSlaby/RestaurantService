import { DeliveryTerms } from '../../app/model/restaurant/delivery-terms';

export function aDeliveryTerms(overrides: Partial<DeliveryTerms> = {}): DeliveryTerms {
	return { deliveryFee: 5, minimalDeliveryPrice: 30, ...overrides };
}
