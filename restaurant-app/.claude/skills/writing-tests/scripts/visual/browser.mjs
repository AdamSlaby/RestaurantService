// Helpers for visual-check scenarios: headless Chrome driven through the DevTools protocol,
// so mouse input is real (hover, :focus-visible, dropdown placement behave as for a user).
// Run with the Node version in .nvmrc (built-in WebSocket). Chrome comes from CHROME_BIN, or else the newest
// chrome-headless-shell installed by @puppeteer/browsers under ~/.cache/chrome-for-testing (non-interactive
// shells do not read ~/.bashrc, where CHROME_BIN is set).
import { spawn } from 'node:child_process';
import { existsSync, readdirSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function chromeBinary() {
	if (process.env.CHROME_BIN) {
		return process.env.CHROME_BIN;
	}

	const root = join(homedir(), '.cache', 'chrome-for-testing', 'chrome-headless-shell');
	const found = (existsSync(root) ? readdirSync(root) : [])
		.sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))
		.map((version) => join(root, version, 'chrome-headless-shell-linux64', 'chrome-headless-shell'))
		.filter((binary) => existsSync(binary))
		.pop();

	if (!found) {
		throw new Error(`No Chrome: set CHROME_BIN or install chrome-headless-shell under ${root}`);
	}

	return found;
}

/** Opens a page in a fresh headless Chrome of the given window size. */
export async function openBrowser({ width = 1400, height = 900, port = 9330 } = {}) {
	const chrome = spawn(
		chromeBinary(),
		[
			'--headless',
			'--no-sandbox',
			'--hide-scrollbars',
			`--window-size=${width},${height}`,
			`--remote-debugging-port=${port}`,
			'about:blank',
		],
		{ stdio: 'ignore' },
	);
	let pages;
	for (let i = 0; i < 50 && !pages; i++) {
		await sleep(200);
		pages = await fetch(`http://127.0.0.1:${port}/json`)
			.then((r) => r.json())
			.catch(() => null);
	}
	const ws = new WebSocket(pages.find((p) => p.type === 'page').webSocketDebuggerUrl);
	await new Promise((resolve) => (ws.onopen = resolve));
	let id = 0;
	const waiting = new Map();
	ws.onmessage = (message) => {
		const data = JSON.parse(message.data);
		if (waiting.has(data.id)) {
			waiting.get(data.id)(data.result);
			waiting.delete(data.id);
		}
	};
	const send = (method, params = {}) =>
		new Promise((resolve) => {
			waiting.set(++id, resolve);
			ws.send(JSON.stringify({ id, method, params }));
		});
	const evaluate = async (expr) =>
		(await send('Runtime.evaluate', { expression: expr, returnByValue: true })).result.value;
	const waitFor = async (expr, tries = 50) => {
		for (let i = 0; i < tries && !(await evaluate(expr)); i++) await sleep(200);
	};
	const centre = (expr) =>
		evaluate(
			`(() => { const r = (${expr}).getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; })()`,
		);
	const mouse = (type, [x, y]) => send('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 });
	const away = async () => {
		await mouse('mouseMoved', [width - 5, height - 5]);
		await sleep(300);
	};

	return {
		send,
		evaluate,
		waitFor,
		sleep,
		/**
		 * Opens `path` of the app with session and local storage set first. The visitor has chosen Polish
		 * (`language` in local storage), since headless Chrome asks for en-US and ignores `--lang`; give
		 * `local: { language: 'en' }` for English.
		 */
		async open(base, path, { session = {}, local = {} } = {}) {
			const stored = { language: 'pl', ...local };
			await send('Page.navigate', { url: base + '/' });
			await waitFor("document.readyState === 'complete'");
			await evaluate(`(() => { const s = ${JSON.stringify(session)}, l = ${JSON.stringify(stored)};
        Object.entries(s).forEach(([k, v]) => sessionStorage.setItem(k, v));
        Object.entries(l).forEach(([k, v]) => localStorage.setItem(k, v)); })()`);
			await send('Page.navigate', { url: base + path });
		},
		/** Turns off transitions and animations, so a capture never catches one halfway. */
		async still() {
			await evaluate(
				"(() => { const s = document.createElement('style'); s.textContent = '*, *::before, *::after { transition: none !important; animation: none !important; }'; document.head.appendChild(s); })()",
			);
		},
		/** Scrolls instantly (Bootstrap turns on smooth scrolling, which a capture would catch halfway). */
		async scrollTo(top) {
			await evaluate(`window.scrollTo({top: ${top}, behavior: 'instant'})`);
			await sleep(300);
		},
		async hover(expr) {
			await mouse('mouseMoved', await centre(expr));
			await sleep(500);
		},
		async click(expr) {
			const point = await centre(expr);
			await mouse('mouseMoved', point);
			await mouse('mousePressed', point);
			await mouse('mouseReleased', point);
			await away();
			await sleep(500);
		},
		away,
		/** Saves a screenshot of the viewport, or of the whole page with `full`. */
		async shot(file, { full = false } = {}) {
			const params = { format: 'png' };
			if (full) {
				const h = await evaluate('document.documentElement.scrollHeight');
				Object.assign(params, {
					captureBeyondViewport: true,
					clip: { x: 0, y: 0, width, height: h, scale: 1 },
				});
			}
			const result = await send('Page.captureScreenshot', params);
			writeFileSync(file, Buffer.from(result.data, 'base64'));
		},
		/** Saves box and computed style of each `label: expression` element, for png.py pairs. */
		async dump(file, elements) {
			const list = Object.entries(elements)
				.map(([label, expr]) => `[${JSON.stringify(label)}, ${expr}]`)
				.join(', ');
			writeFileSync(
				file,
				await evaluate(`JSON.stringify([${list}].filter(([, e]) => e).map(([label, e]) => {
        const cs = getComputedStyle(e), style = {};
        for (let i = 0; i < cs.length; i++) style[cs[i]] = cs.getPropertyValue(cs[i]);
        const r = e.getBoundingClientRect();
        return {label, tag: e.tagName, box: [r.x, r.y + window.scrollY, r.width, r.height], style};
      }))`),
			);
		},
		close() {
			ws.close();
			chrome.kill();
		},
	};
}
