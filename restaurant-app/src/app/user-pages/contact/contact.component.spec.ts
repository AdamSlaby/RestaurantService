import {screen} from '@testing-library/angular';

import {anOpeningHour} from '../../../testing/builders/opening-hour';
import {aRestaurantInfo} from '../../../testing/builders/restaurant-info';
import {expectNoUnansweredRequests, renderApp} from '../../../testing/render-app';

/** Finds the element whose whole text, with spaces collapsed, is `text`. */
function byWholeText(text: string): (content: string, element: Element | null) => boolean {
  return (_, element) => element?.textContent?.replace(/\s+/g, ' ').trim() === text
    && Array.from(element.children).every(child => child.textContent?.replace(/\s+/g, ' ').trim() !== text);
}

describe('Contact page', () => {
  afterEach(() => expectNoUnansweredRequests());

  it('shows the opening hours as the restaurant\'s times the backend sends', async () => {
    await renderApp('/contact', {replies: backend =>
      backend.on('GET', '/restaurant/info/1').reply(200, aRestaurantInfo({openingHours: [anOpeningHour()]})),
    });

    expect(screen.queryByText(byWholeText('Poniedziałek: 10:00 - 22:00'))).not.toBeNull();
  });
});
