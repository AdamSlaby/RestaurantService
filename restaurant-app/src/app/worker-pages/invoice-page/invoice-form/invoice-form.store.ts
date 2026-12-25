import { computed, inject } from '@angular/core';

import { patchState, signalStore, withComputed, withHooks, withMethods, withState } from '@ngrx/signals';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { catchError, EMPTY, firstValueFrom, pipe, switchMap, tap } from 'rxjs';

import { inEachLanguage } from '../../../i18n/in-each-language';
import { Address } from '../../../model/address';
import { Good } from '../../../model/invoice/good';
import { GoodView } from '../../../model/invoice/good-view';
import { Invoice } from '../../../model/invoice/invoice';
import { InvoiceView } from '../../../model/invoice/invoice-view';
import { SavedInvoice } from '../../../model/invoice/saved-invoice';
import { TaxRate } from '../../../model/invoice/tax-rate';
import { TaxType } from '../../../model/invoice/tax-type';
import { Unit } from '../../../model/meal/unit';
import { IngredientService } from '../../../service/ingredient.service';
import { InvoiceService } from '../../../service/invoice.service';
import { UnitService } from '../../../service/unit.service';
import { SessionStore } from '../../../store/session.store';
import { ErrorUtility } from '../../../utility/error-utility';

/** The invoice number that stands for a new invoice. */
const NEW_INVOICE = '';

/** The seller or the buyer as the form groups it; the backend takes them as `sellerName`, `sellerNip`, `sellerAddress`. */
export interface InvoiceParty {
	name: string;
	nip: string;
	address: Address;
}

/** A good as the form edits it: the ingredient by its name, the amounts as the number inputs hold them. */
export interface GoodDraft {
	ingredientId: number;
	ingredient: string;
	quantity: number | null;
	unitId: number;
	unitNetPrice: number | null;
	discount: number | null;
	netPrice: number | null;
	taxType: TaxType | null;
	taxPrice: number | null;
}

/** What the worker filled in on the invoice form. */
export interface InvoiceDraft {
	nr: string;
	date: Temporal.PlainDate | null;
	completionDate: Temporal.PlainDate | null;
	price: number | null;
	seller: InvoiceParty;
	buyer: InvoiceParty;
	goods: GoodDraft[];
}

/** A good's place on the invoice, from 1, and its ingredient. */
interface InvoiceLine {
	number: number;
	ingredientId: number;
}

interface InvoiceFormState {
	/** The invoice the details were opened for, or `NEW_INVOICE`. */
	shownNr: string;
	/** The number the invoice is saved under: the one opened, or the new one after it was renumbered. */
	savedNr: string;
	invoice: InvoiceView | null;
	/** The ingredients' names by id; null until they are loaded. */
	names: Map<number, string> | null;
	units: Unit[];
	taxRates: TaxRate[];
	/** The goods, as last loaded or saved, whose VAT is not the one their rate gives. */
	goodsWithDifferentTax: InvoiceLine[];
	saving: boolean;
	saved: boolean;
	errors: Map<string, string>;
}

/** The lines of the goods at these positions, from 0. */
function linesAt(positions: number[], goods: { ingredientId: number }[]): InvoiceLine[] {
	return goods
		.map((good, index) => ({ number: index + 1, ingredientId: good.ingredientId }))
		.filter((line) => positions.includes(line.number - 1));
}

function positionsWithDifferentTax(goods: GoodView[]): number[] {
	return goods.flatMap((good, index) => (good.taxDifferent ? [index] : []));
}

function invoiceOf(draft: InvoiceDraft, restaurantId: string | number | null, goods: Good[]): Invoice {
	return {
		nr: draft.nr,
		restaurantId,
		date: draft.date,
		buyerName: draft.buyer.name,
		sellerName: draft.seller.name,
		buyerAddress: draft.buyer.address,
		sellerAddress: draft.seller.address,
		buyerNip: draft.buyer.nip,
		sellerNip: draft.seller.nip,
		completionDate: draft.completionDate,
		price: draft.price ?? 0,
		goods,
	};
}

/** The invoice details beside the invoices list: one invoice loaded by number, or a new one, and saving it. */
export const InvoiceFormStore = signalStore(
	withState<InvoiceFormState>(() => ({
		shownNr: NEW_INVOICE,
		savedNr: NEW_INVOICE,
		invoice: null,
		names: null,
		units: [],
		taxRates: [],
		goodsWithDifferentTax: [],
		saving: false,
		saved: false,
		errors: new Map(),
	})),
	withComputed(({ shownNr, invoice, names, goodsWithDifferentTax }) => ({
		isNew: computed(() => shownNr() === NEW_INVOICE),
		/** The goods whose VAT differs, as "2. Mąka, 3. Cukier"; empty when there are none. */
		differentTax: computed(() =>
			goodsWithDifferentTax()
				.map((line) => `${line.number}. ${names()?.get(line.ingredientId) ?? ''}`.trim())
				.join(', '),
		),
		/** The loaded invoice's goods with their ingredients' names, once both are loaded. */
		goods: computed((): GoodView[] | null => {
			const byId = names();
			const shown = invoice();

			return shown === null
				? null
				: shown.goods.map((good) => ({ ...good, ingredient: byId?.get(good.ingredientId) }));
		}),
	})),
	withMethods((store, invoiceService = inject(InvoiceService)) => ({
		/** Shows the invoice with this number, or a new one; a later number cancels an earlier answer. */
		show: rxMethod<string>(
			pipe(
				tap((shownNr) =>
					patchState(store, {
						shownNr,
						savedNr: shownNr,
						invoice: null,
						goodsWithDifferentTax: [],
						saved: false,
						errors: new Map<string, string>(),
					}),
				),
				switchMap((shownNr) =>
					shownNr === NEW_INVOICE
						? EMPTY
						: invoiceService.getInvoice(shownNr).pipe(
								tap((invoice) =>
									patchState(store, {
										invoice: {
											...invoice,
											date: Temporal.PlainDate.from(invoice.date),
											completionDate: Temporal.PlainDate.from(invoice.completionDate),
										},
										goodsWithDifferentTax: linesAt(
											positionsWithDifferentTax(invoice.goods),
											invoice.goods,
										),
									}),
								),
								catchError(() => EMPTY),
							),
				),
			),
		),
	})),
	withMethods((store) => {
		const ingredientService = inject(IngredientService);
		const unitService = inject(UnitService);

		return {
			_loadNames: rxMethod<void>(
				pipe(
					switchMap(() =>
						ingredientService.getAllIngredientsMap().pipe(
							tap((names) =>
								patchState(store, {
									names: new Map(
										Object.entries(names).map(([ingredientId, name]) => [
											Number(ingredientId),
											name,
										]),
									),
								}),
							),
							catchError(() => EMPTY),
						),
					),
				),
			),
			_loadUnits: rxMethod<void>(
				pipe(
					switchMap(() =>
						unitService.getAllInvoiceUnits().pipe(
							tap((units) => patchState(store, { units })),
							catchError(() => EMPTY),
						),
					),
				),
			),
		};
	}),
	withMethods((store, invoiceService = inject(InvoiceService)) => ({
		_loadTaxRates: rxMethod<void>(
			pipe(
				switchMap(() =>
					invoiceService.getTaxRates().pipe(
						tap((taxRates) => patchState(store, { taxRates })),
						catchError(() => EMPTY),
					),
				),
			),
		),
	})),
	withMethods((store) => ({
		/** The goods as the backend takes them, each ingredient found by its typed name; null when one is not found, with the reason in `errors`. */
		_goodsOf(goods: GoodDraft[]): Good[] | null {
			const ids = new Map([...(store.names() ?? [])].map(([ingredientId, name]) => [name, ingredientId]));
			const unknown = goods
				.map((good, index) => ({ index, found: ids.has((good.ingredient ?? '').toString().trim()) }))
				.filter((good) => !good.found);

			if (unknown.length > 0) {
				patchState(store, {
					errors: new Map(
						unknown.map((good) => [
							`goods[${good.index}].ingredientId`,
							'invoices.goods.ingredient.notFound',
						]),
					),
				});

				return null;
			}

			return goods.map((good) => ({
				ingredientId: ids.get((good.ingredient ?? '').toString().trim()) ?? good.ingredientId,
				quantity: good.quantity,
				unitId: good.unitId,
				unitNetPrice: good.unitNetPrice,
				discount: good.discount,
				netPrice: good.netPrice,
				taxType: good.taxType,
				taxPrice: good.taxPrice,
			}));
		},
	})),
	withMethods((store, invoiceService = inject(InvoiceService), session = inject(SessionStore)) => ({
		/** Adds the new invoice or changes the shown one; false, with the reasons in `errors`, when it fails. */
		save(draft: InvoiceDraft): Promise<boolean> {
			patchState(store, { errors: new Map<string, string>() });

			const goods = store._goodsOf(draft.goods);

			if (goods === null) {
				return Promise.resolve(false);
			}

			const isNew = store.isNew();
			const invoice = invoiceOf(
				draft,
				isNew ? session.chosenRestaurant() : (store.invoice()?.restaurantId ?? null),
				goods,
			);
			const failed = (error: unknown): boolean => {
				patchState(store, { saving: false, saved: false, errors: ErrorUtility.fieldErrors(error) });

				return false;
			};

			const succeeded = (answer: SavedInvoice): boolean => {
				patchState(store, {
					saving: false,
					saved: true,
					savedNr: isNew ? store.savedNr() : invoice.nr,
					goodsWithDifferentTax: linesAt(answer.goodsWithDifferentTax, goods),
				});

				return true;
			};

			patchState(store, { saving: true });

			return firstValueFrom(
				isNew ? invoiceService.addInvoice(invoice) : invoiceService.updateInvoice(invoice, store.savedNr()),
			).then(succeeded, failed);
		},
	})),
	withHooks({
		onInit(store): void {
			store._loadNames();
			store._loadUnits(inEachLanguage(() => undefined));
			store._loadTaxRates();
		},
	}),
);
