import { TaxType } from './tax-type';

export interface Good {
	ingredientId: number;
	quantity: number | null;
	unitId: number;
	unitNetPrice: number | null;
	discount: number | null;
	netPrice: number | null;
	taxType: TaxType | null;
	taxPrice: number | null;
}
