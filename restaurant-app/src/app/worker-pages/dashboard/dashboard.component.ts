import { CurrencyPipe } from '@angular/common';
import { AfterViewInit, Component, OnDestroy, inject, signal, TemplateRef } from '@angular/core';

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
import { LineChartModule } from '@swimlane/ngx-charts';

import { ActiveOrder } from '../../model/order/active-order';
import { ZonedTimePipe } from '../../pipe/zoned-time.pipe';
import { DashboardStore } from './dashboard.store';

@Component({
	selector: 'app-dashboard',
	templateUrl: './dashboard.component.html',
	styleUrls: ['./dashboard.component.scss'],
	providers: [DashboardStore],
	imports: [FaIconComponent, NgbTooltip, LineChartModule, CurrencyPipe, ZonedTimePipe],
})
export class DashboardComponent implements AfterViewInit, OnDestroy {
	protected readonly store = inject(DashboardStore);
	private modalService = inject(NgbModal);

	faClock = faClock;
	faCoins = faCoins;
	faArrowsRotate = faArrowsRotate;
	faCartPlus = faCartPlus;
	faBowlFood = faBowlFood;
	faHourglassStart = faHourglassStart;
	faCheck = faCheck;
	observer!: ResizeObserver;
	/** The order picked for the completion dialog. */
	readonly chosenOrder = signal<ActiveOrder | null>(null);
	/** The chart's size; its width follows the chart's box. */
	readonly view = signal<[number, number]>([0, 400]);

	ngAfterViewInit() {
		const orderChart = document.getElementById('orderChart');

		this.view.set([this.getElementWidth(orderChart), 400]);
		this.observer = new ResizeObserver((entries) => {
			this.view.set([entries[0].contentRect.width, 400]);
		});

		if (orderChart) {
			this.observer.observe(orderChart);
		}
	}

	getElementWidth(element: HTMLElement | null): number {
		if (element) {
			return element.getBoundingClientRect().width;
		} else {
			return 0;
		}
	}

	open(content: TemplateRef<unknown>, order: ActiveOrder) {
		this.chosenOrder.set(order);
		this.store.clearCompletionError();
		this.modalService.open(content, { ariaLabelledBy: 'modal-basic-title' });
	}

	async completeOrder(modal: NgbActiveModal): Promise<void> {
		const order = this.chosenOrder();

		if (order && (await this.store.complete(order))) {
			modal.close();
		}
	}

	ngOnDestroy() {
		const orderChart = document.getElementById('orderChart');

		if (orderChart) {
			this.observer.unobserve(orderChart);
		}
	}
}
