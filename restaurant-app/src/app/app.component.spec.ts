import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { asInstance } from '../testing/typed';
import { AppComponent } from './app.component';

describe('AppComponent', () => {
	beforeEach(async () => {
		await TestBed.configureTestingModule({
			imports: [AppComponent],
			providers: [provideRouter([])],
		}).compileComponents();
	});

	it('creates the app shell with a router outlet that hosts every page', () => {
		const fixture = TestBed.createComponent(AppComponent);

		fixture.detectChanges();

		const outlets = asInstance(fixture.nativeElement, HTMLElement).querySelectorAll('router-outlet');

		expect(outlets.length).toBe(1);
	});
});
