/** The body Spring Boot sends with an error no handler of the service catches. */
export interface ServerErrorReply {
	timestamp: string;
	status: number;
	error: string;
	message: string;
	path: string;
}

/**
 * A 500 as Spring Boot reports it. The services leave `message` empty (Spring's default); this one carries the
 * exception's message, as with `server.error.include-message`, the worst case: a page must not show it.
 */
export function aServerError(overrides: Partial<ServerErrorReply> = {}): ServerErrorReply {
	return {
		timestamp: '2026-12-18T10:00:00.000+00:00',
		status: 500,
		error: 'Internal Server Error',
		message: 'Connection refused',
		path: '/',
		...overrides,
	};
}
