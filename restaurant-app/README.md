# restaurant-app

Angular 22 frontend of RestaurantService.

## Setup

- Node: the version in `.nvmrc` (`nvm use`).
- pnpm: pinned in `package.json` (`packageManager`); run `corepack enable` once.
- `pnpm install` installs the dependencies. `pnpm-workspace.yaml` lists which packages may run install scripts and holds back releases younger than 7 days.

## Commands

- `pnpm start`: dev server at `http://localhost:4200/`, reloads on change. The backend gateway is expected at `http://localhost:9000`.
- `pnpm run build`: production build into `dist/restaurant-app/browser`.
- `pnpm run test:ci`: the whole suite once, with Vitest in headless Chromium (Angular's `unit-test` builder, Playwright); `CHROME_BIN` must point to a Chrome or Chromium executable.
- `pnpm exec ng test`: the suite in watch mode.
- `pnpm run format` / `format:check`: format with oxfmt (`.oxfmtrc.json`) or only check.
- `pnpm run lint` / `lint:fix`: ESLint through `ng lint` (`eslint.config.js`); rules that cannot fix themselves are warnings for now.
- `pnpm run knip`: unused files, exports and dependencies (`knip.json`).
- `pnpm run check`: all of the above that CI runs, in order: format check, lint, knip, build, tests. CI runs `pnpm install --frozen-lockfile`, then this.

## Git hooks

`pnpm install` installs them (`prepare` runs `lefthook install`; the configuration is `lefthook.yml` at the repository root). They act only on frontend changes; backend-only commits and pushes skip every job.

- pre-commit: `eslint --fix` and oxfmt on the staged files (fixes are staged again, unstaged changes stay out), then knip.
- commit-msg: commitlint with the Conventional Commits rules (`commitlint.config.js`), for commits that touch `restaurant-app/` or the frontend's root files.
- pre-push: `pnpm run typecheck` (templates included); the tests run in CI.

The hooks load the Node version from `.nvmrc` through nvm when it is installed (`.lefthookrc`), so they work from any terminal or editor.

## Docker

After `pnpm run build`, `docker build .` serves `dist/restaurant-app/browser` with nginx on port 4200 (`nginx.conf`, unknown paths fall back to `index.html`).
