/** The backend's answer to a saved invoice. */
export interface SavedInvoice {
	/** The positions, from 0, of the sent goods whose VAT is not the one their rate gives. */
	goodsWithDifferentTax: number[];
}
