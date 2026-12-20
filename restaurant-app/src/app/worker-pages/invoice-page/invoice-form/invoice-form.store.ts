import { computed, inject } from '@angular/core';

import { patchState, signalStore, withComputed, withHooks, withMethods, withState } from '@ngrx/signals';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { catchError, EMPTY, firstValueFrom, pipe, switchMap, tap } from 'rxjs';

import { Good } from '../../../model/invoice/good';
import { GoodView } from '../../../model/invoice/good-view';
import { Invoice } from '../../../model/invoice/invoice';
import { InvoiceView } from '../../../model/invoice/invoice-view';
import { Unit } from '../../../model/meal/unit';
import { IngredientService } from '../../../service/ingredient.service';
import { InvoiceService } from '../../../service/invoice.service';
import { UnitService } from '../../../service/unit.service';
import { SessionStore } from '../../../store/session.store';
import { ErrorUtility } from '../../../utility/error-utility';

/** The invoice number that stands for a new invoice. */
const NEW_INVOICE = '';

/** What the worker filled in on the invoice form, besides the goods. */
export interface InvoiceDraft {
	nr: string;
	date: Date | null;
	sellerName: string;
	buyerName: string;
	sellerCity: string;
	sellerStreet: string;
	sellerHouseNr: string;
	sellerFlatNr: string;
	sellerPostcode: string;
	buyerCity: string;
	buyerStreet: string;
	buyerHouseNr: string;
	buyerFlatNr: string;
	buyerPostcode: string;
	sellerNip: string;
	buyerNip: string;
	completionDate: Date | null;
	price: number | null;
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
	saving: boolean;
	saved: boolean;
	errors: Map<string, string>;
}

function invoiceOf(draft: InvoiceDraft, restaurantId: string | number | null, goods: Good[]): Invoice {
	return {
		nr: draft.nr,
		restaurantId,
		date: draft.date,
		buyerName: draft.buyerName,
		sellerName: draft.sellerName,
		buyerAddress: {
			city: draft.buyerCity,
			street: draft.buyerStreet,
			houseNr: draft.buyerHouseNr,
			flatNr: draft.buyerFlatNr,
			postcode: draft.buyerPostcode,
		},
		sellerAddress: {
			city: draft.sellerCity,
			street: draft.sellerStreet,
			houseNr: draft.sellerHouseNr,
			flatNr: draft.sellerFlatNr,
			postcode: draft.sellerPostcode,
		},
		buyerNip: draft.buyerNip,
		sellerNip: draft.sellerNip,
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
		saving: false,
		saved: false,
		errors: new Map(),
	})),
	withComputed(({ shownNr, invoice, names }) => ({
		isNew: computed(() => shownNr() === NEW_INVOICE),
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
											date: new Date(invoice.date),
											completionDate: new Date(invoice.completionDate),
										},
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
	withMethods((store) => ({
		/** The goods as the backend takes them, each ingredient found by its typed name; null when one is not found, with the reason in `errors`. */
		_goodsOf(goods: GoodView[]): Good[] | null {
			const ids = new Map([...(store.names() ?? [])].map(([ingredientId, name]) => [name, ingredientId]));
			const unknown = goods
				.map((good, index) => ({ index, found: ids.has((good.ingredient ?? '').toString().trim()) }))
				.filter((good) => !good.found);

			if (unknown.length > 0) {
				patchState(store, {
					errors: new Map(
						unknown.map((good) => [
							`goods[${good.index}].ingredientId`,
							'Nie znaleziono składnika o podanej nazwie.',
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
		save(draft: InvoiceDraft, rows: GoodView[]): Promise<boolean> {
			patchState(store, { errors: new Map<string, string>() });

			const goods = store._goodsOf(rows);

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

			patchState(store, { saving: true });

			return isNew
				? firstValueFrom(invoiceService.addInvoice(invoice)).then(() => {
						patchState(store, { saving: false, saved: true });

						return true;
					}, failed)
				: firstValueFrom(invoiceService.updateInvoice(invoice, store.savedNr())).then(() => {
						patchState(store, { saving: false, saved: true, savedNr: invoice.nr });

						return true;
					}, failed);
		},
	})),
	withHooks({
		onInit(store): void {
			store._loadNames();
			store._loadUnits();
		},
	}),
);
