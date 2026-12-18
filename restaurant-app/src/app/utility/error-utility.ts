import { HttpErrorResponse } from '@angular/common/http';

export class ErrorUtility {
	/** Whether the backend refused the request itself (4xx), so the page shows why; other failures get the global message. */
	public static isRejection(error: unknown): error is HttpErrorResponse {
		return error instanceof HttpErrorResponse && error.status >= 400 && error.status < 500;
	}

	/** The backend's messages by field from a refusal, with field names renamed by `formFields`; empty for anything else. */
	public static fieldErrors(error: unknown, formFields: Record<string, string> = {}): Map<string, string> {
		const body: unknown = ErrorUtility.isRejection(error) ? error.error : null;

		if (typeof body !== 'object' || body === null || Array.isArray(body)) {
			return new Map();
		}

		return new Map(
			Object.entries(body)
				.filter((entry): entry is [string, string] => typeof entry[1] === 'string')
				.map(([field, message]) => [formFields[field] ?? field, message]),
		);
	}

	/** The backend's reason for a refusal (its first message), or `fallback` for any other failure. */
	public static reason(error: unknown, fallback: string): string {
		return ErrorUtility.fieldErrors(error).values().next().value ?? fallback;
	}
}
