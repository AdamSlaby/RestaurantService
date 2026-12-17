import { NgFor, NgIf } from '@angular/common';
import { ChangeDetectorRef, Component, OnInit, QueryList, ViewChildren, ChangeDetectionStrategy } from '@angular/core';
import { ReactiveFormsModule, FormsModule } from '@angular/forms';

import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faEye, faPenToSquare, faUserPlus, faXmark } from '@fortawesome/free-solid-svg-icons';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { NgbPagination } from '@ng-bootstrap/ng-bootstrap/pagination';
import { NgbTooltip } from '@ng-bootstrap/ng-bootstrap/tooltip';

import { NgbdSortableHeaderDirective } from '../../directive/ngbd-sortable-header.directive';
import { EmployeeFilters } from '../../model/employee/employee-filters';
import { EmployeeListView } from '../../model/employee/employee-list-view';
import { RestaurantShortInfo } from '../../model/restaurant/restaurant-short-info';
import { SortDirection } from '../../model/sort-direction';
import { SortEvent } from '../../model/sort-event';
import { WorkstationListView } from '../../model/workstation/workstation-list-view';
import { EmployeeService } from '../../service/employee.service';
import { RestaurantService } from '../../service/restaurant.service';
import { chosenRestaurantId } from '../../utility/chosen-restaurant';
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
		NgFor,
		FaIconComponent,
		NgbdSortableHeaderDirective,
		NgIf,
		NgbTooltip,
		NgbPagination,
		EmployeeInfoComponent,
	],
})
export class EmployeesPageComponent implements OnInit {
	@ViewChildren(NgbdSortableHeaderDirective) headers!: QueryList<NgbdSortableHeaderDirective>;
	faEye = faEye;
	faPenToSquare = faPenToSquare;
	faXmark = faXmark;
	faUserPlus = faUserPlus;
	previousPage!: number;
	restaurants!: RestaurantShortInfo[];
	pageNr!: number;
	selectedEmployeeId: any;
	showEmployeeDetails = false;
	chosenWorkstation: any = null;
	chosenEmployeeId!: any;
	chosenSurname!: any;
	chosenActive: any = true;
	workstations!: WorkstationListView[];
	employeesList!: EmployeeListView;
	sortEvent: SortEvent | null = null;
	dismissError: string | null = null;

	constructor(
		private cd: ChangeDetectorRef,
		private modalService: NgbModal,
		private restaurantService: RestaurantService,
		private employeeService: EmployeeService,
	) {}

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
		this.employeeService.getEmployees(this.filters).subscribe(
			(data) => {
				this.employeesList = data;
			},
			(error) => {
				console.error(error);
			},
		);
	}

	open(content: any) {
		this.modalService.open(content, {});
	}

	editEmployee(id: number) {
		this.showEmployeeDetails = true;
		this.selectedEmployeeId = id;
		setTimeout(() => {
			HtmlUtility.scrollIntoView('employeeInfo');
		}, 1);
	}

	openDismissModal(id: number, dismissEmployeeForm: any) {
		this.selectedEmployeeId = id;
		this.dismissError = null;
		this.open(dismissEmployeeForm);
	}

	loadPage(page: number) {
		const filters = this.filters;

		filters.pageNr = page - 1;

		if (this.previousPage !== this.pageNr) {
			this.employeeService.getEmployees(filters).subscribe(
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
		this.headers
			.filter((header) => header.sortable !== event.column)
			.forEach((header) => (header.direction = SortDirection.EMPTY));
		this.sortEvent = event;

		const filters = this.filters;

		this.employeeService.getEmployees(filters).subscribe(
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
		this.employeeService.getEmployees(filters).subscribe(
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
		this.headers.forEach((header) => (header.direction = SortDirection.EMPTY));

		const filters = this.filters;

		this.employeeService.getEmployees(filters).subscribe(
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

	dismissEmployee(dismissEmployeeForm: any) {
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

	get filters() {
		return {
			restaurantId: chosenRestaurantId(),
			employeeId: this.chosenEmployeeId,
			surname: this.chosenSurname,
			workstationId: this.chosenWorkstation,
			active: this.chosenActive,
			sortEvent: this.sortEvent,
			pageNr: this.pageNr - 1,
		} as EmployeeFilters;
	}
}
