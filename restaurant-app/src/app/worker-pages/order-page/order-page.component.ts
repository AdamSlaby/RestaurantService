import {Component, OnInit, QueryList, ViewChildren, ChangeDetectionStrategy} from '@angular/core';
import {chosenRestaurantId} from '../../utility/chosen-restaurant';
import {faPlus, faEye, faPenToSquare} from "@fortawesome/free-solid-svg-icons";
import {NgbCalendar, NgbDateAdapter, NgbDateStruct} from "@ng-bootstrap/ng-bootstrap";
import {SortEvent} from "../../model/sort-event";
import {OrderListView} from "../../model/order/order-list-view";
import {OrderShortInfo} from "../../model/order/order-short-info";
import {HtmlUtility} from "../../utility/html-utility";
import { NgbDateToDateAdapter } from 'src/app/adapter/datepicker-date-adapter';
import { OrderFilters } from 'src/app/model/order/order-filters';
import { OrderService } from 'src/app/service/order.service';
import { NgbdSortableHeaderDirective } from 'src/app/directive/ngbd-sortable-header.directive';
import { SortDirection } from 'src/app/model/sort-direction';

@Component({
    selector: 'app-order-page',
    templateUrl: './order-page.component.html',
    styleUrls: ['./order-page.component.scss'],
    providers: [{provide: NgbDateAdapter, useClass: NgbDateToDateAdapter}],
    changeDetection: ChangeDetectionStrategy.Eager,
    standalone: false
})
export class OrderPageComponent implements OnInit {
  @ViewChildren(NgbdSortableHeaderDirective) headers!: QueryList<NgbdSortableHeaderDirective>;
  faPlus = faPlus;
  faEye = faEye;
  faPenToSquare = faPenToSquare;
  pageNr!: number;
  previousPage!: number;
  now!: Date;
  chosenType: string = 'Online';
  chosenOrder!: any;
  chosenDate!: any;
  isCompleted: any = null;
  selectedOrder!: OrderShortInfo | any;
  showOrderDetails: boolean = false;
  orderList!: OrderListView;
  restaurantChosen = chosenRestaurantId() !== null;
  sortEvent: SortEvent | null = null;

  constructor(private orderService: OrderService) {
  }

  ngOnInit(): void {
    this.now = new Date();
    this.pageNr = 1;
    this.previousPage = 1;
    this.getOrderList(this.filters);
  }

  getOrderList(filters: OrderFilters) {
    this.orderService.getOrderList(filters).subscribe(data => {
      this.orderList = data;
    }, error => {
      console.error(error);
    })
  }

  filterOrders() {
    this.pageNr = 1;
    this.previousPage = 1;
    let filters = this.filters;
    filters.pageNr = 0;
    this.getOrderList(filters);
  }

  addOnlineOrder() {
    this.showOrderDetails = true;
    this.selectedOrder = 'Online';
    setTimeout(() => {
      HtmlUtility.scrollIntoView('orderForm')
    }, 1);
  }

  addRestaurantOrder() {
    this.showOrderDetails = true;
    this.selectedOrder = 'Restaurant';
    setTimeout(() => {
      HtmlUtility.scrollIntoView('orderForm')
    }, 1);
  }

  resetFilters() {
    this.chosenOrder = null;
    this.isCompleted = null;
    this.chosenDate = null;
    this.pageNr = 1;
    this.previousPage = 1;
    this.sortEvent = null;
    this.headers.forEach(header => header.direction = SortDirection.EMPTY);
    this.getOrderList(this.filters);
  }

  onSort($event: SortEvent) {
    this.headers.filter(header => header.sortable !== $event.column).forEach(header => header.direction = SortDirection.EMPTY);
    this.sortEvent = $event;
    this.getOrderList(this.filters);
  }

  editOrder(order: OrderShortInfo) {
    this.showOrderDetails = true;
    this.selectedOrder = order;
    setTimeout(() => {
      HtmlUtility.scrollIntoView('orderForm')
    }, 1);
  }

  loadPage(page: number) {
    let filters = this.filters;
    filters.pageNr = page - 1;
    if (this.previousPage !== this.pageNr) {
      this.orderService.getOrderList(filters).subscribe(data => {
        this.previousPage = this.pageNr;
        this.pageNr = page;
        this.orderList = data;
      }, error => {
        console.error(error);
      })
    }
  }

  closeOrderDetails() {
    this.showOrderDetails = false;
  }

  get filters() {
    return {
      restaurantId: chosenRestaurantId(),
      orderId: this.chosenOrder,
      isCompleted: this.isCompleted,
      orderDate: this.chosenDate,
      type: this.chosenType,
      sortEvent: this.sortEvent,
      pageNr: this.pageNr - 1
    } as OrderFilters;
  }
}
