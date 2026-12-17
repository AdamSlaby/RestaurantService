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

	/** Declares how the backend answers every request with this method and path from now on. */
	public on(method: Method, path: string): { reply: (status: number, body: unknown) => void } {
		return { reply: (status, body) => this.replies.set(key(method, path), { status, body }) };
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
				if (this.requestsInFlight > 0 || router.currentNavigation()) {
					throw new Error(`Still ${this.requestsInFlight} requests in flight or a navigation`);
				}
			});

			return;
		}

		let elapsed = 0;

		do {
			for (; this.requestsInFlight > 0 || router.currentNavigation(); elapsed += SETTLE_STEP) {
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
		} while (this.requestsInFlight > 0 || router.currentNavigation());
	}

	/** Counts the request until its answer has reached the page's own code. */
	public readonly interceptor: HttpInterceptorFn = (request, next) => {
		this.requestsInFlight++;

		return next(request).pipe(finalize(() => this.requestsInFlight--));
	};

	/** Fails if the app sent a request for which the test declared no reply. */
	public verify(): void {
		if (this.unanswered.length > 0) {
			throw new Error(`Requests without a declared reply: ${this.unanswered.join(', ')}`);
		}
	}

	/** Records a request the app sent and answers it as declared; msw calls it for every request. */
	public async answer(request: Request): Promise<Response> {
		const url = new URL(request.url);
		const requestKey = key(request.method as Method, `${url.pathname.slice(API.length)}${url.search}`);
		const received = { body: await bodyOf(request), headers: headersOf(request) };

		this.received.set(requestKey, [...(this.received.get(requestKey) ?? []), received]);

		const reply = this.replies.get(requestKey);

		if (!reply) {
			this.unanswered.push(requestKey);

			return HttpResponse.error();
		}

		return typeof reply.body === 'string'
			? HttpResponse.text(reply.body, { status: reply.status })
			: HttpResponse.json(reply.body ?? null, { status: reply.status });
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

function key(method: Method, path: string): string {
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
