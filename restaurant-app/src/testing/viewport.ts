import { page } from 'vitest/browser';

/** The test window's size, as `browserViewport` in `angular.json` sets it. */
const DEFAULT_WIDTH = 785;
const DEFAULT_HEIGHT = 600;

let resized = false;

/** Resizes the test window and waits for its `resize` event, so it cannot reach a page started later. */
async function resize(width: number): Promise<void> {
	const settled = new Promise((resolve) => window.addEventListener('resize', resolve, { once: true }));

	await page.viewport(width, DEFAULT_HEIGHT);
	await settled;
}

/** Resizes the test window to `width` pixels, so CSS media queries and the layout follow it. */
export async function setViewportWidth(width: number): Promise<void> {
	resized = true;
	await resize(width);
}

/** Gives the test window its default size again after a test that resized it. Runs after every test. */
export async function restoreViewport(): Promise<void> {
	if (resized) {
		resized = false;
		await resize(DEFAULT_WIDTH);
	}
}
