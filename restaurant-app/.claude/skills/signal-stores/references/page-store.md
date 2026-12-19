# Page store and child store

A page store holds one page's state and is provided by the page component, so each page
instance has its own and it is gone with the page. A child component that loads or saves
on its own (a detail form shown inside a list page) gets a child store of the same kind
in its own `providers`. The examples below are the approved shape, written with made-up
names so they do not go stale when the real pages change.

## A list page: filters, sort, paging, removal

```ts
import { computed, inject } from '@angular/core';

import { patchState, signalStore, withComputed, withHooks, withMethods, withState } from '@ngrx/signals';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { catchError, EMPTY, firstValueFrom, pipe, switchMap, tap } from 'rxjs';

/** The search applied with "Szukaj"; a field never filled in is left out of the request. */
export interface ItemSearch {
	name?: string | null;
	ownerId?: string | null;
}

/** The column a sortable table header asked for. */
export interface ColumnSort {
	column: string;
	direction: 'asc' | 'desc' | '';
}

interface ItemsPageState {
	filters: ItemSearch;
	sort: ColumnSort | null;
	/** The page shown, counted from 1 as the pagination shows it. */
	page: number;
	list: ItemList | null;
	removeError: string | null;
}

const CLEARED_FILTERS: ItemSearch = { name: null, ownerId: null };

export const ItemsPageStore = signalStore(
	withState<ItemsPageState>({ filters: {}, sort: null, page: 1, list: null, removeError: null }),
	withComputed(({ filters, sort, page }) => ({
		/** What the list request sends; any change loads the list again. */
		request: computed<ItemListRequest>(() => ({ ...filters(), sortEvent: sort(), pageNr: page() - 1 })),
	})),
	withMethods((store, itemService = inject(ItemService)) => {
		const load = rxMethod<ItemListRequest>(
			pipe(
				switchMap((request) =>
					itemService.getList(request).pipe(
						tap((list) => patchState(store, { list })),
						catchError(() => EMPTY),
					),
				),
			),
		);

		return {
			load,
			/** Applies a search; the list starts again at the first page, in the same sort. */
			search(filters: ItemSearch): void {
				patchState(store, { filters, page: 1 });
			},
			reset(): void {
				patchState(store, { filters: CLEARED_FILTERS, sort: null, page: 1 });
			},
			sortBy(sort: ColumnSort): void {
				patchState(store, { sort });
			},
			goToPage(page: number): void {
				patchState(store, { page });
			},
			/** Loads the same page again, after a change made elsewhere. */
			reload(): void {
				load(store.request());
			},
			clearRemoveError(): void {
				patchState(store, { removeError: null });
			},
			/** Removes the item and loads the list again; false, with the reason in `removeError`, when it fails. */
			remove(itemId: number): Promise<boolean> {
				return firstValueFrom(itemService.remove(itemId)).then(
					() => {
						load(store.request());

						return true;
					},
					(error: unknown) => {
						patchState(store, { removeError: reasonOf(error, 'Nie udało się usunąć pozycji.') });

						return false;
					},
				);
			},
		};
	}),
	withHooks({
		onInit(store): void {
			store.load(store.request);
		},
	}),
);
```

Points the owner checked:

- `request` is the single description of what the list sends; the request body stays
  exactly what it was before the store (fields never touched are left out, "Reset" sends
  them as null).
- `onInit` passes the `request` signal itself, not its value: the `rxMethod` follows it.
- Dates in an answer are turned into `Date` objects in the `tap`, in new objects, before
  they reach state.
- The `catchError` sits inside `switchMap`, so one failed load does not end the stream.

The page component keeps only drafts, toggles and DOM state:

```ts
@Component({
	selector: 'app-items-page',
	templateUrl: './items-page.component.html',
	providers: [ItemsPageStore],
	changeDetection: ChangeDetectionStrategy.OnPush,
	imports: [/* ... */],
})
export class ItemsPageComponent {
	protected readonly store = inject(ItemsPageStore);

	readonly headers = viewChildren(SortableHeaderDirective);
	chosenName?: string | null;
	selectedItemId = -1;
	showDetails = false;

	filterItems(): void {
		this.store.search({ name: this.chosenName });
	}

	resetFilters(): void {
		this.chosenName = null;
		this.headers().forEach((header) => (header.direction = ''));
		this.store.reset();
	}
}
```

Its template:

```html
@let list = store.list();
@let page = store.page();
@let removeError = store.removeError();

@for (item of list?.items; track item.id) {
	<tr>…</tr>
}
<ngb-pagination [page]="page" (pageChange)="store.goToPage($event)" [collectionSize]="list?.total ?? 0" />
```

## A child store: one item by id, saved as new or changed

```ts
/** What the user typed and chose in the form. */
export interface ItemDraft {
	name: string;
	description: string;
	image: File | null;
}

interface ItemFormState {
	/** The item shown; `-1` for a new one. */
	itemId: number;
	item: ItemDetails | null;
	saving: boolean;
	saved: boolean;
	/** The backend's messages per field after a rejected save. */
	errors: Map<string, string>;
}

const NEW_ITEM_ID = -1;

export const ItemFormStore = signalStore(
	withState<ItemFormState>(() => ({
		itemId: NEW_ITEM_ID,
		item: null,
		saving: false,
		saved: false,
		errors: new Map<string, string>(),
	})),
	withComputed(({ itemId }) => ({
		isNew: computed(() => itemId() === NEW_ITEM_ID),
	})),
	withMethods((store, itemService = inject(ItemService), session = inject(SessionLikeStore)) => ({
		/** Shows the item with this id, or an empty form for `-1`; an earlier item's late answer is dropped. */
		show: rxMethod<number>(
			pipe(
				tap((itemId) => patchState(store, itemId === NEW_ITEM_ID ? { itemId, item: null } : { itemId })),
				switchMap((itemId) =>
					itemId === NEW_ITEM_ID
						? EMPTY
						: itemService.get(itemId).pipe(
								tap((item) => patchState(store, { item })),
								catchError(() => EMPTY),
							),
				),
			),
		),
		/** Sends the draft as a new item or as a change of the shown one; false, with the reasons in `errors`, when it fails. */
		save(draft: ItemDraft): Promise<boolean> {
			const data = new FormData();

			data.set('authorId', session.userId() || '');

			if (draft.image) {
				data.set('image', draft.image);
			}

			data.set('name', draft.name);
			data.set('description', draft.description);
			patchState(store, { errors: new Map<string, string>(), saving: true });

			return firstValueFrom(store.isNew() ? itemService.add(data) : itemService.change(data, store.itemId())).then(
				() => {
					patchState(store, { saving: false, saved: true });

					return true;
				},
				(error: unknown) => {
					patchState(store, { errors: fieldErrorsOf(error), saving: false, saved: false });

					return false;
				},
			);
		},
	})),
);
```

The child component feeds the store its input and keeps the form (until forms move to signal forms), its
pristine and submitted handling, a preview signal and the outputs:

```ts
export class ItemFormComponent {
	protected readonly store = inject(ItemFormStore);
	private fb = inject(FormBuilder);

	readonly form = viewChild(FormGroupDirective);
	readonly itemId = input.required<number>();
	readonly saved = output<void>();
	readonly imageUrl = signal<string | null>(null);
	itemForm = this.fb.group({
		image: this.fb.control<File | null>(null),
		name: this.fb.nonNullable.control('', [Validators.required]),
		description: this.fb.nonNullable.control('', [Validators.required]),
	});

	constructor() {
		this.store.show(this.itemId);
		this.fillFormWithLoadedItem();
		this.emptyFormForNewItem();
	}

	async onSubmit(): Promise<void> {
		const isNew = this.store.isNew();

		if (!(await this.store.save(this.itemForm.getRawValue()))) {
			this.itemForm.markAsPristine();

			return;
		}

		if (isNew) {
			this.form()?.resetForm();
			this.imageUrl.set(null);
		}

		this.saved.emit();
	}

	private fillFormWithLoadedItem(): void {
		effect(() => {
			const item = this.store.item();

			if (item) {
				untracked(() => this.itemForm.patchValue({ name: item.name, description: item.description }));
			}
		});
	}

	private emptyFormForNewItem(): void {
		effect(() => {
			if (this.store.isNew()) {
				untracked(() => this.empty());
			}
		});
	}

	private empty(): void {
		const directive = this.form();

		if (directive?.form) {
			directive.resetForm();
		} else {
			this.itemForm.reset();
		}
	}
}
```

Points the owner checked:

- The form is emptied when the id becomes "new", not when the loaded item becomes null,
  so "new → another item still loading → new" still empties it.
- On the effect's first run the `[formGroup]` binding has not given the directive its
  group yet; `empty()` then resets the group alone.
- What the action needs from the view (`isNew`) is read before the `await`: the user may
  pick another item while the save runs.
- The typed `FormBuilder` makes `getRawValue()` the draft type, without `any`.
