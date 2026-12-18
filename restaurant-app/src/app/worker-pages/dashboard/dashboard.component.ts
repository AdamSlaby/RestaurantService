import { CurrencyPipe } from '@angular/common';
import {
	AfterViewInit,
	ChangeDetectorRef,
	Component,
	NgZone,
	OnInit,
	ChangeDetectionStrategy,
	OnDestroy,
	inject,
	TemplateRef,
} from '@angular/core';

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

import { OrderService } from 'src/app/service/order.service';
import { StatisticService } from 'src/app/service/statistic.service';

import { Chart } from '../../model/chart/chart';
import { ActiveOrder } from '../../model/order/active-order';
import { ZonedTimePipe } from '../../pipe/zoned-time.pipe';
import { SessionService } from '../../service/session.service';
import { ErrorUtility } from '../../utility/error-utility';

@Component({
	selector: 'app-dashboard',
	templateUrl: './dashboard.component.html',
	styleUrls: ['./dashboard.component.scss'],
	changeDetection: ChangeDetectionStrategy.Eager,
	imports: [FaIconComponent, NgbTooltip, LineChartModule, CurrencyPipe, ZonedTimePipe],
})
export class DashboardComponent implements OnInit, AfterViewInit, OnDestroy {
	private session = inject(SessionService);
	private modalService = inject(NgbModal);
	private orderService = inject(OrderService);
	private zone = inject(NgZone);
	private cd = inject(ChangeDetectorRef);
	private statisticService = inject(StatisticService);

	faClock = faClock;
	faCoins = faCoins;
	faArrowsRotate = faArrowsRotate;
	faCartPlus = faCartPlus;
	faBowlFood = faBowlFood;
	faHourglassStart = faHourglassStart;
	faCheck = faCheck;
	observer!: ResizeObserver;
	income!: number;
	ordersAmount!: number;
	mealsAmount!: number;
	activeOrdersAmount!: number;
	lastUpdateTime!: Date;
	chosenDish!: ActiveOrder;
	chosenDishIndex!: number;
	completionError: string | null = null;
	view!: [number, number];
	chartData: Chart[] = [];
	dishes!: ActiveOrder[];

	ngOnInit(): void {
		this.lastUpdateTime = new Date();

		const restaurantId = this.session.chosenRestaurant();

		this.statisticService.getOrderAmountFromHours(restaurantId).subscribe(
			(data) => {
				this.chartData = [];
				this.chartData.push(data);
			},
			(error) => {
				console.error(error);
			},
		);
		this.orderService.getActiveOrders(restaurantId).subscribe(
			(data) => {
				this.dishes = data;
			},
			(error) => {
				console.error(error);
			},
		);
		this.getDailyIncome();
		this.getDailyOrdersAmount();
		this.getDailyMealsAmount();
		this.getDailyActiveOrdersAmount();
	}

	ngAfterViewInit() {
		const orderChart = document.getElementById('orderChart');

		this.view = [this.getElementWidth(orderChart), 400];
		this.cd.detectChanges();
		this.observer = new ResizeObserver((entries) => {
			this.zone.run(() => {
				this.view = [entries[0].contentRect.width, 400];
				this.cd.detectChanges();
			});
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

	open(content: TemplateRef<unknown>, dish: ActiveOrder, index: number) {
		this.chosenDish = dish;
		this.chosenDishIndex = index;
		this.completionError = null;
		this.modalService.open(content, { ariaLabelledBy: 'modal-basic-title' });
	}

	getDailyIncome() {
		const restaurantId = this.session.chosenRestaurant();

		this.statisticService.getTodayIncome(restaurantId).subscribe(
			(data) => {
				this.income = data;
				this.lastUpdateTime = new Date();
			},
			(error) => {
				console.error(error);
			},
		);
	}

	getDailyOrdersAmount() {
		const restaurantId = this.session.chosenRestaurant();

		this.statisticService.getTodayDeliveredOrdersAmount(restaurantId).subscribe(
			(data) => {
				this.ordersAmount = data;
			},
			(error) => {
				console.error(error);
			},
		);
	}

	getDailyMealsAmount() {
		const restaurantId = this.session.chosenRestaurant();

		this.statisticService.getTodayDeliveredMealsAmount(restaurantId).subscribe(
			(data) => {
				this.mealsAmount = data;
			},
			(error) => {
				console.error(error);
			},
		);
	}

	getDailyActiveOrdersAmount() {
		const restaurantId = this.session.chosenRestaurant();

		this.statisticService.getActiveOrdersAmount(restaurantId).subscribe(
			(data) => {
				this.activeOrdersAmount = data;
			},
			(error) => {
				console.error(error);
			},
		);
	}

	completeOrder(modal: NgbActiveModal) {
		const completion =
			this.chosenDish.orderType === 'Online'
				? this.orderService.completeOnlineOrder(this.chosenDish.id)
				: this.orderService.completeRestaurantOrder(this.chosenDish.id);

		this.completionError = null;
		completion.subscribe(
			() => {
				this.dishes.splice(this.chosenDishIndex, 1);
				modal.close();
			},
			(error) => {
				this.completionError = ErrorUtility.reason(error, 'Nie udało się zrealizować zamówienia.');
				console.error(error);
			},
		);
	}

	ngOnDestroy() {
		const orderChart = document.getElementById('orderChart');

		if (orderChart) {
			this.observer.unobserve(orderChart);
		}
	}
}
