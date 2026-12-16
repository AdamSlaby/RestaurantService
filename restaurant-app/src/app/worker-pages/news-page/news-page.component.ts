import {ChangeDetectorRef, Component, OnInit, QueryList, ViewChildren, ChangeDetectionStrategy} from '@angular/core';
import {NgbCalendar, NgbDateAdapter, NgbDateStruct, NgbModal} from "@ng-bootstrap/ng-bootstrap";
import {faEye, faPenToSquare, faPlus, faXmark} from "@fortawesome/free-solid-svg-icons";
import {NewsListView} from "../../model/news/news-list-view";
import {SortEvent} from "../../model/sort-event";
import {HtmlUtility} from "../../utility/html-utility";
import {NgbdSortableHeaderDirective} from "../../directive/ngbd-sortable-header.directive";
import {SortDirection} from "../../model/sort-direction";
import { NewsFilters } from 'src/app/model/news/news-filters';
import { NewsService } from 'src/app/service/news.service';
import { NgbDateToDateAdapter } from 'src/app/adapter/datepicker-date-adapter';

@Component({
    selector: 'app-news-page',
    templateUrl: './news-page.component.html',
    styleUrls: ['./news-page.component.scss'],
    providers: [{provide: NgbDateAdapter, useClass: NgbDateToDateAdapter}],
    changeDetection: ChangeDetectionStrategy.Eager,
    standalone: false
})
export class NewsPageComponent implements OnInit {
  @ViewChildren(NgbdSortableHeaderDirective) headers!: QueryList<NgbdSortableHeaderDirective>;
  faPlus = faPlus;
  faEye = faEye;
  faPenToSquare = faPenToSquare;
  faXmark = faXmark;
  chosenNewsId!: any;
  chosenTitle!: any;
  chosenEmployeeId: any;
  chosenDate!: NgbDateStruct | any;
  selectedNewsId!: number;
  previousPage!: number;
  pageNr!: number;
  showNewsDetails: boolean = false;
  newsList: NewsListView | null = null;
  sortEvent: SortEvent | null = null;
  removeError: string | null = null;

  constructor(private cd: ChangeDetectorRef, private newsService: NewsService,
              private modalService: NgbModal) {}

  ngOnInit(): void {
    this.pageNr = 1;
    this.previousPage = 1;
    this.getNewsList(this.filters);
  }

  open(content: any) {
    this.modalService.open(content, {}).result.then(() => {}).catch(() => {});
  }

  filterNews() {
    this.pageNr = 1;
    this.previousPage = 1;
    let filters = this.filters;
    filters.pageNr = 0;
    this.getNewsList(filters);
  }

  resetFilters() {
    this.chosenNewsId = null;
    this.chosenEmployeeId = null;
    this.chosenTitle = null;
    this.chosenDate = null;
    this.pageNr = 1;
    this.previousPage = 1;
    this.sortEvent = null;
    this.headers.forEach(header => header.direction = SortDirection.EMPTY);
    this.getNewsList(this.filters);
  }

  onSort($event: SortEvent) {
    this.headers.filter(header => header.sortable !== $event.column).forEach(header => header.direction = SortDirection.EMPTY);
    this.sortEvent = $event;
    this.getNewsList(this.filters);
  }

  loadPage(page: number) {
    let filters = this.filters;
    filters.pageNr = page - 1;
    if (this.previousPage !== this.pageNr) {
      this.newsService.getNewsList(filters).subscribe(data => {
        this.previousPage = this.pageNr;
        this.pageNr = page;
        this.newsList = data;
        this.newsList.news.forEach(el => el.date = new Date(el.date));
      }, error => {
        console.error(error);
      })
    }
  }

  editNews(id: number) {
    this.selectedNewsId = id;
    this.showNewsDetails = true;
    setTimeout(() => {
      HtmlUtility.scrollIntoView('newsForm');
    }, 1);
  }

  removeNews(modal: any) {
    this.newsService.deleteNews(this.selectedNewsId).subscribe(data => {
      modal.close();
      this.getNewsList(this.filters);
    }, error => {
      const message = error.error ? Object.values(error.error)[0] : undefined;
      this.removeError = typeof message === 'string' ? message : 'Nie udało się usunąć wiadomości.';
      console.error(error);
    });
  }

  openRemoveModal(id: number, removeNewsForm: any) {
    this.selectedNewsId = id;
    this.removeError = null;
    this.open(removeNewsForm);
  }

  createNews() {
    this.selectedNewsId = -1;
    this.showNewsDetails = true;
    setTimeout(() => {
      HtmlUtility.scrollIntoView('newsForm');
    }, 1);
  }

  closeNewsDetails() {
    this.showNewsDetails = false;
  }

  getNewsList(filters: NewsFilters) {
    this.newsService.getNewsList(filters).subscribe(data => {
      this.newsList = data;
      this.newsList.news.forEach(el => el.date = new Date(el.date));
      console.log(data);
    }, error => {
      console.error(error);
    });
  }

  get filters() {
    return {
      newsId: this.chosenNewsId,
      employeeId: this.chosenEmployeeId,
      title: this.chosenTitle,
      date: this.chosenDate,
      sortEvent: this.sortEvent,
      pageNr: this.pageNr - 1
    } as NewsFilters;
  }
}
