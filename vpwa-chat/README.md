# VPWA Chat (vpwa-chat)

## Install the dependencies

```bash
pnpm install
# or: yarn/npm/bun install
```

### Start the app in development mode (HMR, error reporting, etc.)

```bash
quasar dev
```

### Format & Lint the files

```bash
pnpm run lint
# or: yarn/npm/bun run lint
```

...or just check formatting & linting:

```bash
pnpm run lint:check
# or: yarn/npm/bun run lint:check
```

### Build the app for production

```bash
quasar build
```

### Build and try the installable app locally

```bash
pnpm run build:pwa
python3 -m http.server 9000 --bind 127.0.0.1 --directory dist/pwa
```

With the backend running, open `http://localhost:9000` in Chrome and use the install
option in the address bar. Stop the frontend dev server first if it already uses that port.

### Customize the configuration

See [Configuring quasar.config.js](https://v2.quasar.dev/quasar-cli-vite/quasar-config-file).
