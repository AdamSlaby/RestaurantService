import {Component, OnInit, QueryList, ViewChildren, ChangeDetectionStrategy} from '@angular/core';
import {chosenRestaurantId} from '../../../utility/chosen-restaurant';
import {NgbDateAdapter, NgbDateStruct} from "@ng-bootstrap/ng-bootstrap";
import {faPlus, faEye, faPenToSquare} from "@fortawesome/free-solid-svg-icons";
import {InvoiceListView} from "../../../model/invoice/invoice-list-view";
import {SortEvent} from "../../../model/sort-event";
import {HtmlUtility} from "../../../utility/html-utility";
import { InvoiceService } from 'src/app/service/invoice.service';
import { InvoiceFilters } from 'src/app/model/invoice/invoice-filters';
import { NgbDateToDateAdapter } from 'src/app/adapter/datepicker-date-adapter';
import { NgbdSortableHeaderDirective } from 'src/app/directive/ngbd-sortable-header.directive';
import { SortDirection } from 'src/app/model/sort-direction';

@Component({
    selector: 'app-invoices',
    templateUrl: './invoices.component.html',
    styleUrls: ['./invoices.component.scss'],
    providers: [{provide: NgbDateAdapter, useClass: NgbDateToDateAdapter}],
    changeDetection: ChangeDetectionStrategy.Eager,
    standalone: false
})
export class InvoicesComponent implements OnInit {
  @ViewChildren(NgbdSortableHeaderDirective) headers!: QueryList<NgbdSortableHeaderDirective>;
  faPlus = faPlus;
  faEye = faEye;
  faPenToSquare = faPenToSquare;
  chosenInvoice: any = '';
  chosenInvoiceDate!: any;
  chosenSellerName: any = '';
  pageNr!: number;
  showInvoiceDetails: boolean = false;
  previousPage!: number;
  selectedInvoiceNr!: string;
  invoiceList!: InvoiceListView;
  restaurantChosen = chosenRestaurantId() !== null;
  sortEvent: SortEvent | null = null;

  constructor(private invoiceService: InvoiceService) {
  }

  ngOnInit(): void {
    this.pageNr = 1;
    this.previousPage = 1;
    this.getInvoiceList(this.filters);
  }

  getInvoiceList(filters: InvoiceFilters) {
    this.invoiceService.getInvoiceList(filters).subscribe(data => {
      this.invoiceList = data;
      this.invoiceList.invoices.forEach(el => el.date = new Date(el.date));
    }, error => {
      console.error(error);
    })
  }

  filterInvoices() {
    this.pageNr = 1;
    this.previousPage = 1;
    let filters = this.filters
    filters.pageNr = 0;
    this.getInvoiceList(filters);
  }

  resetFilters() {
    this.chosenInvoice = "";
    this.chosenInvoiceDate = null;
    this.chosenSellerName = "";
    this.pageNr = 1;
    this.previousPage = 1;
    this.sortEvent = null;
    this.headers.forEach(header => header.direction = SortDirection.EMPTY);
    this.getInvoiceList(this.filters);
  }

  addNewInvoice() {
    this.selectedInvoiceNr = '';
    this.showInvoiceDetails = true;
    setTimeout(() => {
      HtmlUtility.scrollIntoView('invoiceInfo');
    }, 50);
  }

  onSort($event: SortEvent) {
    this.headers.filter(header => header.sortable !== $event.column).forEach(header => header.direction = SortDirection.EMPTY);
    this.sortEvent = $event;
    this.getInvoiceList(this.filters);
  }


  editInvoice(nr: string) {
    this.selectedInvoiceNr = nr;
    this.showInvoiceDetails = true;
    setTimeout(() => {
      HtmlUtility.scrollIntoView('invoiceInfo');
    }, 50);
  }

  loadPage(page: number) {
    let filters = this.filters;
    filters.pageNr = page - 1;
    if (this.previousPage !== this.pageNr) {
      this.invoiceService.getInvoiceList(filters).subscribe(data => {
        this.previousPage = this.pageNr;
        this.pageNr = page;
        this.invoiceList = data;
        this.invoiceList.invoices.forEach(el => el.date = new Date(el.date));
      }, error => {
        console.error(error);
      })
    }
  }

  closeInvoiceDetails() {
    this.showInvoiceDetails = false;
  }

  get filters() {
    return {
      restaurantId: chosenRestaurantId(),
      nr: this.chosenInvoice,
      date: this.chosenInvoiceDate,
      sellerName: this.chosenSellerName,
      sortEvent: this.sortEvent,
      pageNr: this.pageNr - 1
    } as InvoiceFilters;
  }
}
