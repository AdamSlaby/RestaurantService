import { TestBed } from '@angular/core/testing';
import { RouterTestingModule } from '@angular/router/testing';
import { AppComponent } from './app.component';

describe('AppComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [
        RouterTestingModule
      ],
      declarations: [
        AppComponent
      ],
    }).compileComponents();
  });

  it('creates the app shell with a router outlet that hosts every page', () => {
    const fixture = TestBed.createComponent(AppComponent);

    fixture.detectChanges();

    const outlets = (fixture.nativeElement as HTMLElement).querySelectorAll('router-outlet');
    expect(outlets.length).toBe(1);
  });
});
