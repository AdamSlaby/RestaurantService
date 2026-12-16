import { Component, ChangeDetectionStrategy } from '@angular/core';

@Component({
	selector: 'app-news',
	templateUrl: './news.component.html',
	styleUrls: ['./news.component.scss'],
	changeDetection: ChangeDetectionStrategy.Eager,
	standalone: false,
})
export class NewsComponent {
	newsImg = 'assets/news_image.jpg';
}
