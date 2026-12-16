import { Component, Input, ChangeDetectionStrategy } from '@angular/core';

@Component({
	selector: 'app-topic-image',
	templateUrl: './topic-image.component.html',
	styleUrls: ['./topic-image.component.scss'],
	changeDetection: ChangeDetectionStrategy.Eager,
	standalone: false,
})
export class TopicImageComponent {
	@Input() urlImage!: string;
	@Input() minHeight!: number;
	@Input() content!: string;
}
