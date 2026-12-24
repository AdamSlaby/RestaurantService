# Visual check: proving a change keeps the look

Use it whenever a change must not alter what users see: an accessibility fix that turns an
icon into a button, a class renamed, an element type changed. The owner's condition for
such fixes is "looks the same", and the proof is screenshots of the production build,
before and after, compared pixel by pixel, plus the computed styles and boxes of the
elements that changed.

Tools in `scripts/visual/` (keep scenarios and screenshots in the session scratchpad, not
in the repository):

| Tool | What it does |
|---|---|
| `serve.py <site dir> <replies.json>` | Serves a build and a fake backend on `:8765`: requests under `/api` (where the app calls its backend, as through the dev proxy and nginx) are answered from a JSON file `{"GET": {path: body}, "POST": {...}, "PUT": …, "PATCH": …, "DELETE": …}` with paths without `/api`; a key with a query string matches only that query, one without matches any; a trailing slash makes no difference; unknown paths answer `{}`; a reply `{"$status": 400, "$body": {…}}` answers with that status (a form the backend refuses), any other with 200 |
| `browser.mjs` | Headless Chrome (from `CHROME_BIN`, otherwise the newest `chrome-headless-shell` under `~/.cache/chrome-for-testing`) through the DevTools protocol: `open` (with session and local storage), `still`, `scrollTo`, `hover`, `click`, `away`, `shot`, `dump`, `close`. Real mouse input, so hover, focus rings and dropdown placement behave as for a user |
| `png.py` | `diff a b`, `pairs <dir> <before> <after>` (every state, plus style and box differences from the dumps), `crop` (enlarged side-by-side view of a region) |

## Workflow

1. Write a scenario for the page (example below) and a `replies.json` with realistic data
   for every request the page sends while it opens and in the states you capture.
2. Capture "before" from the committed code:

   ```bash
   git stash                                   # only if the change is already in the tree
   . ~/.nvm/nvm.sh && nvm use && pnpm exec ng build
   rm -rf $SCRATCH/site-before && cp -r dist/restaurant-app/browser $SCRATCH/site-before
   python3 -I .claude/skills/writing-tests/scripts/visual/serve.py $SCRATCH/site-before $SCRATCH/replies.json &
   SCRATCH=$SCRATCH node $SCRATCH/scenario.mjs before    # from restaurant-app/, one run per state, see the example
   kill %1; git stash pop
   ```

3. Make the change, build, capture "after" the same way.
4. Compare: `python3 -I .claude/skills/writing-tests/scripts/visual/png.py pairs $SCRATCH before after`.
   Every state must say `identical` (or within 1/255 on a few dozen values, which is
   capture noise), and the changed elements must keep their boxes. Look at any difference
   with `png.py crop` before deciding what it is.
5. Report the states, widths and results in the step report and the progress line.

Capture at a 1400 px window (owner: the narrow window only when the change touches the
layout), at rest and in every state the change touches: hover, open dropdowns and tooltips,
dialogs, sorted tables, collapsed menus, a form's messages.

## Example scenario (employees page, manager)

```js
// Run from restaurant-app/, so the tools are found without an absolute path.
const {openBrowser} = await import(`${process.cwd()}/.claude/skills/writing-tests/scripts/visual/browser.mjs`);

const [label] = process.argv.slice(2);
const dir = process.env.SCRATCH;
const ACTION = i => `document.querySelectorAll('app-employees-page tbody tr')[0].querySelectorAll('td:last-child > *')[${i}]`;
// replies.json also needs GET /employee/own/profile: {"employeeId": 1, "fullName": "Jan Kowalski", "role": "manager", "restaurantId": 1}
const MANAGER = {role: 'manager', fullName: 'Jan Kowalski', restaurantId: '1', employeeId: '1'};

let port = 9400;
for (const state of ['table', 'hover-action', 'dialog']) {
  const b = await openBrowser({width: 1400, port: port++});
  await b.open('http://127.0.0.1:8765', '/admin/employees', {session: {restaurantId: '1'}, local: MANAGER});
  await b.waitFor("document.querySelectorAll('app-employees-page tbody tr').length === 3");
  await b.still();
  await b.sleep(3000);
  await b.away();
  if (state === 'hover-action') await b.hover(ACTION(1));
  if (state === 'dialog') await b.click(ACTION(2));
  await b.shot(`${dir}/${label}-${state}.png`);
  await b.dump(`${dir}/${label}-${state}.json`, {view: ACTION(0), edit: ACTION(1), dismiss: ACTION(2)});
  b.close();
}
```

Select elements in a way that finds both the old and the new markup (here "the children of
the last cell", not `button`), so the same scenario runs before and after.

## Pitfalls met so far

| Symptom | Cause | Remedy |
|---|---|---|
| Scrolled screenshots blank or unchanged | Bootstrap sets `scroll-behavior: smooth`; headless capture does not run the animation | `scrollTo` uses `behavior: 'instant'` |
| Same build differs from itself | A transition or animation caught halfway | `still()` before capturing |
| Whole screenshot shifted after a small change | The scenario scrolled an element into view whose box changed | Scroll to a fixed position or to an element the change does not touch |
| Focus ring only in "after" | A script `click()` gives focus without a pointer, so Chrome shows `:focus-visible` | Use `click()` from `browser.mjs` (real mouse events); mouse clicks show no ring |
| Tooltip or dropdown 2 px off | An icon (inline, padding outside its height) became a button (inline-block, 24 px line box); ng-bootstrap places popups from the anchor's box | Give the button the old box: `line-height` equal to the old height (19 px for 16 px text, 11 px for 10 px icons) |
| Link stretches across its column | A `<button>` shrinks to its text; an `<a>` with `d-flex` (block) fills the width, `w-auto` does not help outside a flex row | `d-table mx-auto` (or keep the flex parent) |
| Part of the page lands at one of two heights at random | Layout measured on a timer (the worker menu's labels once measured themselves after 500 ms) | Compare captures that landed the same way; record it as pre-existing |
| Differences only in a few text rows of the dashboard | Its cards show the current time ("Stan na godzinę 13:22"), which can change minute between two captures | Check the differing rows (a crop) and say so; or compare a page without a clock |
| `TypeError: Cannot read properties of undefined (reading 'result')` from `evaluate` or `waitFor` | The expression returned a DOM element, which the DevTools protocol cannot send back by value, so it answered with an error | Return a primitive: `!!document.querySelector(…)`, a count, a string |
| A click does nothing (no dialog, no validation messages) on a worker page | The element lies below the window inside the worker shell's scroll area; a real mouse click at its off-screen centre hits nothing | `scrollIntoView({ block: 'center', behavior: 'instant' })` on the element first, then `click`; for a full-page shot of a worker page set the scroll area's `flex` to `none` and its column's `height` to `auto` |
| Some captures of the narrow window come out at the wide window's size (1400 × 900 instead of 800 × 900), at random | `close()` does not wait for Chrome to exit, so the next `openBrowser` on the same debugging port attaches to the previous Chrome, which is still closing, with its window size | Give every `openBrowser` its own port (`openBrowser({width, port: port++})`, starting at 9400); check the sizes of the captures before comparing |
| A capture shows another page, or a click fails with `undefined is not iterable`, at the same place in every run | A Chrome left over from an earlier run still listens on one of the ports; the new run attaches to it. When both sides hit it, the pair compares two stale pages and reads as identical | Before a run, list the ports in use (`ps -eo args \| grep -o "remote-debugging-port=[0-9]*" \| sort \| uniq -c`) and start the run's ports above them (the scenario reads its first port from an environment variable); check that each state differs from the page at rest |
| A state's element is missing in both builds some days after the scenario was written | The replies hold fixed dates, and the page opens on the current day or week (a calendar, today's reservations) | Move the replies' dates to the current week, or write them relative to today |
| A capture of the current code shows English texts | The app starts in the browser's language; headless Chrome asks for en-US and ignores `--lang` | `open()` stores Polish as the visitor's choice; pass `local: { language: 'en' }` for English |
| Page or capture breaks with `ERR_CONNECTION_REFUSED` | A previous `serve.py` still runs on 8765 | `ps -eo pid,args \| grep "[s]erve.py"`, kill it |

Screenshots of the scratchpad disappear between sessions; the tools in `scripts/visual/`
stay with the skill.
