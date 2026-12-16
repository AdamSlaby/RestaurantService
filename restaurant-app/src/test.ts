// This file is required by karma.conf.js and loads recursively all the .spec and framework files

import 'zone.js/testing';
import { getTestBed } from '@angular/core/testing';
import {
  BrowserDynamicTestingModule,
  platformBrowserDynamicTesting
} from '@angular/platform-browser-dynamic/testing';

import { restoreBody } from './testing/body';
import { restoreWindowWidth } from './testing/window-width';

// First, initialize the Angular testing environment.
getTestBed().initTestEnvironment(
  BrowserDynamicTestingModule,
  platformBrowserDynamicTesting(),
);

// Undo what flow tests change outside the app, so no test depends on another.
afterEach(() => {
  restoreWindowWidth();
  restoreBody();
});
