import { Component, input } from '@angular/core';

@Component({
	selector: 'app-topic-image',
	templateUrl: './topic-image.component.html',
})
export class TopicImageComponent {
	public readonly urlImage = input.required<string>();
	public readonly minHeight = input.required<number>();
	public readonly content = input.required<string>();
	/** Whether the title is the page's main heading (`h1`) or a section's (`h2`). */
	public readonly primary = input(true);
}
