import { AfterViewInit, ChangeDetectorRef, Component, ChangeDetectionStrategy, inject } from '@angular/core';
import { ActivatedRoute } from '@angular/router';

import { FooterComponent } from '../../common/footer/footer.component';
import { HeaderComponent } from '../../common/header/header.component';
import { TopicImageComponent } from '../../common/topic-image/topic-image.component';
import { DishListComponent } from '../dish-list/dish-list.component';
import { MenuPageStore } from './menu-page.store';

@Component({
	selector: 'app-menu',
	templateUrl: './menu.component.html',
	styleUrls: ['./menu.component.scss'],
	providers: [MenuPageStore],
	changeDetection: ChangeDetectionStrategy.Eager,
	imports: [HeaderComponent, TopicImageComponent, DishListComponent, FooterComponent],
})
export class MenuComponent implements AfterViewInit {
	protected readonly store = inject(MenuPageStore);
	private route = inject(ActivatedRoute);
	private cd = inject(ChangeDetectorRef);

	soupImg = 'assets/soup-image.jpg';
	mainDishImg = 'assets/main_dish_image.jpg';
	fishImg = 'assets/fish_image.jpg';
	saladImg = 'assets/salad-image.jpg';
	dessertImg = 'assets/dessert_image.jpg';
	beverageImg = 'assets/beverage-picture.jpg';
	activeFragment!: string;

	ngAfterViewInit() {
		this.route.fragment.subscribe((fragment) => {
			const element = document.querySelector('#' + fragment);

			setTimeout(() => {
				if (element && fragment) {
					element.scrollIntoView();
					this.activeFragment = fragment;
				}
			}, 100);
		});
	}

	isSectionActive(fragment: string) {
		const image = document.getElementById(fragment);
		const content = document.getElementById(fragment + 'Content');

		if (image && content) {
			if (
				window.scrollY >= window.scrollY + image.getBoundingClientRect().top &&
				window.scrollY < window.scrollY + content.getBoundingClientRect().bottom
			) {
				this.activeFragment = fragment;
				this.cd.detectChanges();
			}
		}
	}

	onScroll() {
		const images: HTMLElement[] = [];
		const links: HTMLElement[] = [];
		const imagesDivIds = ['soup', 'main-dish', 'fish', 'salad', 'dessert', 'beverage'];
		const linkIds = ['soupLink', 'mainDishLink', 'fishLink', 'saladLink', 'dessertLink', 'beverageLink'];

		for (let i = 0; i < imagesDivIds.length; i++) {
			this.isSectionActive(imagesDivIds[i]);

			const image = document.getElementById(imagesDivIds[i]);
			const link = document.getElementById(linkIds[i]);

			if (image) {
				images.push(image);
			}

			if (link) {
				links.push(link);
			}
		}

		for (const image of images) {
			if (this.checkSideNavOverlapImage(image, links[0], links[links.length - 1])) {
				for (const link of links) {
					link.classList.remove('btn-outline-grey');

					if (!link.classList.contains('btn-outline-light')) {
						link.classList.add('btn-outline-light');
					}
				}

				break;
			} else {
				for (const link of links) {
					link.classList.remove('btn-outline-light');

					if (!link.classList.contains('btn-outline-grey')) {
						link.classList.add('btn-outline-grey');
					}
				}
			}
		}
	}

	checkSideNavOverlapImage(imageDiv: HTMLElement, linkTop: HTMLElement, linkBottom: HTMLElement): boolean {
		const topImageBorder = imageDiv.getBoundingClientRect().top;
		const bottomImageBorder = imageDiv.getBoundingClientRect().bottom;
		const topLinkBorder = linkTop.getBoundingClientRect().top;
		const bottomLinkBorder = linkBottom.getBoundingClientRect().bottom;

		return topImageBorder < topLinkBorder && bottomImageBorder > bottomLinkBorder;
	}

	scrollToSection(section: string) {
		const element = document.getElementById(section);

		if (element) {
			element.scrollIntoView();
		}
	}
}
