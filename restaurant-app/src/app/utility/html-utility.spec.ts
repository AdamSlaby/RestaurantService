import { HtmlUtility } from './html-utility';

describe('HtmlUtility', () => {
	describe('scrollIntoView', () => {
		const SECTION_ID = 'customerForm';
		let section: HTMLElement;

		beforeEach(() => {
			section = document.createElement('section');
			section.id = SECTION_ID;
			document.body.appendChild(section);
		});

		afterEach(() => {
			section.remove();
		});

		it('smoothly scrolls the element with the given id into view', () => {
			const scroll = vi.spyOn(section, 'scrollIntoView').mockReturnValue(undefined);

			HtmlUtility.scrollIntoView(SECTION_ID);

			expect(vi.mocked(scroll).mock.calls).toEqual([[{ behavior: 'smooth' }]]);
		});

		it('does nothing when no element has the given id', () => {
			const scroll = vi.spyOn(section, 'scrollIntoView').mockReturnValue(undefined);

			HtmlUtility.scrollIntoView('missing');

			expect(vi.mocked(scroll).mock.calls.length).toBe(0);
		});
	});
});
