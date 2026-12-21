---
name: signal-forms
description: Conventions for forms in the restaurant-app Angular frontend with Angular's signal forms (@angular/forms/signals). Use whenever you write a form, move a reactive or template-driven form to signal forms, add or change a field, a validation rule or a message, show backend validation errors, bind a datepicker, a timepicker or a select, or write or review the tests of a form. Covers the model, the schema and the shared rules, the template (formRoot, formField, messages, the submit button), submission and server errors, the third-party controls, and what a form's tests and its migration report must cover.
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
  model folder; its shape follows the body the backend takes, so the store builds the body
  with little mapping. An address is a nested object of the shared address shape.
- No `null` or `undefined` start values for text: `''`. A number, a date or a choice that
  starts unset is `T | null`.
- The model is the component's (it is what the user types, not shared state). The form is a
  `protected readonly` field: `form(model, schema, { submission })`.

## The schema

- All rules in the schema function given to `form()`, none in the template or the control.
- Every rule carries its field's message (`{ message: '…' }`). Messages are Polish and
  written per field, since the grammatical gender differs ("… jest wymagane", "… jest
  wymagana", "… jest wymagany"); never build them from the field's name.
- Use the shared rules for what repeats: the required-and-pattern pair (one call with both
  messages), not-blank (text of spaces counts as empty, as the backend's `@NotBlank`; the
  framework's `required` does not do that), the PESEL check, a not-before-today date for
  ng-bootstrap date structs. Use the shared address schema for an address, through `apply(path.address, …)`.
- A length cap is `maxLength(path, n)`, never a `maxlength` attribute: Angular refuses
  constraint attributes next to `[formField]` (NG8022) and writes the native attribute
  from the rule, so typing still stops at the limit.
- Conditions: `disabled(path, { when: () => … })`, `required(path, { when: … })`,
  `applyWhen` for a group of rules.

## The template

- `<form [formRoot]="exampleForm">`: it sets `novalidate`, prevents the browser's submit
  and runs the form's submission. No `(ngSubmit)`, no `#form="ngForm"`.
- Each control gets `[formField]="exampleForm.field"` and nothing else that the field
  decides (no `[value]`, `[disabled]`, `required`, `min`, `maxlength`, `name`).
- Read each field's state once at the top with `@let field = exampleForm.field();` and show
  its messages while it is touched and invalid:

  ```html
  [class.is-invalid]="email.touched() && email.invalid()"
  @if (email.touched() && email.invalid()) {
  	<div class="invalid-feedback">
  		@for (error of email.errors(); track error.kind) {
  			<div>{{ error.message }}</div>
  		}
  	</div>
  }
  ```

  `submit()` marks every field touched, so an empty submit shows every message; leaving a
  field marks it too, so a message also appears when an emptied field is left. That is the
  guides' way and the owner's choice: no "submitted" flag of our own.
- The form's own errors (backend errors no field takes) under the submit button:
  `@for (error of exampleForm().errors(); track error.message)`.
- The submit button is `type="submit"` and `[disabled]="exampleForm().submitting()"`.
  Do not disable it while the form is invalid: an invalid submit is what shows the messages
  and moves the focus.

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
  drop a server error once its field is edited.
- `onInvalid` moves the focus to the first field with an error.

## Controls

- Native `<input>` and `<textarea>`: `[formField]` directly.
- `ngbDatepicker` and `ngb-timepicker`: `[formField]` directly, with the page's date or time
  adapter provided as before; they are value accessors, which `[formField]` uses. Their own
  validators (the datepicker's "not a date") do not carry over; put a rule in the schema if
  a message is needed.
- `<select>` with `[ngValue]` options (numbers, booleans, `null` placeholders, objects):
  import the shared select directive and `FormsModule` (the option directive comes only
  from it). Without the directive a select takes only string fields and writes the option's
  text. A select of strings may use plain `value` options.
- A custom control of our own implements `FormValueControl` (`value = model<T>()`), never a
  new `ControlValueAccessor`.

## Tests and the migration report

Use the `writing-tests` skill. A form moved to signal forms:

- keeps its flow tests passing unchanged where its behaviour stays;
- gets a test for each rule's message, each server error's place, the button disabled
  while submitting (hold the answer back), the focus after an invalid submit, and what the
  submit sends;
- has every behaviour change named in the report and pinned by a test that fails on the
  old code: messages on leaving a field, a server error gone after an edit, the focus;
- gets a mutation check over the schema, the template's touched gate, the disabled button,
  the focus and the action, and a visual check of its states (at rest, an empty submit, a
  server error, a field left empty; expect the focus glow on the first wrong field).
