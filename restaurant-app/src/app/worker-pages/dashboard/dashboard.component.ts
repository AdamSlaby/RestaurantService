import { AfterViewInit, Component, computed, inject, OnDestroy, signal, TemplateRef } from '@angular/core';

import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import {
	faArrowsRotate,
	faBowlFood,
	faCartPlus,
	faCheck,
	faClock,
	faCoins,
	faHourglassStart,
} from '@fortawesome/free-solid-svg-icons';
import { NgbModal, NgbTooltip, NgbActiveModal } from '@ng-bootstrap/ng-bootstrap';
import { TranslatePipe } from '@ngx-translate/core';
import { LineChartModule } from '@swimlane/ngx-charts';

import { axisNumbers } from '../../i18n/axis-numbers';
import { translatedText } from '../../i18n/translated-text';
import { ORDER_TYPE_LABELS } from '../../model/order-type';
import { ActiveOrder } from '../../model/order/active-order';
import { MoneyPipe } from '../../pipe/money.pipe';
import { ZonedTimePipe } from '../../pipe/zoned-time.pipe';
import { ConfirmDialogComponent } from '../../shared/confirm-dialog/confirm-dialog.component';
import { ListStateComponent } from '../../shared/list-state/list-state.component';
import { DashboardStore } from './dashboard.store';

@Component({
	selector: 'app-dashboard',
	templateUrl: './dashboard.component.html',
	styleUrls: ['./dashboard.component.scss'],
	providers: [DashboardStore],
	imports: [
		MoneyPipe,
		TranslatePipe,
		ConfirmDialogComponent,
		ListStateComponent,
		FaIconComponent,
		NgbTooltip,
		LineChartModule,
		ZonedTimePipe,
	],
})
export class DashboardComponent implements AfterViewInit, OnDestroy {
	protected readonly store = inject(DashboardStore);
	private modalService = inject(NgbModal);

	protected faClock = faClock;
	protected faCoins = faCoins;
	protected faArrowsRotate = faArrowsRotate;
	protected faCartPlus = faCartPlus;
	protected faBowlFood = faBowlFood;
	protected faHourglassStart = faHourglassStart;
	protected faCheck = faCheck;
	private observer?: ResizeObserver;
	/** The order picked for the completion dialog. */
	protected readonly orderTypeLabels = ORDER_TYPE_LABELS;
	protected readonly chosenOrder = signal<ActiveOrder | null>(null);
	protected readonly completeQuestion = translatedText('dashboard.page.completeQuestion', () => ({
		id: this.chosenOrder()?.id ?? '',
	}));
	private readonly chartTitle = translatedText(() => this.store.chart()[0]?.name ?? '');
	/** The loaded chart, in ngx-charts' list of series, with its title in the current language. */
	protected readonly shownChart = computed(() =>
		this.store.chart().map((chart) => ({ ...chart, name: this.chartTitle() })),
	);
	protected readonly axisNumbers = axisNumbers();
	/** The chart's size; its width follows the chart's box. */
	protected readonly view = signal<[number, number]>([0, 400]);

	public ngAfterViewInit(): void {
		const orderChart = document.getElementById('orderChart');

		this.view.set([this.getElementWidth(orderChart), 400]);
		this.observer = new ResizeObserver((entries) => {
			this.view.set([entries[0].contentRect.width, 400]);
		});

		if (orderChart) {
			this.observer.observe(orderChart);
		}
	}

	public ngOnDestroy(): void {
		this.observer?.disconnect();
	}

	protected open(content: TemplateRef<unknown>, order: ActiveOrder): void {
		this.chosenOrder.set(order);
		this.store.clearCompletionError();
		this.modalService.open(content, { ariaLabelledBy: 'modal-basic-title' });
	}

	protected async completeOrder(modal: NgbActiveModal): Promise<void> {
		const order = this.chosenOrder();

		if (order && (await this.store.complete(order))) {
			modal.close();
		}
	}

	private getElementWidth(element: HTMLElement | null): number {
		if (element) {
			return element.getBoundingClientRect().width;
		} else {
			return 0;
		}
	}
}
