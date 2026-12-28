import { Component, inject, linkedSignal, signal, TemplateRef, viewChildren } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { form, FormField } from '@angular/forms/signals';

import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faEye, faPenToSquare, faUserPlus, faXmark, faUsers } from '@fortawesome/free-solid-svg-icons';
import { NgbActiveModal, NgbModal, NgbPagination, NgbTooltip } from '@ng-bootstrap/ng-bootstrap';
import { TranslatePipe } from '@ngx-translate/core';

import { FormFieldSelectDirective } from '../../directive/form-field-select.directive';
import { withoutEmpty } from '../../forms/filters';
import { translatedText } from '../../i18n/translated-text';
import { SortDirection } from '../../model/sort-direction';
import { SortEvent } from '../../model/sort-event';
import { ConfirmDialogComponent } from '../../shared/confirm-dialog/confirm-dialog.component';
import { ListStateComponent } from '../../shared/list-state/list-state.component';
import { SortableHeaderComponent } from '../../shared/sortable-header/sortable-header.component';
import { SessionStore } from '../../store/session.store';
import { HtmlUtility } from '../../utility/html-utility';
import { EmployeeInfoComponent } from '../employee-info/employee-info.component';
import { EmployeesPageStore } from './employees-page.store';

/** The employees list's filters as typed; the id and the surname are sent only once typed. */
interface EmployeeFilterDraft {
	employeeId: string;
	surname: string;
	workstationId: number | null;
	active: boolean | null;
}

const NO_FILTERS: EmployeeFilterDraft = { employeeId: '', surname: '', workstationId: null, active: true };

@Component({
	selector: 'app-employees-page',
	templateUrl: './employees-page.component.html',
	providers: [EmployeesPageStore],
	imports: [
		TranslatePipe,
		ConfirmDialogComponent,
		FormField,
		FormsModule,
		FormFieldSelectDirective,
		FaIconComponent,
		ListStateComponent,
		SortableHeaderComponent,
		NgbTooltip,
		NgbPagination,
		EmployeeInfoComponent,
	],
})
export class EmployeesPageComponent {
	protected readonly store = inject(EmployeesPageStore);
	private modalService = inject(NgbModal);

	private readonly headers = viewChildren(SortableHeaderComponent);
	protected faEye = faEye;
	protected readonly faUsers = faUsers;
	protected faPenToSquare = faPenToSquare;
	protected faXmark = faXmark;
	protected faUserPlus = faUserPlus;
	protected readonly selectedEmployeeId = signal(-1);
	protected readonly dismissQuestion = translatedText('employees.page.dismissQuestion', () => ({
		id: this.selectedEmployeeId(),
	}));
	/** Whether the details panel is open; it closes when another restaurant is chosen. */
	protected readonly showEmployeeDetails = linkedSignal({
		source: inject(SessionStore).chosenRestaurant,
		computation: () => false,
	});
	private readonly filterDraft = signal<EmployeeFilterDraft>(NO_FILTERS);
	/** The filters as typed, applied by Szukaj. */
	protected readonly filters = form(this.filterDraft);

	protected editEmployee(id: number): void {
		this.showEmployeeDetails.set(true);
		this.selectedEmployeeId.set(id);
		setTimeout(() => {
			HtmlUtility.scrollIntoView('employeeInfo');
		}, 1);
	}

	protected openDismissModal(id: number, dismissEmployeeForm: TemplateRef<unknown>): void {
		this.selectedEmployeeId.set(id);
		this.store.clearDismissError();
		this.open(dismissEmployeeForm);
	}

	protected closeEmployeeDetails(): void {
		this.showEmployeeDetails.set(false);
	}

	protected onSort(event: SortEvent): void {
		this.headers()
			.filter((header) => header.appSortable() !== event.column)
			.forEach((header) => header.direction.set(SortDirection.EMPTY));
		this.store.sortBy(event);
	}

	protected filterEmployees(): void {
		const { employeeId, surname, workstationId, active } = this.filters().value();

		this.store.search({ ...withoutEmpty({ employeeId, surname }), workstationId, active });
	}

	protected resetFilters(): void {
		this.filters().reset(NO_FILTERS);
		this.headers().forEach((header) => header.direction.set(SortDirection.EMPTY));
		this.store.reset();
	}

	protected addNewEmployee(): void {
		this.showEmployeeDetails.set(true);
		this.selectedEmployeeId.set(-1);
		setTimeout(() => {
			HtmlUtility.scrollIntoView('employeeInfo');
		}, 1);
	}

	protected async dismissEmployee(modal: NgbActiveModal): Promise<void> {
		if (await this.store.dismiss(this.selectedEmployeeId())) {
			modal.close();
		}
	}

	private open(content: TemplateRef<unknown>): void {
		this.modalService.open(content, {});
	}
}
