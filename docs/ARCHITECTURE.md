# Architecture

The React and TypeScript web app uses hash navigation and Vite relative asset paths. Preferences are held in a shared session and can be persisted explicitly. The workspace, global panel, adaptive flow, and article previews consume the same normalized preferences and CSS tokens.

| Area | Source | Boundary |
|---|---|---|
| Web and localization | `apps/web/main.tsx`, `ui.tsx`, `accessibility.tsx` | UI events, route focus, local storage, bilingual labels |
| Core | `packages/accessibility-core/index.ts` | Preference validation, recommendations, speech, and reversible host styles |
| Scanner | `apps/web/scanner.tsx`, `audit-frame.ts` | On-demand axe-core, isolated iframe, checked message source and nonce, raw JSON export |
| Extension | `apps/extension/` | Manifest V3, temporary active-tab grant, per-origin preferences, bundled scripts and styles |
| SDK | `packages/accessibility-core/`, `scripts/build-packages.mjs` | ESM, TypeScript declarations, bilingual integration example |

The production build is self-contained. No application server, database, credential, or build-time secret is needed. Speech uses browser-advertised device voices. Separate data stores keep site settings in the extension and web preferences in the web application's origin.
