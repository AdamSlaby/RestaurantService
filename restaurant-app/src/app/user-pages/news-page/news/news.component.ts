import { Component, ChangeDetectionStrategy } from '@angular/core';
import { RouterOutlet } from '@angular/router';

import { FooterComponent } from '../../common/footer/footer.component';
import { HeaderComponent } from '../../common/header/header.component';
import { TopicImageComponent } from '../../common/topic-image/topic-image.component';

@Component({
	selector: 'app-news',
	templateUrl: './news.component.html',
	styleUrls: ['./news.component.scss'],
	changeDetection: ChangeDetectionStrategy.OnPush,
	imports: [HeaderComponent, TopicImageComponent, RouterOutlet, FooterComponent],
})
export class NewsComponent {
	newsImg = 'assets/news_image.jpg';
}
