const INITIAL_CLASS = document.body.className;
const INITIAL_STYLE = document.body.style.cssText;

/**
 * Gives `<body>` back the classes and inline style it had when the tests started. Dialogs
 * (ng-bootstrap's `NgbModal`) add `modal-open` and scroll-locking styles to it, which stay
 * when the test ends with the dialog open. Runs after every test (`src/test.ts`).
 */
export function restoreBody(): void {
  document.body.className = INITIAL_CLASS;
  document.body.style.cssText = INITIAL_STYLE;
}
