import { Component, inject, signal, TemplateRef, viewChildren } from '@angular/core';
import { form, FormField } from '@angular/forms/signals';

import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faEye, faPenToSquare, faPlus, faXmark, faNewspaper } from '@fortawesome/free-solid-svg-icons';
import {
	NgbDateAdapter,
	NgbActiveModal,
	NgbModal,
	NgbInputDatepicker,
	NgbPagination,
	NgbTooltip,
} from '@ng-bootstrap/ng-bootstrap';
import { TranslatePipe } from '@ngx-translate/core';

import { NgbPlainDateAdapter } from 'src/app/adapter/datepicker-adapter';

import { withoutEmpty } from '../../forms/filters';
import { translatedText } from '../../i18n/translated-text';
import { SortDirection } from '../../model/sort-direction';
import { SortEvent } from '../../model/sort-event';
import { LocalDatePipe } from '../../pipe/local-date.pipe';
import { CalendarToggleComponent } from '../../shared/calendar-toggle/calendar-toggle.component';
import { ConfirmDialogComponent } from '../../shared/confirm-dialog/confirm-dialog.component';
import { ListStateComponent } from '../../shared/list-state/list-state.component';
import { SortableHeaderComponent } from '../../shared/sortable-header/sortable-header.component';
import { HtmlUtility } from '../../utility/html-utility';
import { NewsFormComponent } from '../news-form/news-form.component';
import { NewsPageStore } from './news-page.store';

/** The news list's filters as typed. */
interface NewsFilterDraft {
	newsId: string;
	employeeId: string;
	title: string;
	date: Temporal.PlainDate | null;
}

const NO_FILTERS: NewsFilterDraft = { newsId: '', employeeId: '', title: '', date: null };

@Component({
	selector: 'app-news-page',
	templateUrl: './news-page.component.html',
	providers: [{ provide: NgbDateAdapter, useClass: NgbPlainDateAdapter }, NewsPageStore],
	imports: [
		LocalDatePipe,
		TranslatePipe,
		ConfirmDialogComponent,
		CalendarToggleComponent,
		FormField,
		NgbInputDatepicker,
		FaIconComponent,
		ListStateComponent,
		SortableHeaderComponent,
		NgbTooltip,
		NgbPagination,
		NewsFormComponent,
	],
})
export class NewsPageComponent {
	protected readonly store = inject(NewsPageStore);
	private modalService = inject(NgbModal);

	private readonly headers = viewChildren(SortableHeaderComponent);
	protected faPlus = faPlus;
	protected faEye = faEye;
	protected readonly faNewspaper = faNewspaper;
	protected faPenToSquare = faPenToSquare;
	protected faXmark = faXmark;
	private readonly filterDraft = signal<NewsFilterDraft>(NO_FILTERS);
	/** The filters as typed, applied by Szukaj. */
	protected readonly filters = form(this.filterDraft);
	protected readonly selectedNewsId = signal(-1);
	protected readonly removeQuestion = translatedText('newsEditor.page.removeQuestion', () => ({
		id: this.selectedNewsId(),
	}));
	protected showNewsDetails = false;

	protected filterNews(): void {
		this.store.search(withoutEmpty(this.filters().value()));
	}

	protected resetFilters(): void {
		this.filters().reset(NO_FILTERS);
		this.headers().forEach((header) => header.direction.set(SortDirection.EMPTY));
		this.store.reset();
	}

	protected onSort($event: SortEvent): void {
		this.headers()
			.filter((header) => header.appSortable() !== $event.column)
			.forEach((header) => header.direction.set(SortDirection.EMPTY));
		this.store.sortBy($event);
	}

	protected editNews(id: number): void {
		this.selectedNewsId.set(id);
		this.showNewsDetails = true;
		setTimeout(() => {
			HtmlUtility.scrollIntoView('newsForm');
		}, 1);
	}

	protected async removeNews(modal: NgbActiveModal): Promise<void> {
		if (await this.store.remove(this.selectedNewsId())) {
			modal.close();
		}
	}

	protected openRemoveModal(id: number, removeNewsForm: TemplateRef<unknown>): void {
		this.selectedNewsId.set(id);
		this.store.clearRemoveError();
		this.open(removeNewsForm);
	}

	protected createNews(): void {
		this.selectedNewsId.set(-1);
		this.showNewsDetails = true;
		setTimeout(() => {
			HtmlUtility.scrollIntoView('newsForm');
		}, 1);
	}

	protected closeNewsDetails(): void {
		this.showNewsDetails = false;
	}

	private open(content: TemplateRef<unknown>): void {
		this.modalService.open(content, {});
	}
}
