import {
	ChangeDetectorRef,
	Component,
	OnInit,
	ChangeDetectionStrategy,
	inject,
	TemplateRef,
	viewChildren,
} from '@angular/core';
import { ReactiveFormsModule, FormsModule } from '@angular/forms';

import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faEye, faPenToSquare, faUserPlus, faXmark } from '@fortawesome/free-solid-svg-icons';
import { NgbActiveModal, NgbModal, NgbPagination, NgbTooltip } from '@ng-bootstrap/ng-bootstrap';
import { Subscription } from 'rxjs';

import { NgbdSortableHeaderDirective } from '../../directive/ngbd-sortable-header.directive';
import { EmployeeFilters } from '../../model/employee/employee-filters';
import { EmployeeListView } from '../../model/employee/employee-list-view';
import { RestaurantShortInfo } from '../../model/restaurant/restaurant-short-info';
import { SortDirection } from '../../model/sort-direction';
import { SortEvent } from '../../model/sort-event';
import { WorkstationListView } from '../../model/workstation/workstation-list-view';
import { EmployeeService } from '../../service/employee.service';
import { RestaurantService } from '../../service/restaurant.service';
import { SessionService } from '../../service/session.service';
import { HtmlUtility } from '../../utility/html-utility';
import { EmployeeInfoComponent } from '../employee-info/employee-info.component';

@Component({
	selector: 'app-employees-page',
	templateUrl: './employees-page.component.html',
	styleUrls: ['./employees-page.component.scss'],
	changeDetection: ChangeDetectionStrategy.Eager,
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
export class EmployeesPageComponent implements OnInit {
	private listRequest?: Subscription;
	private session = inject(SessionService);
	private cd = inject(ChangeDetectorRef);
	private modalService = inject(NgbModal);
	private restaurantService = inject(RestaurantService);
	private employeeService = inject(EmployeeService);

	readonly headers = viewChildren(NgbdSortableHeaderDirective);
	faEye = faEye;
	faPenToSquare = faPenToSquare;
	faXmark = faXmark;
	faUserPlus = faUserPlus;
	previousPage!: number;
	restaurants!: RestaurantShortInfo[];
	pageNr!: number;
	selectedEmployeeId = -1;
	showEmployeeDetails = false;
	chosenWorkstation: number | null = null;
	chosenEmployeeId?: string | null;
	chosenSurname?: string | null;
	chosenActive: boolean | null = true;
	workstations!: WorkstationListView[];
	employeesList!: EmployeeListView;
	sortEvent: SortEvent | null = null;
	dismissError: string | null = null;

	ngOnInit(): void {
		this.pageNr = 1;
		this.previousPage = 1;
		this.restaurantService.getAllRestaurants().subscribe(
			(data) => {
				this.restaurants = data;
			},
			(error) => {
				console.error(error);
			},
		);
		this.employeeService.getWorkstations().subscribe(
			(data) => {
				this.workstations = data;
			},
			(error) => {
				console.error(error);
			},
		);
		this.listRequest?.unsubscribe();
		this.listRequest = this.employeeService.getEmployees(this.filters).subscribe(
			(data) => {
				this.employeesList = data;
			},
			(error) => {
				console.error(error);
			},
		);
	}

	open(content: TemplateRef<unknown>) {
		this.modalService.open(content, {});
	}

	editEmployee(id: number) {
		this.showEmployeeDetails = true;
		this.selectedEmployeeId = id;
		setTimeout(() => {
			HtmlUtility.scrollIntoView('employeeInfo');
		}, 1);
	}

	openDismissModal(id: number, dismissEmployeeForm: TemplateRef<unknown>) {
		this.selectedEmployeeId = id;
		this.dismissError = null;
		this.open(dismissEmployeeForm);
	}

	loadPage(page: number) {
		const filters = this.filters;

		filters.pageNr = page - 1;

		if (this.previousPage !== this.pageNr) {
			this.listRequest?.unsubscribe();
			this.listRequest = this.employeeService.getEmployees(filters).subscribe(
				(data) => {
					this.previousPage = this.pageNr;
					this.pageNr = page;
					this.employeesList = data;
				},
				(error) => {
					console.error(error);
				},
			);
		}
	}

	closeEmployeeDetails() {
		this.showEmployeeDetails = false;
	}

	onSort(event: SortEvent) {
		this.headers()
			.filter((header) => header.sortable() !== event.column)
			.forEach((header) => (header.direction = SortDirection.EMPTY));
		this.sortEvent = event;

		const filters = this.filters;

		this.listRequest?.unsubscribe();
		this.listRequest = this.employeeService.getEmployees(filters).subscribe(
			(data) => {
				this.employeesList = data;
			},
			(error) => {
				console.error(error);
			},
		);
	}

	filterEmployees() {
		this.pageNr = 1;
		this.previousPage = 1;

		const filters = this.filters;

		filters.pageNr = 0;
		this.listRequest?.unsubscribe();
		this.listRequest = this.employeeService.getEmployees(filters).subscribe(
			(data) => {
				this.employeesList = data;
			},
			(error) => {
				console.error(error);
			},
		);
	}

	resetFilters() {
		this.chosenActive = true;
		this.chosenEmployeeId = null;
		this.chosenSurname = null;
		this.chosenWorkstation = null;
		this.pageNr = 1;
		this.previousPage = 1;
		this.sortEvent = null;
		this.headers().forEach((header) => (header.direction = SortDirection.EMPTY));

		const filters = this.filters;

		this.listRequest?.unsubscribe();
		this.listRequest = this.employeeService.getEmployees(filters).subscribe(
			(data) => {
				this.employeesList = data;
			},
			(error) => {
				console.error(error);
			},
		);
	}

	getWorkstationById(id: number): string {
		if (this.workstations) {
			return this.workstations.filter((el) => el.id === id)[0].name.toString();
		}

		return '';
	}

	addNewEmployee() {
		this.showEmployeeDetails = true;
		this.selectedEmployeeId = -1;
		setTimeout(() => {
			HtmlUtility.scrollIntoView('employeeInfo');
		}, 1);
	}

	dismissEmployee(dismissEmployeeForm: NgbActiveModal) {
		this.employeeService.dismissEmployee(this.selectedEmployeeId).subscribe(
			() => {
				dismissEmployeeForm.close();
				this.filterEmployees();
			},
			(error) => {
				const message = error.error ? Object.values(error.error)[0] : undefined;

				this.dismissError = typeof message === 'string' ? message : 'Nie udało się zwolnić pracownika.';
				console.error(error);
			},
		);
	}

	get filters(): EmployeeFilters {
		return {
			restaurantId: this.session.chosenRestaurant(),
			employeeId: this.chosenEmployeeId,
			surname: this.chosenSurname,
			workstationId: this.chosenWorkstation,
			active: this.chosenActive,
			sortEvent: this.sortEvent,
			pageNr: this.pageNr - 1,
		};
	}
}
