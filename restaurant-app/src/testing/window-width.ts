const ACTUAL = Object.getOwnPropertyDescriptor(window, 'innerWidth');

/**
 * Makes the page see a window `width` pixels wide (`window.innerWidth`), for pages that
 * show or hide parts by width in code. The test runner's own window is narrower than a
 * desktop browser. Only `innerWidth` changes, not the layout or CSS media queries.
 */
export function setWindowWidth(width: number): void {
  Object.defineProperty(window, 'innerWidth', {configurable: true, get: () => width});
}

/** Gives back the real `window.innerWidth`. Runs after every test (`src/test.ts`). */
export function restoreWindowWidth(): void {
  if (ACTUAL) {
    Object.defineProperty(window, 'innerWidth', ACTUAL);
  }
}
