import {ChangeDetectorRef, Component, OnInit, QueryList, ViewChildren, ChangeDetectionStrategy} from '@angular/core';
import {chosenRestaurantId} from '../../utility/chosen-restaurant';
import {faEye, faPenToSquare, faUserPlus, faXmark} from "@fortawesome/free-solid-svg-icons";
import {EmployeeListView} from "../../model/employee/employee-list-view";
import {NgbdSortableHeaderDirective} from "../../directive/ngbd-sortable-header.directive";
import {SortEvent} from "../../model/sort-event";
import {SortDirection} from "../../model/sort-direction";
import {NgbModal} from "@ng-bootstrap/ng-bootstrap";
import {WorkstationListView} from "../../model/workstation/workstation-list-view";
import {HtmlUtility} from "../../utility/html-utility";
import {RestaurantShortInfo} from "../../model/restaurant/restaurant-short-info";
import {RestaurantService} from "../../service/restaurant.service";
import {EmployeeFilters} from "../../model/employee/employee-filters";
import {EmployeeService} from "../../service/employee.service";

@Component({
    selector: 'app-employees-page',
    templateUrl: './employees-page.component.html',
    styleUrls: ['./employees-page.component.scss'],
    changeDetection: ChangeDetectionStrategy.Eager,
    standalone: false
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
  showEmployeeDetails: boolean = false;
  chosenWorkstation: any = null;
  chosenEmployeeId!: any;
  chosenSurname!: any;
  chosenActive: any = true;
  workstations!: WorkstationListView[];
  employeesList!: EmployeeListView;
  sortEvent: SortEvent | null = null;
  dismissError: string | null = null;

  constructor(private cd: ChangeDetectorRef, private modalService: NgbModal,
              private restaurantService: RestaurantService,
              private employeeService: EmployeeService) { }

  ngOnInit(): void {
    this.pageNr = 1;
    this.previousPage = 1;
    this.restaurantService.getAllRestaurants().subscribe(data => {
      this.restaurants = data;
    }, error => {
      console.error(error);
    })
    this.employeeService.getWorkstations().subscribe(data => {
      this.workstations = data;
    }, error => {
      console.error(error);
    })
    this.employeeService.getEmployees(this.filters).subscribe(data => {
      this.employeesList = data;
    }, error => {
      console.error(error);
    });
  }

  open(content: any) {
    this.modalService.open(content, {}).result.then((result) => {}).catch(() => {});
  }

  editEmployee(id: number) {
    this.showEmployeeDetails = true;
    this.selectedEmployeeId = id;
    setTimeout(() => {
      HtmlUtility.scrollIntoView('employeeInfo');
    }, 1)
  }

  openDismissModal(id: number, dismissEmployeeForm: any) {
    this.selectedEmployeeId = id;
    this.dismissError = null;
    this.open(dismissEmployeeForm);
  }

  loadPage(page: number) {
    let filters = this.filters;
    filters.pageNr = page - 1;
    if (this.previousPage !== this.pageNr) {
      this.employeeService.getEmployees(filters).subscribe(data => {
        this.previousPage = this.pageNr;
        this.pageNr = page;
        this.employeesList = data;
      }, error => {
        console.error(error);
      });
    }
  }

  closeEmployeeDetails() {
    this.showEmployeeDetails = false;
  }

  onSort(event: SortEvent) {
    this.headers.filter(header => header.sortable !== event.column).forEach(header => header.direction = SortDirection.EMPTY);
    this.sortEvent = event;
    let filters = this.filters
    this.employeeService.getEmployees(filters).subscribe(data => {
      this.employeesList = data;
    }, error => {
      console.error(error);
    });
  }

  filterEmployees() {
    this.pageNr = 1;
    this.previousPage = 1;
    let filters = this.filters
    filters.pageNr = 0;
    this.employeeService.getEmployees(filters).subscribe(data => {
      this.employeesList = data;
    }, error => {
      console.error(error);
    });
  }

  resetFilters() {
    this.chosenActive = true;
    this.chosenEmployeeId = null;
    this.chosenSurname = null;
    this.chosenWorkstation = null;
    this.pageNr = 1;
    this.previousPage = 1;
    this.sortEvent = null;
    this.headers.forEach(header => header.direction = SortDirection.EMPTY);
    let filters = this.filters
    this.employeeService.getEmployees(filters).subscribe(data => {
      this.employeesList = data;
    }, error => {
      console.error(error);
    });
  }

  getWorkstationById(id: number): string {
    if (this.workstations) {
      return this.workstations.filter(el => el.id === id)[0].name.toString();
    }
    return '';
  }

  addNewEmployee() {
    this.showEmployeeDetails = true;
    this.selectedEmployeeId = -1;
    setTimeout(() => {
      HtmlUtility.scrollIntoView('employeeInfo');
    }, 1)
  }

  dismissEmployee(dismissEmployeeForm: any) {
    this.employeeService.dismissEmployee(this.selectedEmployeeId).subscribe(data => {
      dismissEmployeeForm.close();
      this.filterEmployees();
    }, error => {
      const message = error.error ? Object.values(error.error)[0] : undefined;
      this.dismissError = typeof message === 'string' ? message : 'Nie udało się zwolnić pracownika.';
      console.error(error);
    });
  }

  get filters() {
    return {
      restaurantId: chosenRestaurantId(),
      employeeId: this.chosenEmployeeId,
      surname: this.chosenSurname,
      workstationId: this.chosenWorkstation,
      active: this.chosenActive,
      sortEvent: this.sortEvent,
      pageNr: this.pageNr - 1
    } as EmployeeFilters;
  }
}
