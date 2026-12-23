import { AfterViewInit, Component, inject, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';

import { TranslatePipe } from '@ngx-translate/core';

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
	imports: [TranslatePipe, HeaderComponent, TopicImageComponent, DishListComponent, FooterComponent],
})
export class MenuComponent implements AfterViewInit {
	protected readonly store = inject(MenuPageStore);
	private route = inject(ActivatedRoute);

	protected soupImg = 'assets/soup-image.jpg';
	protected mainDishImg = 'assets/main_dish_image.jpg';
	protected fishImg = 'assets/fish_image.jpg';
	protected saladImg = 'assets/salad-image.jpg';
	protected dessertImg = 'assets/dessert_image.jpg';
	protected beverageImg = 'assets/beverage-picture.jpg';
	protected readonly activeFragment = signal<string | null>(null);

	public ngAfterViewInit(): void {
		this.route.fragment.subscribe((fragment) => {
			const element = document.querySelector('#' + fragment);

			setTimeout(() => {
				if (element && fragment) {
					element.scrollIntoView();
					this.activeFragment.set(fragment);
				}
			}, 100);
		});
	}

	protected onScroll(): void {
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
				MenuComponent.showLinksAs(links, 'btn-outline-light', 'btn-outline-grey');

				break;
			} else {
				MenuComponent.showLinksAs(links, 'btn-outline-grey', 'btn-outline-light');
			}
		}
	}

	protected scrollToSection(section: string): void {
		const element = document.getElementById(section);

		if (element) {
			element.scrollIntoView();
		}
	}

	private isSectionActive(fragment: string): void {
		const image = document.getElementById(fragment);
		const content = document.getElementById(fragment + 'Content');

		if (image && content) {
			if (
				window.scrollY >= window.scrollY + image.getBoundingClientRect().top &&
				window.scrollY < window.scrollY + content.getBoundingClientRect().bottom
			) {
				this.activeFragment.set(fragment);
			}
		}
	}

	private checkSideNavOverlapImage(imageDiv: HTMLElement, linkTop: HTMLElement, linkBottom: HTMLElement): boolean {
		const topImageBorder = imageDiv.getBoundingClientRect().top;
		const bottomImageBorder = imageDiv.getBoundingClientRect().bottom;
		const topLinkBorder = linkTop.getBoundingClientRect().top;
		const bottomLinkBorder = linkBottom.getBoundingClientRect().bottom;

		return topImageBorder < topLinkBorder && bottomImageBorder > bottomLinkBorder;
	}

	/** Gives the side menu's links one outline style instead of the other. */
	private static showLinksAs(links: Element[], shown: string, hidden: string): void {
		for (const link of links) {
			link.classList.remove(hidden);
			link.classList.add(shown);
		}
	}
}
