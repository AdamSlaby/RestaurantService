---
name: signal-forms
description: Conventions for forms in the restaurant-app Angular frontend with Angular's signal forms (@angular/forms/signals). Use whenever you write a form, add or change a field, a validation rule or a message, show backend validation errors, bind a datepicker, a timepicker or a select, or write or review the tests of a form. Covers the model, the schema and the shared rules, the template (formRoot, formField, messages, the submit button), submission and server errors, the third-party controls, and what a form's tests and its report must cover.
---

# Forms on signal forms

Every form is a signal form (`@angular/forms/signals`, Angular's own guidance:
`https://angular.dev/guide/forms/signals/overview` and the pages next to it). Read the API
in the installed typings (`node_modules/@angular/forms/types/signals.d.ts`), not from
memory: it moves between minor versions (`disabled(path, fn)` became `disabled(path, { when })`).

The complete reference form the owner approved is written out in
[references/form-example.md](references/form-example.md). Copy its shape.

State that outlives the form (loading, saving, the backend's errors) stays in the page's
store; see the `signal-stores` skill. The form holds what the user types.

## The model

- A `signal` holding one plain object, typed by an interface in the form's file or the
  model folder; by default its shape follows the body the backend takes, so the store
  builds the body with little mapping. An address is a nested object of the shared address
  shape.
- Where a control needs another shape (a day and a time picked apart for one backend
  value), the model follows the control, and the store turns it into the body with a pure
  function when it sends it.
- The form structure comes from the model's structure, so the model has no optional
  properties (`prop?:`) and no `undefined` values: a property left `undefined` is no field.
  Where the backend's type has optional properties, the form gets its own interface.
- Start values: `''` for text. A number input's field is `number | null` even when it
  starts filled, since clearing the input writes `null`. A date or a choice that starts
  unset is `T | null`.
- Plain objects and arrays only: no class instances, `Map` or `Set` (the framework does
  not support them, though TypeScript accepts them). A day or a time is the picker's
  plain struct or a `Temporal` value, which the form only hands on whole.
- A static structure: no union of shapes and no `Group | null` for a group of fields.
  Every group is present with empty values; hide or disable the part that does not apply,
  so its values come back when the user switches back. A value a control handles as a
  whole (a date, a time) may be `T | null`.
- The model is the component's (it is what the user types, not shared state). The form is a
  `protected readonly` field: `form(model, schema, { submission })`.
- A picked file is a class instance: it stays a signal next to the form and joins the
  form's value in the store's draft; its backend message is shown under the file input from
  the store and left out of the server-error table, so it does not show twice.
- Radio buttons hold text: a yes/no choice is `'true' | 'false'` in the model, and the
  store turns it into the boolean the backend takes.
- Fields the backend takes flat (`buyerName`, `buyerAddress`) may be grouped in the model
  (`buyer: { name, address }`) when one child part edits each group; the store maps them.
- A form that is emptied again (a new item after a save) keeps its start value in a
  constant, used for the signal and for the reset.

## The schema

- All rules in the schema function given to `form()`, none in the template or the control.
- Every rule carries its field's message (`{ message: '…' }`). The message is a translation
  key, `feature.component.field.rule` (`booking.page.name.required`), grouped under the field
  with its label and placeholder; the text is in the language files. Texts are written per
  field, since the grammatical gender differs ("… jest wymagane", "… jest wymagana", "… jest
  wymagany"); never build them from the field's name or glue pieces together, and keep a
  length cap's number in the text.
- Use the shared rules for what repeats: the required-and-pattern pair (one call with both
  messages, and the field's length cap with its own message where it has one, so text over
  the cap shows only the too-long message), the length cap, not-blank (text of spaces counts as empty, as the backend's `@NotBlank`; the
  framework's `required` does not do that; it marks the field required as `required()`
  does), the PESEL check, a not-before-today date for ng-bootstrap date structs. Use the shared address schema for an address, through `apply(path.address, …)`.
- A length cap is the shared length rule with the field's message ("… jest za długie. Może
  mieć maksymalnie 32 znaki"): text over the cap stays as typed or pasted and shows the
  message. Never `maxLength()` or a `maxlength` attribute: `maxLength()` writes the native
  attribute, and the browser then cuts the text without a word (owner's choice: a message,
  not a cut).
- Number bounds are `min(path, n)` and `max(path, n)` in the schema, never `min` or `max`
  attributes: Angular refuses constraint attributes next to `[formField]` (NG8022) and
  writes them from the rules itself.
- A rule of our own that means "must be filled in" publishes the required state
  (`metadata(path, REQUIRED, …)`), so the field carries the native `required` attribute as
  with `required()`.
- The schema function runs once, when the form is created. An `if` in it that reads a
  signal never runs again; conditions go into `when` and into the rule functions.
- Conditions: `disabled(path, { when: () => … })`, `required(path, { when: … })`,
  `applyWhen(path, condition, schema)` for a group of rules. Inside the schema given to
  `applyWhen` use the path it passes in, never a path of the outer schema.
- No async validators. A check only the backend can make comes back as a server error on
  submit.

### Hidden, disabled, readonly

| State | Use for | Template |
|---|---|---|
| `hidden(path, { when })` | a part that does not apply now (a delivery address for a pickup) | `[formField]` does not hide anything: wrap the part in an `@if` on the field's `hidden()` |
| `disabled(path, { when })` | a field the user cannot change now; `when` may return a Polish reason instead of `true` | `[formField]` writes `disabled` |
| `readonly(path, { when })` | a value shown but fixed (an id); it can still be focused and selected | `[formField]` writes `readonly` |

All three skip the field's validation, so a hidden required field does not block the
submit. A `when` that returns a reason returns `false`, not `''` or `undefined`, to enable
the field. Hidden wins over the other two.

### Rules across fields

- A rule that compares fields reads the others with `valueOf(otherPath)` inside `validate`
  or `when`:

  ```ts
  validate(path.until, ({ value, valueOf }) =>
  	value() <= valueOf(path.from) ? { kind: 'order', message: 'example.page.until.order' } : undefined,
  );
  ```

  `path.from` and `path.until` are made-up fields of a time range; the message sits on the
  end, the field the user would change.
- Put the error on the field the user would fix; where either may be fixed, give each its
  own rule. A rule whose errors land on other fields (two list items that repeat each
  other) is a `validateTree` on the parent, with each error's `fieldTree`.
- Never read a state that depends on the field's own validation (its or its parent's
  `valid()`, `errors()`): the rule then depends on itself.

### Lists of items

- The items are objects, never strings or numbers: the framework follows an object item
  by its identity, so its touched state and errors move with it when another is removed.
- One item schema for all items, also those added later:

  ```ts
  const lineSchema = schema<ExampleLine>((line) => {
  	required(line.name, { message: 'example.page.line.name.required' });
  	min(line.amount, 1, { message: 'example.page.line.amount.notPositive' });
  });

  applyEach(path.lines, lineSchema);
  ```

  `ExampleLine` and `path.lines` are a made-up list of named amounts.
- The template loops over the fields, tracked by the field:
  `@for (line of exampleForm.lines; track line)`.
- Add and remove with `update` on the model, keeping the existing objects
  (`[...lines, emptyLine()]`, `lines.filter(…)`, `emptyLine` standing for a new item with
  empty values). Never replace the array with fresh objects while the user edits (not
  after a reload either): the fields then lose their state.

## The template

- `<form [formRoot]="exampleForm">`: it sets `novalidate`, prevents the browser's submit
  and runs the form's submission. No `(ngSubmit)`, no `#form="ngForm"`.
- Each control gets `[formField]="exampleForm.field"` and nothing else that the field
  decides (no `[value]`, `[disabled]`, `required`, `min`, `maxlength`, `name`).
- Read each field's state once at the top with `@let field = exampleForm.field();`, mark the
  control invalid while it is touched and invalid
  (`[class.is-invalid]="email.touched() && email.invalid()"`), and put the shared
  field-messages component right after it, given the same state: it lists the field's
  messages under the same condition. Do not write the message block by hand; it is the
  same in every form.

  `submit()` marks every field touched, so an empty submit shows every message; leaving a
  field marks it too, so a message also appears when an emptied field is left. That is the
  guides' way and the owner's choice: no "submitted" flag of our own.
- The form's own errors (backend errors no field takes) under the submit button:
  `@for (error of exampleForm().errors(); track error.message)`, each shown as
  `{{ error.message | translate }}`, as the field-messages component does: our messages and
  the backend's are all keys. A backend message shown outside the form (a picture's, a
  dialog's) needs the pipe as well, or the user sees the raw key.
- Labels, placeholders, options and the button's text go through the `translate` pipe
  (`[placeholder]="'booking.page.name.placeholder' | translate"`), values as parameters
  (`'booking.page.table.option' | translate: { table }`).
- The submit button is `type="submit"` and `[appBusy]="exampleForm().submitting()"`
  (`BusyDirective`: disables it, and shows a spinner once the save takes longer than a moment).
  Do not disable it while the form is invalid: an invalid submit is what shows the messages
  and moves the focus.

## Filling, loading and resetting

- An edit form is filled from the item the store loaded by a private effect method named
  for what it keeps in step (CLAUDE.md's effect rule), which sets the whole model:

  ```ts
  constructor() {
  	this.fillDraftFromLoadedItem();
  }

  private fillDraftFromLoadedItem(): void {
  	effect(() => {
  		const item = this.store.item();

  		if (item) {
  			this.draft.set(toDraft(item));
  		}
  	});
  }
  ```

  `this.store.item` stands for the store's loaded item, `toDraft` for the pure function
  from the backend's shape to the form's (the item itself where the shapes match).
- The form is disabled while its item loads: `disabled(path, { when: () => this.store.loading() })`
  on the root path, `this.store.loading` standing for the store's loading flag.
- A form that stays open after a save resets in the action, after the store's action
  worked: `field().reset(EMPTY_DRAFT)` empties it (`EMPTY_DRAFT` standing for the form's
  start-value constant, which the model's signal starts from too), `field().reset()` keeps
  the values. Either clears touched and dirty, so no message shows on the emptied fields.
- `dirty()` tells whether the user changed anything, for an unsaved-changes warning.

- A value worked out from others that the user may still type over (a tax amount from a
  price and a rate): a named effect remembers the inputs of each list item by the item's
  field and recalculates only when they change, so loading or removing items keeps what
  was typed.

## Filters and drafts that are not forms

- Filters applied by a button: a draft signal and `form(draft)` without rules or
  submission, the controls bound with `[formField]`; the button passes the form's value to
  the store, Reset resets the form to its start constant. Fields that used to start unset
  stay out of the request while empty (the shared helper that drops empty entries), so the
  request stays as it was.
- A value applied as it changes: a native binding, `[value]` (or the options' `[selected]`)
  from the store and `(input)` or `(change)` calling the store with the event's own value
  through the shared event helpers. Never gather several such values in one effect: it
  applies them together, not in the order they were typed, and a store action that clears
  another filter then clears the wrong one.
- A value accessor (a datepicker) applied as it changes: a form over a `linkedSignal` of the
  store's value and a named effect that sends a value differing from the store's.

## Submission and server errors

- The action lives in `form()`'s `submission` option, so `[formRoot]` can run it:

  ```ts
  submission: {
  	action: async (field) => {
  		if (await this.store.save(field().value())) {
  			this.saved.emit();        // the view's follow-up: close, empty, navigate (await it)

  			return undefined;
  		}

  		return toFormErrors(this.store.errors(), { 'address.city': field.address.city }, field);
  	},
  	onInvalid: (field) => field().errorSummary()[0]?.fieldTree().focusBoundControl(),
  },
  ```

  The names are made up: `toFormErrors` stands for the project's shared server-error
  helper, `this.store.save` and `this.store.errors` for the page store's action and its
  field-error map.

- It reads the value through the field (`field().value()`), calls the store's action
  (which returns whether it worked and keeps the backend's field errors in its state, as
  the `signal-stores` skill says) and never throws: the store catches.
- On failure it returns the store's errors through the shared server-error helper, with
  the form's own table from the backend's field names to its fields. The table is explicit
  and typed; a field name it lacks puts its message on the form as a whole. Signal forms
  drop a server error once its field is edited. Until then the form is invalid, so a send
  with the rejected field unchanged only moves the focus to it.
- `onInvalid` moves the focus to the first field with an error.

## Controls

- Native `<input>` and `<textarea>`: `[formField]` directly.
- `ngbDatepicker` and `ngb-timepicker`: `[formField]` directly, with the page's date or time
  adapter provided as before; they are value accessors, which `[formField]` uses. Text that
  is no date stays in the field as typed and makes it invalid, without a message; put a rule
  in the schema if one is needed.
- `<select>` with `[ngValue]` options (numbers, booleans, `null` placeholders, objects):
  import the shared select directive and `FormsModule` (the option directive comes only
  from it). Without the directive a select takes only string fields and writes the option's
  text. A select of strings may use plain `value` options.
- A custom control of our own implements `FormValueControl` (`value = model<T>()`), never a
  new `ControlValueAccessor`, and a `focus()` method that focuses its input, so the focus
  after an invalid submit reaches it.

## Tests and the report

Use the `writing-tests` skill. A new or changed form:

- keeps its flow tests passing unchanged where its behaviour stays;
- gets a test for each rule's message, each server error's place, the button disabled
  while submitting (hold the answer back), the focus after an invalid submit, and what the
  submit sends;
- has every behaviour change named in the report and pinned by a test that fails on the
  old code (messages on leaving a field, a server error gone after an edit, the focus);
- if it stays open after a save: a test that it is empty again with no message shown and
  no earlier server error left;
- gets a mutation check over the schema, the template's touched gate, the disabled button,
  the focus and the action, and a visual check of its states (at rest, an empty submit, a
  server error, a field left empty; expect the focus glow on the first wrong field).
