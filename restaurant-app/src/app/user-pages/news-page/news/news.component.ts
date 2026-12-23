import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';

import { TranslatePipe } from '@ngx-translate/core';

import { FooterComponent } from '../../common/footer/footer.component';
import { HeaderComponent } from '../../common/header/header.component';
import { TopicImageComponent } from '../../common/topic-image/topic-image.component';

@Component({
	selector: 'app-news',
	templateUrl: './news.component.html',
	imports: [TranslatePipe, HeaderComponent, TopicImageComponent, RouterOutlet, FooterComponent],
})
export class NewsComponent {
	protected newsImg = 'assets/news_image.jpg';
}
