# Reference form

The approved shape, written with made-up names: a table booking with a name, an email,
an address, a day, a table and a backend that may refuse any of them. Copy it.

## Component

```ts
interface BookingDraft {
	name: string;
	email: string;
	address: PostalAddress;
	day: Date | null;
	tableId: number | null;
}

@Component({
	selector: 'app-booking-form',
	templateUrl: './booking-form.component.html',
	providers: [BookingStore, { provide: NgbDateAdapter, useClass: DayAdapter }],
	imports: [FormRoot, FormField, FormsModule, SelectFieldDirective, NgbInputDatepicker],
})
export class BookingFormComponent {
	protected readonly store = inject(BookingStore);
	private router = inject(Router);

	private readonly draft = signal<BookingDraft>({
		name: '',
		email: '',
		address: { city: '', street: '', houseNr: '', flatNr: '', postcode: '' },
		day: null,
		tableId: null,
	});
	protected readonly bookingForm = form(
		this.draft,
		(path) => {
			requiredPattern(path.name, NAME_PATTERN, {
				required: 'booking.page.name.required',
				invalid: 'booking.page.name.invalid',
				tooLong: { max: 32, message: 'booking.page.name.tooLong' },
			});
			required(path.email, { message: 'booking.page.emailField.required' });
			email(path.email, { message: 'booking.page.emailField.invalid' });
			apply(path.address, postalAddressSchema);
			required(path.day, { message: 'booking.page.day.required' });
			required(path.tableId, { message: 'booking.page.table.required' });
		},
		{
			submission: {
				action: async (field) => {
					if (await this.store.book(field().value())) {
						await this.router.navigateByUrl('/booked');

						return undefined;
					}

					return toFormErrors(
						this.store.errors(),
						{ name: field.name, email: field.email, 'address.city': field.address.city },
						field,
					);
				},
				onInvalid: (field) => field().errorSummary()[0]?.fieldTree().focusBoundControl(),
			},
		},
	);
	protected readonly tables = [1, 2, 3];
}
```

`PostalAddress`, `requiredPattern`, `postalAddressSchema`, `toFormErrors` and
`SelectFieldDirective` stand for the project's shared address shape, required-and-pattern
rule, address schema, server-error helper and select directive.

## Template

```html
@let name = bookingForm.name();
@let tableId = bookingForm.tableId();
<form [formRoot]="bookingForm">
	<label for="name">{{ 'booking.page.name.label' | translate }}</label>
	<input id="name" type="text" class="form-control" [formField]="bookingForm.name"
		[class.is-invalid]="name.touched() && name.invalid()" />
	<!-- the shared field-messages component, given name -->

	<label for="table">{{ 'booking.page.table.label' | translate }}</label>
	<select id="table" class="form-select" [formField]="bookingForm.tableId"
		[class.is-invalid]="tableId.touched() && tableId.invalid()">
		<option [ngValue]="null" disabled hidden>{{ 'booking.page.table.choose' | translate }}</option>
		@for (table of tables; track table) {
			<option [ngValue]="table">{{ 'booking.page.table.option' | translate: { table } }}</option>
		}
	</select>

	<button type="submit" class="btn btn-outline-grey" [disabled]="bookingForm().submitting()">
		{{ 'booking.page.submit' | translate }}
	</button>
	@for (error of bookingForm().errors(); track error.message) {
		<div class="invalid-feedback d-block text-center">{{ error | messageOf }}</div>
	}
</form>
```

The comment stands for the shared component that lists a field's messages while it is
touched and invalid; it takes the field's state, here `name`. `messageOf` stands for the shared
message-text pipe. The other fields repeat the
name's pattern; the day is
`<input ngbDatepicker #d="ngbDatepicker" [formField]="bookingForm.day" />` with its calendar
button `(click)="d.toggle()"`.

## Tests it has

- each message: an empty submit shows the required ones, a wrong value the invalid one, text
  over a cap the too-long one;
- text over a cap kept whole, not cut;
- a message once an emptied field is left, none while it has the focus;
- what the submit sends (the store's request body), and nothing for an invalid form;
- a backend error under its field, an unknown one under the button, gone after an edit;
- the button disabled while the answer is held back;
- the focus on the first wrong field after an invalid submit.
