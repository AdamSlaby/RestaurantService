import { AfterViewInit, Component, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';

import { TranslatePipe } from '@ngx-translate/core';

import { LocalDatePipe } from '../../../pipe/local-date.pipe';
import { NewsInfoStore } from './news-info.store';

@Component({
	selector: 'app-news-info',
	templateUrl: './news-info.component.html',
	styleUrls: ['./news-info.component.scss'],
	providers: [NewsInfoStore],
	imports: [LocalDatePipe, TranslatePipe, RouterLink],
})
export class NewsInfoComponent implements AfterViewInit {
	protected readonly store = inject(NewsInfoStore);
	private route = inject(ActivatedRoute);

	constructor() {
		this.store.show(Number(this.route.snapshot.params['id']));
	}

	public ngAfterViewInit(): void {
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
