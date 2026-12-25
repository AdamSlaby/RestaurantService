import { AfterViewInit, Component, ElementRef, inject, signal, viewChildren } from '@angular/core';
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

	private readonly sectionLinks = viewChildren<ElementRef<HTMLElement>>('sectionLink');
	protected readonly activeFragment = signal<string | null>(null);
	/** Whether the section links lie on a section's image, where they are light. */
	protected readonly linksOnImage = signal(false);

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
		const links = this.sectionLinks().map((link) => link.nativeElement);
		const anchors = this.store.sections().map(({ anchor }) => anchor);

		for (const anchor of anchors) {
			this.isSectionActive(anchor);
		}

		this.linksOnImage.set(
			anchors
				.map((anchor) => document.getElementById(anchor))
				.some((image) => image && this.checkSideNavOverlapImage(image, links[0], links[links.length - 1])),
		);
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
}
