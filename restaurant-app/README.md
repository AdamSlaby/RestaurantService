# restaurant-app

Angular 22 frontend of RestaurantService.

## Setup

- Node: the version in `.nvmrc` (`nvm use`).
- pnpm: pinned in `package.json` (`packageManager`); run `corepack enable` once.
- `pnpm install` installs the dependencies. `pnpm-workspace.yaml` lists which packages may run install scripts and holds back releases younger than 7 days.

## Commands

- `pnpm start`: dev server at `http://localhost:4200/`, reloads on change. The backend gateway is expected at `http://localhost:9000`.
- `pnpm run build`: production build into `dist/restaurant-app/browser`.
- `pnpm run test:ci`: the whole Karma suite in headless Chrome, once (`CHROME_BIN` must point to Chrome). CI runs `pnpm install --frozen-lockfile`, the build and this.
- `pnpm exec ng test`: the suite in watch mode.

## Docker

After `pnpm run build`, `docker build .` serves `dist/restaurant-app/browser` with nginx on port 4200 (`nginx.conf`, unknown paths fall back to `index.html`).
