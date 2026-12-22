import { DatePipe } from '@angular/common';
import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';

import { TranslatePipe } from '@ngx-translate/core';

import { NewsFeedStore } from './news-feed.store';

@Component({
	selector: 'app-news-feed',
	templateUrl: './news-feed.component.html',
	styleUrls: ['./news-feed.component.scss'],
	providers: [NewsFeedStore],
	imports: [TranslatePipe, RouterLink, DatePipe],
})
export class NewsFeedComponent {
	protected readonly store = inject(NewsFeedStore);
}
