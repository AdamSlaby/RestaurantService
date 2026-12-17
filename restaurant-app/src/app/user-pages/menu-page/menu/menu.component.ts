import { NgIf } from '@angular/common';
import {
	AfterViewInit,
	ChangeDetectorRef,
	Component,
	HostListener,
	OnInit,
	ChangeDetectionStrategy,
} from '@angular/core';
import { ActivatedRoute } from '@angular/router';

import { MenuService } from 'src/app/service/menu.service';

import { Dish } from '../../../model/dish/dish';
import { FooterComponent } from '../../common/footer/footer.component';
import { HeaderComponent } from '../../common/header/header.component';
import { TopicImageComponent } from '../../common/topic-image/topic-image.component';
import { DishListComponent } from '../dish-list/dish-list.component';

@Component({
	selector: 'app-menu',
	templateUrl: './menu.component.html',
	styleUrls: ['./menu.component.scss'],
	changeDetection: ChangeDetectionStrategy.Eager,
	imports: [HeaderComponent, TopicImageComponent, DishListComponent, NgIf, FooterComponent],
})
export class MenuComponent implements OnInit, AfterViewInit {
	innerWidth!: number;
	soupImg = 'assets/soup-image.jpg';
	mainDishImg = 'assets/main_dish_image.jpg';
	fishImg = 'assets/fish_image.jpg';
	saladImg = 'assets/salad-image.jpg';
	dessertImg = 'assets/dessert_image.jpg';
	beverageImg = 'assets/beverage-picture.jpg';
	menu!: Dish[];
	activeFragment!: string;

	constructor(
		private route: ActivatedRoute,
		private cd: ChangeDetectorRef,
		private menuService: MenuService,
	) {}

	ngOnInit(): void {
		this.menuService.getDishesFromMenu().subscribe(
			(data) => {
				this.menu = data;
			},
			(error) => {
				console.error(error);
			},
		);
	}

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
		this.innerWidth = window.innerWidth;
		this.cd.detectChanges();
	}

	@HostListener('window:resize')
	onResize() {
		this.innerWidth = window.innerWidth;
		this.cd.detectChanges();
	}

	getDishes(type: string, colNr: number) {
		if (this.menu) {
			const dishes = this.menu.filter((el) => el.type === type);
			const amountInCol = Math.ceil(dishes.length / 2.0);
			const firstIndex = colNr * amountInCol;
			const secondIndex = firstIndex + amountInCol;

			return dishes.slice(firstIndex, secondIndex);
		}

		return [];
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
