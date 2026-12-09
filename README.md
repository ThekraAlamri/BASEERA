# BASEERA | بصيرة

![BASEERA bilingual brand mark](public/assets/brand/baseera-lockup.svg)

**One Web. Everyone Included. · ويب واحد، تجربة تشمل الجميع.**

BASEERA is an Arabic and English accessibility suite for reading, listening to and navigating digital content. Fixed text, color-only cues, and mouse-only paths can prevent people from completing everyday tasks. BASEERA lets people adapt the interface, preview changes on content inspired by Muttrah, and reuse those settings across a web workspace, a Chromium extension and a TypeScript SDK.

**بالعربية:** تتيح بصيرة تكبير النص والاستماع بأصوات الجهاز وتعديل التباين والتنقّل بلوحة المفاتيح. اختر تفضيلاتك في المحرك التكيفي، وجرّبها على معاينة مطرح، ثم طبّق الإعدادات أو احفظها. الماسح يفحص HTML محليًا ويعرض نتائج axe-core.

## Application screenshots

![English BASEERA homepage in the production build](docs/screenshots/home-en.png)

![Arabic BASEERA homepage on a mobile viewport](docs/screenshots/home-ar-mobile.png)

## Features

- Arabic RTL and English LTR, text scaling to 200%, contrast and color adaptation, reading and focus layouts.
- Device-based Arabic and English speech controls, progress and sentence highlighting where supported.
- Accessible global controls, keyboard shortcuts and independent original/customized previews.
- Local recommendations from explicit preferences, editable before applying, plus a saved profile and guided tour.
- Isolated HTML audit, Arabic translations for common rules, and JSON export.
- Manifest V3 extension with per-site preferences and a reusable SDK with host-style restoration.

## Run locally

Requires Node.js 22.12 or newer and npm. Use zip and unzip for complete workspace builds and package tests.

```sh
npm ci
npm run dev
```

Open `http://127.0.0.1:3000/` on the computer running the server. The release Windows recovery archive includes prebuilt assets and a production build. See [Windows setup and manual verification](docs/WINDOWS-VALIDATION.ar.md).

## Extension and SDK

Download the extension from **Extension**, extract it, then choose **Load unpacked** in Chrome or Edge and open the directory containing its manifest. The recovery package includes `extension-unpacked`. See the [installation and test guide](docs/WINDOWS-VALIDATION.ar.md).

From the extracted SDK, serve the example over HTTP, or import the module and use its CSS variables in your stylesheet:

```js
import { applyPreferences, normalize, resetPreferences } from "./baseera.js";

const article = document.querySelector("article");
if (article) {
  applyPreferences(article, normalize({ size: 150, palette: "darkContrast" }));
  // On cleanup: resetPreferences(article);
}
```

See [SDK documentation](docs/SDK.md) for tokens, installation and restoration behavior.

## Architecture and checks

React, TypeScript, Vite and CSS power the web app. The shared engine supplies normalization, rules and reversible styling. Axe-core loads on demand inside a sandbox, and the extension uses Manifest V3. See [architecture](docs/ARCHITECTURE.md) and [development and testing](docs/DEVELOPING-AND-TESTING.md).

```sh
npm run format:check
npm run typecheck
npm run build
npx playwright install chromium
npm test
npm audit
```

See the [competition requirements matrix](docs/COMPETITION-MATRIX.md), [owner-reported results](docs/OWNER-VERIFICATION.md), [accessibility statement](docs/ACCESSIBILITY-STATEMENT.md), and [privacy and limitations](docs/PRIVACY-AND-LIMITS.md). Speech depends on installed voices, selected automated audits do not certify WCAG compliance, and managed browsers may block unpacked extension installation.

## Live demo

[Open the BASEERA live demo · افتح العرض الحي لبصيرة](https://thekraalamri.github.io/BASEERA/)

The demo runs on GitHub Pages. Visit **Extension** and **Developers** in the demo for the Chromium extension and TypeScript SDK downloads.
