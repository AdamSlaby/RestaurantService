import { Component, signal } from '@angular/core';

import { render, screen } from '@testing-library/angular';

import { BusyDirective } from './busy.directive';

@Component({
	selector: 'app-busy-host',
	imports: [BusyDirective],
	template: `<button type="button" [appBusy]="saving()" [disabled]="loading()">Zapisz</button>`,
})
class BusyHostComponent {
	public readonly saving = signal(false);
	public readonly loading = signal(false);
}

async function openHost(state: { saving: boolean; loading: boolean }): Promise<HTMLElement> {
	const { fixture } = await render(BusyHostComponent);

	fixture.componentInstance.saving.set(state.saving);
	fixture.componentInstance.loading.set(state.loading);
	await fixture.whenStable();

	return screen.getByRole('button', { name: 'Zapisz' });
}

describe('BusyDirective', () => {
	it('leaves an idle button enabled and without a spinner', async () => {
		const button = await openHost({ saving: false, loading: false });

		expect(button).toBeEnabled();
		expect(button).not.toHaveAttribute('aria-busy');
	});

	it('disables a busy button and marks it for the spinner', async () => {
		const button = await openHost({ saving: true, loading: false });

		expect(button).toBeDisabled();
		expect(button).toHaveAttribute('aria-busy', 'true');
	});

	it('keeps a button disabled for another reason without a spinner', async () => {
		const button = await openHost({ saving: false, loading: true });

		expect(button).toBeDisabled();
		expect(button).not.toHaveAttribute('aria-busy');
	});
});
