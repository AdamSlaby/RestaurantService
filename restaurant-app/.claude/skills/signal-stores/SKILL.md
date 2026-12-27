---
name: signal-stores
description: Conventions for state in the restaurant-app Angular frontend with NgRx SignalStore (@ngrx/signals). Use whenever you add or change state in a component or service, move a page's data loading, filters, sorting, paging, saving or removing into a store, write a shared store (session-like, basket-like, notifications), add an effect, or need to know what OnPush requires of a component. Covers which kind of store to write and where it lives, what belongs in the store and what stays in the component, the store's anatomy (withState, withProps, withComputed, withMethods, withHooks), loading lists and single items with rxMethod and switchMap, actions that return whether they worked, error handling, how templates read a store, OnPush, and how stores are tested.
---

# State in signal stores

All state that outlives a single event lives in an NgRx SignalStore (`@ngrx/signals`,
pinned exactly). A store has a fixed shape, so every feature reads the same way. Read the
API in the installed typings (`node_modules/@ngrx/signals`), not from memory.

The two reference shapes the owner approved are written out in:

- [references/shared-store.md](references/shared-store.md): state shared by the whole app
  (who is logged in, a basket, notifications).
- [references/page-store.md](references/page-store.md): one page's state (a list page with
  filters, sorting and paging) and a detail form's state (one item loaded by id, saved).

Copy their shape. When the code and these files disagree, these files win; fix the code
or raise it with the owner.

## Which store, and where it lives

| Kind | Holds | Provided | Lives in |
|---|---|---|---|
| Shared store | State several pages read: the session, the basket, notifications | `{ providedIn: 'root' }` in `signalStore(...)` | `src/app/store/`, named `…Store` |
| Page store | What one page loads and everything that decides it | In the page component's `providers` | Next to the page, `<page>.store.ts` |
| Child store | A child component that loads or saves on its own (a detail form inside a list page) | In the child component's `providers` | Next to the child |
| Flow store | A draft several routed steps share (a booking made in two steps) | In the parent route's `providers`, so the steps and the route's guards share it; destroyed when the route is left | Next to the flow's pages |

A page or child store is created with its component and destroyed with it, so it starts
clean every time the page opens. Components never hold shared state themselves.

## Browser storage

- Only a shared store touches `localStorage` or `sessionStorage`. No component, page
  store, guard or service calls them. Each stored value belongs to one shared store, which
  reads it once when it is created, writes it on every change and keeps the key and the
  parsing to itself; everything else reads the store's signal.
- Never store a token or anything else that opens the backend.
- Store only what should survive a reload: who is signed in and which restaurant they look
  at (`localStorage`, shared by the tabs, followed across them with the `storage` event) and the visitor's chosen
  restaurant (`sessionStorage`, one tab).
- A draft that several routed steps share (a booking made in two steps) is not stored: it
  lives in memory in a flow store, and is cleared when the flow is finished. The router
  destroys a route's injector once the route is left (`withAutoCleanupInjectors()`), so a
  visitor who leaves the flow, or reloads, starts it again.

## What goes where

The store holds:

- what the page loads (the list, the item);
- everything that decides what is loaded: applied filters, sort, page number, the id
  shown;
- results of actions: error messages, the backend's field errors, "saved", "saving";
- the requests: what a load sends (a `request` computed) and how an action's body is
  built (a `FormData`, the author taken from a shared store).

The component keeps:

- input drafts not applied yet (filter fields before "Szukaj", the form until forms move
  to signal forms);
- view toggles: a details panel open, the item selected for a dialog;
- DOM state: scrolling, focus, a file input's value, a directive's sort arrows;
- follow-ups of an action that belong to the view: closing a dialog, resetting the form,
  emitting an output.

## Anatomy, in this order

1. `withState<XState>(...)`: plain data, typed by an interface in the same file. A
   factory (`withState(() => ...)`) when the initial state is read from somewhere or
   holds a `Map`.
2. `withProps(...)`: business constants (a delivery fee, a minimum order), not state.
3. `withComputed(...)`: every value derived from state. Never a component getter.
4. `withMethods((store, service = inject(Service)) => ...)`: loads and actions; the only
   code that changes state, always through `patchState`.
5. `withHooks(...)`: `onInit` connects a load to its `request` signal; `onDestroy`
   removes listeners `onInit` added.

Rules for every store:

- State changes are immutable: `patchState` with new objects, arrays and maps; never
  mutate what a signal holds (`map.clear()`, `list.push()`), since readers only see new
  references.
- Private members start with `_` (SignalStore leaves them out of the public type): raw
  values that only a computed may read.
- No type assertions (`as`), no non-null assertions. Model the data instead (nullable
  fields, a separate draft type).
- One short doc comment per state field or method only where the name does not say it.

## Loading

**Lists and anything with filters:** an `rxMethod` with `switchMap`, fed by a `request`
computed signal from `onInit`. Every change of filters, sort or page loads again by
itself; the old list stays on screen while the next one loads; an older request still
running is cancelled, so a late answer never replaces a newer one. A `reload()` method
calls the load with `store.request()` once more (after a change made elsewhere).

Not `rxResource`/`httpResource`: a resource has no value while its parameters reload, so
tables and pagination would vanish on every search, sort and page change.

**A list nothing decides** (the whole menu, loaded once): the same `rxMethod`, typed
`<void>`, started by `store.load()` in `onInit`; the state starts as an empty list, so
the template needs no null case.

**A list that grows** ("load more" adds the next page below): the state holds the pages
loaded so far and the next page number. A `loadMore()` method moves the number on and
passes the page to an `rxMethod<number>` with `concatMap`, not a `request` signal: a
signal would merge two quick clicks into one change, `switchMap` would drop the earlier
page, and `mergeMap` would add pages in the order they answer. Its test clicks twice,
holds the first answer back with `replyLater` and expects the pages in order; run it
against `switchMap` and `mergeMap` in the mutation check.

**One item by id from an input:** an `rxMethod<number>` that records the id and loads it
with `switchMap`; the component passes its input signal once:
`this.store.show(this.itemId)`. A "new item" id clears the loaded item and loads nothing.

**Errors of loads are swallowed in the store** (`catchError(() => EMPTY)`): the global
error interceptor already shows the toast. The service marks requests whose HTTP method
misleads the interceptor (a list sent as POST is a load, a GET that creates is an
action), never the store.

## Actions

An action (save, remove) is a method returning `Promise<boolean>`: true when it worked,
false when it failed with the reason in state. It sets `saving` before, turns the service
call into a promise with `firstValueFrom` and ends with `.then(onSuccess, onError)`, the
success path first and the error path after it, never `try`/`catch` and never
`.then().catch()` (that would also catch an error thrown by the success path). The error
callback types its argument as `unknown`. On failure it keeps what the user must see (the
backend's field errors, or a reason with a fallback text) in state. After a change it
reloads what it changed itself.

```ts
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
```

The component awaits it and does the view's follow-up only on true:

```ts
async removeItem(modal: NgbActiveModal): Promise<void> {
	if (await this.store.remove(this.selectedId)) {
		modal.close();
	}
}
```

## Components

- `protected readonly store = inject(XStore);` and every other dependency through
  `inject()`, never constructor parameters.
- Inputs are signal inputs (`input.required<T>()`), so they can feed a store.
- Each `effect()` lives in its own private method named for what it keeps in step,
  called from the constructor (see `CLAUDE.md`). Until forms move to signal forms, an
  effect is how store data reaches a reactive form (filling it with a loaded item,
  emptying it for a new one); read the store inside, do the work in `untracked`.
- A template reads each store signal once, at the top, with `@let` under the store's own
  name (`@let list = store.list();`), and plain store properties (`withProps`) directly
  (`store.minimumOrder`). A template calls no method that computes something (a filter,
  a lookup, a split into columns): that is a `withComputed` in the store. No lint rule
  checks this (`template/no-call-expression` cannot tell a signal read from a method
  call and is off), so it is checked in review.

## OnPush

OnPush is Angular's default, so every component is OnPush without a `changeDetection`
line; the lint rules refuse both an explicit `ChangeDetectionStrategy.OnPush` and `Eager`.
So everything a template reads is a signal, an input, or changed by an event in its own
view. A write that happens outside such an event (a subscription, a timer, `FileReader`, a
promise continuation) goes through a signal or a store change, or the view never shows
it. An OnPush parent does not check its children's plain fields either. For states no
test reads (a preview image, a confirmation), do the visual check of the writing-tests
skill.

## Tests

Use the writing-tests skill for all test work.

- Shared stores have a unit spec; get the store with `TestBed.inject(XStore)`.
- Page and child stores are covered through the page's flow tests, which must pass
  unchanged when state moves into a store.
- Every `switchMap` load gets a test that a late answer to an earlier request does not
  replace the newer one (`replyLater` on the fake backend, release it after the newer
  answer); run it against `mergeMap` in the mutation check.
- The mutation check covers the store's rules: the request, what each action sends,
  each state result, the cancellation.
