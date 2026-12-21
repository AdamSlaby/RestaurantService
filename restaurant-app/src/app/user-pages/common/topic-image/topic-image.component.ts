import { Component, input } from '@angular/core';

@Component({
	selector: 'app-topic-image',
	templateUrl: './topic-image.component.html',
	styleUrls: ['./topic-image.component.scss'],
})
export class TopicImageComponent {
	public readonly urlImage = input.required<string>();
	public readonly minHeight = input.required<number>();
	public readonly content = input.required<string>();
}
