import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';

import { TranslatePipe } from '@ngx-translate/core';

import { FooterComponent } from '../common/footer/footer.component';
import { HeaderComponent } from '../common/header/header.component';
import { TopicImageComponent } from '../common/topic-image/topic-image.component';
import { DishListComponent } from '../menu-page/dish-list/dish-list.component';
import { MainPageStore } from './main-page.store';

@Component({
	selector: 'app-dashboard',
	templateUrl: './main-page.component.html',
	providers: [MainPageStore],
	imports: [TranslatePipe, HeaderComponent, TopicImageComponent, RouterLink, DishListComponent, FooterComponent],
})
export class MainPageComponent {
	protected readonly store = inject(MainPageStore);

	protected welcomeImg = 'assets/restaurant.jpg';
	protected menuImg = 'assets/menu.jpg';
	protected tableImg = 'assets/table.jpg';
}
