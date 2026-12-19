import { DatePipe } from '@angular/common';
import { AfterViewInit, Component, ChangeDetectionStrategy, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';

import { NewsInfoStore } from './news-info.store';

@Component({
	selector: 'app-news-info',
	templateUrl: './news-info.component.html',
	styleUrls: ['./news-info.component.scss'],
	providers: [NewsInfoStore],
	changeDetection: ChangeDetectionStrategy.OnPush,
	imports: [RouterLink, DatePipe],
})
export class NewsInfoComponent implements AfterViewInit {
	protected readonly store = inject(NewsInfoStore);
	private route = inject(ActivatedRoute);

	constructor() {
		this.store.show(Number(this.route.snapshot.params['id']));
	}

	ngAfterViewInit() {
		this.route.fragment.subscribe((fragment) => {
			if (fragment) {
				const element = document.getElementById(fragment);

				setTimeout(() => {
					if (element) {
						element.scrollIntoView({ behavior: 'smooth' });
					}
				}, 100);
			}
		});
	}
}
