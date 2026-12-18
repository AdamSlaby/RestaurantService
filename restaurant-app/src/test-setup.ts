import userEvent from '@testing-library/user-event';

import { restoreBody } from './testing/body';
import { restoreViewport } from './testing/viewport';
import { restoreWindowWidth } from './testing/window-width';

type Setup = typeof userEvent.setup;

const realSetup: Setup = userEvent.setup.bind(userEvent);

// Every user-event instance moves the fake clock while it waits, when a test runs on fake timers.
const setup: Setup = (options) =>
	realSetup({
		delay: null,
		advanceTimers: (delay) => (vi.isFakeTimers() ? vi.advanceTimersByTimeAsync(delay).then() : undefined),
		...options,
	});

Object.assign(userEvent, { setup });

// Testing Library's waitFor and findBy* move the clock only for a global `jest`.
Object.assign(globalThis, { jest: { advanceTimersByTime: (delay: number) => vi.advanceTimersByTime(delay) } });

afterEach(async () => {
	vi.useRealTimers();
	restoreWindowWidth();
	restoreBody();
	await restoreViewport();
});
