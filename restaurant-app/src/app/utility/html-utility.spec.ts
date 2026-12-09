import {HtmlUtility} from './html-utility';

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
      const scroll = spyOn(section, 'scrollIntoView');

      HtmlUtility.scrollIntoView(SECTION_ID);

      expect(scroll.calls.allArgs()).toEqual([[{behavior: 'smooth'}]]);
    });

    it('does nothing when no element has the given id', () => {
      const scroll = spyOn(section, 'scrollIntoView');

      HtmlUtility.scrollIntoView('missing');

      expect(scroll.calls.count()).toBe(0);
    });
  });
});
