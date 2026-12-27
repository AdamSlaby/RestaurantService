import { enableProdMode } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';

import { AppComponent } from './app/app.component';
import { appConfig } from './app/app.config';
import { environment } from './environments/environment';

if (environment.production) {
	enableProdMode();
}

/** `Temporal` is loaded first where the browser does not have it. */
async function start(): Promise<void> {
	if (!('Temporal' in globalThis)) {
		await import('temporal-polyfill/global');
	}

	await bootstrapApplication(AppComponent, appConfig);
}

void start();
