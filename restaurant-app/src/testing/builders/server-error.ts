/** The body Spring Boot sends with an error no handler of the service catches. */
export interface ServerErrorReply {
	timestamp: string;
	status: number;
	error: string;
	message: string;
	path: string;
}

/** A 500 as Spring Boot reports it, with the exception's message, which a page must not show as its own. */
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
