import { HttpInterceptorFn } from '@angular/common/http';
import { ApplicationRef } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';

import { XMLHttpRequestInterceptor } from '@mswjs/interceptors/XMLHttpRequest';
import { waitFor } from '@testing-library/dom';
import { http, HttpResponse } from 'msw';
import { defineNetwork, InterceptorSource } from 'msw/experimental';
import { finalize } from 'rxjs';

/** Fake time `settled()` lets pass per step, and at most in all, while it waits for replies. */
const SETTLE_STEP = 10;
const SETTLE_LIMIT = 30_000;
/** Real animation frames `settled()` lets pass at the end, for browser work the fake clock does not drive. */
const SETTLE_FRAMES = 3;

/** Base URL of the backend gateway, as the app calls it. */
const API = '/api';

export type Method = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

/** A request as the backend received it: the body as the server reads it, the headers by name. */
export interface ReceivedRequest {
	body: unknown;
	headers: Record<string, string>;
}

interface Reply {
	status: number;
	body: unknown;
	headers?: Record<string, string>;
	/** Held until the test releases it (`replyLater`). */
	released?: Promise<void>;
}

let current: FakeBackend | undefined;
let enabled: Promise<void> | undefined;

/**
 * The backend as a flow test sees it, on Mock Service Worker: the test declares how the
 * backend answers before it acts (`on(...).reply(...)`), then reads what the backend
 * received (`requests(...)`). Requests are matched by method and path, without the base URL.
 *
 * The app's requests go through its real HTTP stack, `XMLHttpRequest` included, and msw
 * answers them in the page (interceptors, no service worker: the specs run in parallel
 * frames that would race to register one), so bodies are serialised and parsed as over the
 * network. `settled()` waits until every request has been answered and the page has
 * processed the answer; to know that, `renderApp` also adds the backend's `interceptor`,
 * which counts the requests in flight, after the app's own interceptors.
 */
export class FakeBackend {
	private readonly replies = new Map<string, Reply>();
	private readonly onceReplies = new Map<string, Reply[]>();
	private heldReplies = 0;
	private readonly received = new Map<string, ReceivedRequest[]>();
	private readonly unanswered: string[] = [];
	private requestsInFlight = 0;

	/** The backend of the test that is running, started for it by `renderApp`. */
	public static async start(): Promise<FakeBackend> {
		const backend = new FakeBackend();

		current = backend;

		enabled ??= enableNetwork();
		await enabled;

		return backend;
	}

	public static current(): FakeBackend {
		if (!current) {
			throw new Error('No fake backend is running; open the page with renderApp first');
		}

		return current;
	}

	/**
	 * Declares how the backend answers requests with this method and path: `reply` every one from now on;
	 * `replyLater` only the next one, and only when the test calls `release()` (then `reply` again), like a slow
	 * network: `settled()` does not wait for a held answer, so the test can act before it arrives.
	 */
	public on(
		method: Method,
		path: string,
	): {
		reply: (status: number, body: unknown, headers?: Record<string, string>) => void;
		replyLater: (status: number, body: unknown) => { release: () => void };
	} {
		const requestKey = key(method, path);

		return {
			reply: (status, body, headers) => this.replies.set(requestKey, { status, body, headers }),
			replyLater: (status, body): { release: () => void } => {
				let release = (): void => undefined;
				const released = new Promise<void>((resolve) => (release = resolve));

				this.onceReplies.set(requestKey, [
					...(this.onceReplies.get(requestKey) ?? []),
					{ status, body, released },
				]);

				return { release };
			},
		};
	}

	/** The requests received so far with this method and path, oldest first. */
	public requests(method: Method, path: string): ReceivedRequest[] {
		return this.received.get(key(method, path)) ?? [];
	}

	/**
	 * Waits until every request the app sent has been answered, the page has processed the answers and no navigation
	 * is running. Checks again after its rounds of real frames: on a busy machine the browser may handle the last
	 * click only then, and that click can start a request.
	 */
	public async settled(): Promise<void> {
		const router = TestBed.inject(Router);

		if (!vi.isFakeTimers()) {
			await waitFor(() => {
				if (this.requestsInFlight > this.heldReplies || router.currentNavigation()) {
					throw new Error(`Still ${this.requestsInFlight} requests in flight or a navigation`);
				}
			});

			return;
		}

		let elapsed = 0;

		do {
			for (; this.requestsInFlight > this.heldReplies || router.currentNavigation(); elapsed += SETTLE_STEP) {
				if (elapsed > SETTLE_LIMIT) {
					throw new Error(
						`Still ${this.requestsInFlight} requests in flight or a navigation after ${SETTLE_LIMIT} ms`,
					);
				}

				await vi.advanceTimersByTimeAsync(SETTLE_STEP);
			}

			for (let round = 0; round < SETTLE_FRAMES; round++) {
				TestBed.inject(ApplicationRef).tick();
				await new Promise((resolve) => requestAnimationFrame(resolve));
				await vi.advanceTimersByTimeAsync(SETTLE_STEP);
			}

			TestBed.inject(ApplicationRef).tick();
		} while (this.requestsInFlight > this.heldReplies || router.currentNavigation());
	}

	/** Counts the request until its answer has reached the page's own code. */
	public readonly interceptor: HttpInterceptorFn = (request, next) => {
		this.requestsInFlight++;

		return next(request).pipe(finalize(() => this.requestsInFlight--));
	};

	/**
	 * Fails the test if the app sent a request for which the test declared no reply. A soft failure: it runs in
	 * `afterEach`, and a throwing hook would skip the cleanup hooks after it (TestBed's reset, the window's size),
	 * so every later test of the file would fail too.
	 */
	public verify(): void {
		expect.soft(this.unanswered, 'Requests without a declared reply').toEqual([]);
	}

	/** Records a request the app sent and answers it as declared; msw calls it for every request. */
	public async answer(request: Request): Promise<Response> {
		const url = new URL(request.url);
		const requestKey = key(request.method, `${url.pathname.slice(API.length)}${url.search}`);
		// Chosen before the body is read, so requests to the same address are matched in the order they were sent.
		const reply = this.onceReplies.get(requestKey)?.shift() ?? this.replies.get(requestKey);
		const received = { body: await bodyOf(request), headers: headersOf(request) };

		this.received.set(requestKey, [...(this.received.get(requestKey) ?? []), received]);

		if (!reply) {
			this.unanswered.push(requestKey);

			return HttpResponse.error();
		}

		if (reply.released) {
			this.heldReplies++;
			await reply.released;
			this.heldReplies--;
		}

		const init = { status: reply.status, headers: reply.headers };

		return typeof reply.body === 'string'
			? HttpResponse.text(reply.body, init)
			: HttpResponse.json(reply.body ?? null, init);
	}
}

async function enableNetwork(): Promise<void> {
	const network = defineNetwork({
		sources: [new InterceptorSource({ interceptors: [new XMLHttpRequestInterceptor()] })],
		handlers: [http.all(`${API}/*`, ({ request }) => current?.answer(request))],
		context: { quiet: true },
		onUnhandledFrame: 'error',
	});

	await network.enable();
}

function key(method: string, path: string): string {
	return `${method} ${path}`;
}

async function bodyOf(request: Request): Promise<unknown> {
	const type = request.headers.get('content-type') ?? '';

	if (type.startsWith('multipart/form-data')) {
		return request.formData();
	}

	const text = await request.text();

	if (text === '') {
		return null;
	}

	return type.startsWith('application/json') ? JSON.parse(text) : text;
}

/** Header names as HTTP writes them (`Authorization`), whatever case the browser reports them in. */
function headersOf(request: Request): Record<string, string> {
	return Object.fromEntries([...request.headers].map(([name, value]) => [canonical(name), value]));
}

function canonical(name: string): string {
	return name
		.split('-')
		.map((part) => part.charAt(0).toUpperCase() + part.slice(1))
		.join('-');
}
