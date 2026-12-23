import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { disabled, form, FormField, required } from '@angular/forms/signals';

import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';

import { FormFieldSelectDirective } from './form-field-select.directive';

interface Choice {
	table: number | null;
	active: boolean | null;
}

@Component({
	selector: 'app-select-host',
	imports: [FormField, FormFieldSelectDirective, FormsModule],
	template: `
		<select aria-label="Stolik" [formField]="choice.table">
			<option [ngValue]="null">Wybierz stolik</option>
			@for (table of tables; track table) {
				<option [ngValue]="table">Stolik {{ table }}</option>
			}
		</select>
		<select aria-label="Status" [formField]="choice.active">
			<option [ngValue]="null">Brak</option>
			<option [ngValue]="true">Aktywny</option>
			<option [ngValue]="false">Nieaktywny</option>
		</select>
	`,
})
class SelectHostComponent {
	public readonly locked = signal(false);
	public readonly model = signal<Choice>({ table: 2, active: true });
	public readonly choice = form(this.model, (path) => {
		required(path.table);
		disabled(path.table, { when: () => this.locked() });
	});
	protected readonly tables = [1, 2, 3];
}

async function openHost(): Promise<SelectHostComponent> {
	const { fixture } = await render(SelectHostComponent);

	fixture.autoDetectChanges();
	await fixture.whenStable();

	return fixture.componentInstance;
}

async function redrawn(): Promise<void> {
	await new Promise((resolve) => requestAnimationFrame(resolve));
}

describe('FormFieldSelectDirective', () => {
	it("shows the option of the field's value", async () => {
		await openHost();

		expect(screen.getByRole('combobox', { name: 'Stolik' })).toHaveDisplayValue('Stolik 2');
		expect(screen.getByRole('combobox', { name: 'Status' })).toHaveDisplayValue('Aktywny');
	});

	it("writes the chosen option's number to the field", async () => {
		const user = userEvent.setup();
		const host = await openHost();

		await user.selectOptions(screen.getByRole('combobox', { name: 'Stolik' }), 'Stolik 3');

		expect(host.model().table).toBe(3);
	});

	it("writes the chosen option's boolean to the field", async () => {
		const user = userEvent.setup();
		const host = await openHost();

		await user.selectOptions(screen.getByRole('combobox', { name: 'Status' }), 'Nieaktywny');

		expect(host.model().active).toBe(false);
	});

	it('writes null for the placeholder, which a required field rejects', async () => {
		const user = userEvent.setup();
		const host = await openHost();

		await user.selectOptions(screen.getByRole('combobox', { name: 'Stolik' }), 'Wybierz stolik');

		expect([
			host.model().table,
			host.choice
				.table()
				.errors()
				.map((error) => error.kind),
		]).toEqual([null, ['required']]);
	});

	it('shows a value the code puts into the field', async () => {
		const host = await openHost();

		host.model.update((model) => ({ ...model, table: 1 }));
		await redrawn();

		expect(screen.getByRole('combobox', { name: 'Stolik' })).toHaveDisplayValue('Stolik 1');
	});

	it('marks the field touched when the select loses focus', async () => {
		const user = userEvent.setup();
		const host = await openHost();

		await user.click(screen.getByRole('combobox', { name: 'Stolik' }));
		await user.tab();

		expect(host.choice.table().touched()).toBe(true);
	});

	it('disables the select when its field is disabled', async () => {
		const host = await openHost();

		host.locked.set(true);
		await redrawn();

		expect(screen.getByRole('combobox', { name: 'Stolik' })).toBeDisabled();
	});
});
