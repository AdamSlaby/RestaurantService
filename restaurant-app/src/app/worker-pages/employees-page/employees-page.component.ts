import { Component, inject, linkedSignal, TemplateRef, viewChildren } from '@angular/core';
import { ReactiveFormsModule, FormsModule } from '@angular/forms';

import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faEye, faPenToSquare, faUserPlus, faXmark } from '@fortawesome/free-solid-svg-icons';
import { NgbActiveModal, NgbModal, NgbPagination, NgbTooltip } from '@ng-bootstrap/ng-bootstrap';

import { NgbdSortableHeaderDirective } from '../../directive/ngbd-sortable-header.directive';
import { SortDirection } from '../../model/sort-direction';
import { SortEvent } from '../../model/sort-event';
import { SessionStore } from '../../store/session.store';
import { HtmlUtility } from '../../utility/html-utility';
import { EmployeeInfoComponent } from '../employee-info/employee-info.component';
import { EmployeesPageStore } from './employees-page.store';

@Component({
	selector: 'app-employees-page',
	templateUrl: './employees-page.component.html',
	styleUrls: ['./employees-page.component.scss'],
	providers: [EmployeesPageStore],
	imports: [
		ReactiveFormsModule,
		FormsModule,
		FaIconComponent,
		NgbdSortableHeaderDirective,
		NgbTooltip,
		NgbPagination,
		EmployeeInfoComponent,
	],
})
export class EmployeesPageComponent {
	protected readonly store = inject(EmployeesPageStore);
	private modalService = inject(NgbModal);

	private readonly headers = viewChildren(NgbdSortableHeaderDirective);
	protected faEye = faEye;
	protected faPenToSquare = faPenToSquare;
	protected faXmark = faXmark;
	protected faUserPlus = faUserPlus;
	protected selectedEmployeeId = -1;
	/** Whether the details panel is open; it closes when another restaurant is chosen. */
	protected readonly showEmployeeDetails = linkedSignal({
		source: inject(SessionStore).chosenRestaurant,
		computation: () => false,
	});
	protected chosenWorkstation: number | null = null;
	protected chosenEmployeeId?: string | null;
	protected chosenSurname?: string | null;
	protected chosenActive: boolean | null = true;

	protected editEmployee(id: number): void {
		this.showEmployeeDetails.set(true);
		this.selectedEmployeeId = id;
		setTimeout(() => {
			HtmlUtility.scrollIntoView('employeeInfo');
		}, 1);
	}

	protected openDismissModal(id: number, dismissEmployeeForm: TemplateRef<unknown>): void {
		this.selectedEmployeeId = id;
		this.store.clearDismissError();
		this.open(dismissEmployeeForm);
	}

	protected closeEmployeeDetails(): void {
		this.showEmployeeDetails.set(false);
	}

	protected onSort(event: SortEvent): void {
		this.headers()
			.filter((header) => header.appSortable() !== event.column)
			.forEach((header) => (header.direction = SortDirection.EMPTY));
		this.store.sortBy(event);
	}

	protected filterEmployees(): void {
		this.store.search({
			employeeId: this.chosenEmployeeId,
			surname: this.chosenSurname,
			workstationId: this.chosenWorkstation,
			active: this.chosenActive,
		});
	}

	protected resetFilters(): void {
		this.chosenActive = true;
		this.chosenEmployeeId = null;
		this.chosenSurname = null;
		this.chosenWorkstation = null;
		this.headers().forEach((header) => (header.direction = SortDirection.EMPTY));
		this.store.reset();
	}

	protected addNewEmployee(): void {
		this.showEmployeeDetails.set(true);
		this.selectedEmployeeId = -1;
		setTimeout(() => {
			HtmlUtility.scrollIntoView('employeeInfo');
		}, 1);
	}

	protected async dismissEmployee(modal: NgbActiveModal): Promise<void> {
		if (await this.store.dismiss(this.selectedEmployeeId)) {
			modal.close();
		}
	}

	private open(content: TemplateRef<unknown>): void {
		this.modalService.open(content, {});
	}
}
