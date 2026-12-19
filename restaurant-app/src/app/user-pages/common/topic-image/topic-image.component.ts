import { Component, ChangeDetectionStrategy, input } from '@angular/core';

@Component({
	selector: 'app-topic-image',
	templateUrl: './topic-image.component.html',
	styleUrls: ['./topic-image.component.scss'],
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TopicImageComponent {
	readonly urlImage = input.required<string>();
	readonly minHeight = input.required<number>();
	readonly content = input.required<string>();
}
