import { booleanAttribute, Directive, input } from '@angular/core';

/** Disables a button while its action runs; the spinner of `aria-busy` buttons (styles/_components.scss) shows after a moment. */
@Directive({
	selector: 'button[appBusy]',
	host: {
		'[disabled]': 'appBusy() || disabled()',
		'[attr.aria-busy]': 'appBusy() || null',
	},
})
export class BusyDirective {
	public readonly appBusy = input.required<boolean>();
	/** Another reason to disable the button, which shows no spinner. */
	public readonly disabled = input(false, { transform: booleanAttribute });
}
