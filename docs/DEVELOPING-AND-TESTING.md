# Developing and testing

Use Node.js 22.12 or newer, npm, zip, and unzip. The original dependency lockfile is the source of truth. From the directory containing package.json:

```sh
npm ci
npm run build
npx playwright install chromium
npm run format:check
npm run typecheck
npm test
npm audit
```

By default, Playwright runs on the Vite production preview rather than the dev server. The test suite covers core rules, browser interactions, extension adapter mocks, production assets, and selected axe-core rules. Configure `BASEERA_CHROMIUM` to use a locally installed binary. Use `BASEERA_TEST_URL` to point to a running authorized deployment. The Phase F evidence includes an independent static-subpath run. TypeScript unused declarations are also checked with `npm exec -- tsc --noEmit --noUnusedLocals --noUnusedParameters`. There is no separate lint task.

Run `npm run dev` for source editing. For SDK integration, see [SDK.md](SDK.md). Record engine event mocks separately from audible playback, and automated semantics separately from assistive-technology testing.
