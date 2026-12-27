import { TaxType } from './tax-type';

export interface GoodView {
	id: number;
	ingredientId: number;
	ingredient?: string;
	quantity: number;
	unitId: number;
	unitNetPrice: number;
	discount: number;
	netPrice: number;
	taxType: TaxType | null;
	taxPrice: number;
	/** Whether the VAT is not the one its rate gives. */
	taxDifferent: boolean;
}
