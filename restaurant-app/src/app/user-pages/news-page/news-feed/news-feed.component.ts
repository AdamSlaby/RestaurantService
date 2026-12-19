import { DatePipe } from '@angular/common';
import { Component, ChangeDetectionStrategy, inject } from '@angular/core';
import { RouterLink } from '@angular/router';

import { NewsFeedStore } from './news-feed.store';

@Component({
	selector: 'app-news-feed',
	templateUrl: './news-feed.component.html',
	styleUrls: ['./news-feed.component.scss'],
	providers: [NewsFeedStore],
	changeDetection: ChangeDetectionStrategy.OnPush,
	imports: [RouterLink, DatePipe],
})
export class NewsFeedComponent {
	protected readonly store = inject(NewsFeedStore);
}
