import { Component, effect, inject, input, output, signal, untracked } from '@angular/core';
import {
	apply,
	FieldTree,
	form,
	FormField,
	FormRoot,
	min,
	required,
	SchemaPathTree,
	validate,
} from '@angular/forms/signals';

import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faFileInvoice, faXmark } from '@fortawesome/free-solid-svg-icons';
import { NgbDateAdapter, NgbInputDatepicker } from '@ng-bootstrap/ng-bootstrap';

import { NgbDateToDateAdapter } from '../../../adapter/datepicker-date-adapter';
import { addressSchema } from '../../../forms/address-schema';
import { notLongerThan, requiredMatching } from '../../../forms/rules';
import { serverErrors } from '../../../forms/server-errors';
import { GoodView } from '../../../model/invoice/good-view';
import { InvoiceView } from '../../../model/invoice/invoice-view';
import { RegexPattern } from '../../../model/regex-pattern';
import { CalendarToggleComponent } from '../../../shared/calendar-toggle/calendar-toggle.component';
import { FieldErrorsComponent } from '../../../shared/field-errors/field-errors.component';
import { InvoiceGoodsComponent } from '../invoice-goods/invoice-goods.component';
import { InvoicePartyComponent } from '../invoice-party/invoice-party.component';
import { GoodDraft, InvoiceDraft, InvoiceFormStore, InvoiceParty } from './invoice-form.store';

/** The messages of one party's fields; written out per party, as the grammar of each name differs. */
interface PartyMessages {
	nameRequired: string;
	nameTooLong: string;
	nipRequired: string;
	nipInvalid: string;
}

const NO_PARTY: InvoiceParty = {
	name: '',
	nip: '',
	address: { city: '', street: '', houseNr: '', flatNr: '', postcode: '' },
};

/** A new invoice: nothing filled in, no goods. */
const NEW_INVOICE_DRAFT: InvoiceDraft = {
	nr: '',
	date: null,
	completionDate: null,
	price: null,
	seller: NO_PARTY,
	buyer: NO_PARTY,
	goods: [],
};

function partyRules(path: SchemaPathTree<InvoiceParty>, messages: PartyMessages): void {
	required(path.name, { message: messages.nameRequired });
	notLongerThan(path.name, 65, messages.nameTooLong);
	requiredMatching(path.nip, RegexPattern.NIP, { required: messages.nipRequired, invalid: messages.nipInvalid });
	apply(path.address, addressSchema);
}

/** A good loaded with the invoice, as the form edits it. */
function goodDraftOf(good: GoodView): GoodDraft {
	return {
		ingredientId: good.ingredientId,
		ingredient: good.ingredient ?? '',
		quantity: good.quantity,
		unitId: good.unitId,
		unitNetPrice: good.unitNetPrice,
		discount: good.discount,
		netPrice: good.netPrice,
		taxType: good.taxType,
		taxPrice: good.taxPrice,
	};
}

/** The loaded invoice and its goods as the form holds them. */
function draftOf(invoice: InvoiceView, goods: GoodView[]): InvoiceDraft {
	return {
		nr: invoice.nr,
		date: invoice.date,
		completionDate: invoice.completionDate,
		price: invoice.price,
		seller: { name: invoice.sellerName, nip: invoice.sellerNip, address: invoice.sellerAddress },
		buyer: { name: invoice.buyerName, nip: invoice.buyerNip, address: invoice.buyerAddress },
		goods: goods.map((good) => goodDraftOf(good)),
	};
}

/** The backend's names of a party's fields (`sellerName`, `sellerAddress.city` …), with the field that shows them. */
function partyFields(key: 'seller' | 'buyer', party: FieldTree<InvoiceParty>): Record<string, FieldTree<unknown>> {
	return {
		[`${key}Name`]: party.name,
		[`${key}Nip`]: party.nip,
		[`${key}Address.city`]: party.address.city,
		[`${key}Address.street`]: party.address.street,
		[`${key}Address.houseNr`]: party.address.houseNr,
		[`${key}Address.flatNr`]: party.address.flatNr,
		[`${key}Address.postcode`]: party.address.postcode,
	};
}

/** The backend's names of each good's fields (`goods[0].quantity` …), with the field that shows them. */
function goodFields(field: FieldTree<InvoiceDraft>, count: number): Record<string, FieldTree<unknown>> {
	const names = ['quantity', 'unitId', 'unitNetPrice', 'discount', 'netPrice', 'taxType', 'taxPrice'] as const;
	const entries = Array.from({ length: count }, (_good, i): [string, FieldTree<unknown>][] => {
		const good = field.goods[i];

		return [
			[`goods[${i}].ingredientId`, good.ingredient],
			...names.map((name): [string, FieldTree<unknown>] => [`goods[${i}].${name}`, good[name]]),
		];
	});

	return Object.fromEntries(entries.flat());
}

@Component({
	selector: 'app-invoice-form',
	templateUrl: './invoice-form.component.html',
	providers: [InvoiceFormStore, { provide: NgbDateAdapter, useClass: NgbDateToDateAdapter }],
	imports: [
		FieldErrorsComponent,
		CalendarToggleComponent,
		FaIconComponent,
		FormRoot,
		FormField,
		NgbInputDatepicker,
		InvoicePartyComponent,
		InvoiceGoodsComponent,
	],
})
export class InvoiceFormComponent {
	protected readonly store = inject(InvoiceFormStore);

	public readonly invoiceNr = input.required<string>();
	public readonly closeInvoiceDetails = output<void>();
	public readonly saved = output<void>();

	protected faXmark = faXmark;
	protected faFileInvoice = faFileInvoice;

	private readonly draft = signal<InvoiceDraft>(NEW_INVOICE_DRAFT);
	protected readonly invoiceForm = form(
		this.draft,
		(path) => {
			required(path.nr, { message: 'Numer faktury jest wymagany' });
			notLongerThan(path.nr, 20, 'Numer faktury nie może przekraczać 20 znaków');
			required(path.date, { message: 'Data wystawienia faktury jest wymagana' });
			required(path.completionDate, { message: 'Data realizacji faktury jest wymagana' });
			required(path.price, { message: 'Cena brutto faktury jest wymagana' });
			min(path.price, 0, { message: 'Cena brutto faktury nie może być liczbą ujemną' });
			partyRules(path.seller, {
				nameRequired: 'Nazwa sprzedawcy jest wymagana',
				nameTooLong: 'Nazwa sprzedawcy nie może przekraczać 65 znaków',
				nipRequired: 'Numer NIP sprzedawcy jest wymagany',
				nipInvalid: 'Numer NIP sprzedawcy jest nieprawidłowy',
			});
			partyRules(path.buyer, {
				nameRequired: 'Nazwa kupca jest wymagana',
				nameTooLong: 'Nazwa kupca nie może przekraczać 65 znaków',
				nipRequired: 'Numer NIP kupca jest wymagany',
				nipInvalid: 'Numer NIP kupca jest nieprawidłowy',
			});
			validate(path.goods, ({ value }) =>
				value().length === 0
					? { kind: 'required', message: 'Lista towarów na fakturze nie może być pusta' }
					: undefined,
			);
		},
		{
			submission: {
				action: async (field) => {
					const isNew = this.store.isNew();

					if (await this.store.save(field().value())) {
						field().reset(isNew ? NEW_INVOICE_DRAFT : undefined);
						this.saved.emit();

						return undefined;
					}

					return serverErrors(
						this.store.errors(),
						{
							nr: field.nr,
							date: field.date,
							completionDate: field.completionDate,
							price: field.price,
							goods: field.goods,
							...partyFields('seller', field.seller),
							...partyFields('buyer', field.buyer),
							...goodFields(field, field().value().goods.length),
						},
						field,
					);
				},
				onInvalid: (field) => field().errorSummary()[0]?.fieldTree().focusBoundControl(),
			},
		},
	);

	constructor() {
		this.store.show(this.invoiceNr);
		this.emptyFormForShownInvoice();
		this.fillFormWithLoadedInvoice();
	}

	protected closeComponent(): void {
		this.closeInvoiceDetails.emit();
	}

	private emptyFormForShownInvoice(): void {
		effect(() => {
			const isNew = this.store.isNew();

			this.store.shownNr();
			untracked(() => this.invoiceForm().reset(isNew ? NEW_INVOICE_DRAFT : undefined));
		});
	}

	private fillFormWithLoadedInvoice(): void {
		effect(() => {
			const invoice = this.store.invoice();
			const goods = this.store.goods();

			if (invoice && goods) {
				untracked(() => this.invoiceForm().reset(draftOf(invoice, goods)));
			}
		});
	}
}
