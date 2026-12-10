import {screen} from '@testing-library/angular';

import {aNewsInfo} from '../../../../testing/builders/news-info';
import {expectNoUnansweredRequests, renderApp} from '../../../../testing/render-app';

describe('News list', () => {
  afterEach(() => expectNoUnansweredRequests());

  it('shows each news item\'s date as the day the backend sends', async () => {
    await renderApp('/news', {replies: backend =>
      backend.on('GET', '/news/list/info?pageNr=0').reply(200, [aNewsInfo({date: '2026-12-10'})]),
    });

    expect(screen.queryByText('10 grudnia 2026')).not.toBeNull();
  });
});
