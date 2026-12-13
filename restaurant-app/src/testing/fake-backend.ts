import {HttpBackend, HttpErrorResponse, HttpEvent, HttpRequest, HttpResponse} from '@angular/common/http';
import {waitFor} from '@testing-library/angular';
import {Observable} from 'rxjs';

/** Base URL of the backend gateway, as the app calls it. */
export const API = 'http://localhost:9000';

export type Method = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

/** A request as the backend received it: the JSON body parsed, the headers by name. */
export interface ReceivedRequest {
  body: unknown;
  headers: Record<string, string>;
}

interface Reply {
  status: number;
  body: unknown;
}

const STATUS_TEXT: Record<number, string> = {
  200: 'OK',
  400: 'Bad Request',
  401: 'Unauthorized',
  403: 'Forbidden',
  404: 'Not Found',
  500: 'Internal Server Error',
};

/**
 * The backend as a flow test sees it, in the style of Mock Service Worker: the test
 * declares how the backend answers before it acts (`on(...).reply(...)`), then reads
 * what the backend received (`requests(...)`). Requests are matched by method and path,
 * without the base URL.
 *
 * Replies arrive asynchronously, like real responses; `settled()` waits for them.
 * Request and response bodies go through JSON, as they would over the network.
 *
 * Implemented as Angular's `HttpBackend` for now; to be replaced by msw at the Vitest
 * migration (plan step C1) without changing this interface.
 */
export class FakeBackend implements HttpBackend {
  private readonly replies = new Map<string, Reply>();
  private readonly received = new Map<string, ReceivedRequest[]>();
  private readonly unanswered: string[] = [];
  private repliesInFlight = 0;

  /** Declares how the backend answers every request with this method and path from now on. */
  on(method: Method, path: string): {reply: (status: number, body: unknown) => void} {
    return {reply: (status, body) => this.replies.set(key(method, path), {status, body})};
  }

  /** The requests received so far with this method and path, oldest first. */
  requests(method: Method, path: string): ReceivedRequest[] {
    return this.received.get(key(method, path)) ?? [];
  }

  /** Waits until every request that has a declared reply has been answered and the page has processed the answer. */
  async settled(): Promise<void> {
    await waitFor(() => {
      if (this.repliesInFlight > 0) {
        throw new Error(`${this.repliesInFlight} replies still on their way`);
      }
    });
  }

  /** Fails if the app sent a request for which the test declared no reply. */
  verify(): void {
    if (this.unanswered.length > 0) {
      throw new Error(`Requests without a declared reply: ${this.unanswered.join(', ')}`);
    }
  }

  handle(request: HttpRequest<unknown>): Observable<HttpEvent<unknown>> {
    return new Observable(observer => {
      const requestKey = key(request.method as Method, request.url.replace(API, ''));
      const earlier = this.received.get(requestKey) ?? [];
      this.received.set(requestKey, [...earlier, {body: parsedBody(request), headers: headersOf(request)}]);
      const reply = this.replies.get(requestKey);
      if (!reply) {
        // Like a server that never answers; verify() reports it after the test.
        this.unanswered.push(requestKey);
        return;
      }

      this.repliesInFlight++;
      let delivered = false;
      // A macrotask in the caller's zone, as a real response would arrive.
      const timer = setTimeout(() => {
        delivered = true;
        this.repliesInFlight--;
        const body = request.responseType === 'text' ? asText(reply.body) : throughJson(reply.body);
        const statusText = STATUS_TEXT[reply.status] ?? 'Unknown';
        if (reply.status < 400) {
          observer.next(new HttpResponse({body, status: reply.status, statusText, url: request.url}));
          observer.complete();
        } else {
          observer.error(new HttpErrorResponse({error: body, status: reply.status, statusText, url: request.url}));
        }
      });
      return () => {
        // The app cancelled the request (unsubscribed) before the reply arrived.
        if (!delivered) {
          clearTimeout(timer);
          this.repliesInFlight--;
        }
      };
    });
  }
}

function key(method: Method, path: string): string {
  return `${method} ${path}`;
}

function parsedBody(request: HttpRequest<unknown>): unknown {
  const serialized = request.serializeBody();
  return typeof serialized === 'string' && request.detectContentTypeHeader() === 'application/json'
    ? JSON.parse(serialized)
    : serialized;
}

function headersOf(request: HttpRequest<unknown>): Record<string, string> {
  return Object.fromEntries(request.headers.keys().map(name => [name, request.headers.get(name)!]));
}

function throughJson(body: unknown): unknown {
  return body === null || body === undefined ? null : JSON.parse(JSON.stringify(body));
}

/** What the app receives for a request made with `responseType: 'text'`: the body as it went over the network. */
function asText(body: unknown): string | null {
  if (body === null || body === undefined) {
    return null;
  }
  return typeof body === 'string' ? body : JSON.stringify(body);
}
