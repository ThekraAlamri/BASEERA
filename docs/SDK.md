# BASEERA Accessibility SDK

Use `baseera.js` as a browser ES module, or copy `src/` into a TypeScript project. Install `axe-core` when importing the source audit module. The package includes a separately bundled `audit.js`.

```js
import { applyPreferences, normalize, resetPreferences } from './baseera.js';
const target = document.querySelector('article');
applyPreferences(target, normalize({ size: 140, palette: 'darkContrast', line: 1.8 }));
// Use resetPreferences(target) to remove the applied tokens.
```

```css
article {
  background: var(--ba-bg, white);
  color: var(--ba-ink, #171c3b);
  font-size: var(--ba-size, 100%);
  line-height: var(--ba-line, 1.6);
  font-family: var(--ba-font, inherit);
  letter-spacing: var(--ba-letter, normal);
  word-spacing: var(--ba-word, normal);
}
article[data-baseera-view="reading"] { max-width: 68ch; margin-inline: auto; }
```

- `Preferences` exposes size (100–200), line height (1.2–2.5), letter spacing (0–.16em), word spacing (0–.5em), font, palette, view, reduced motion and shortcuts.
- `normalize` validates inputs. `defaults`, `profiles`, `palettes` and `tokens` can drive a controlled UI.
- `loadPreferences` and `savePreferences` accept Storage-compatible adapters with an optional alternate key.
- `applyPreferences` and `resetPreferences` update scoped variables and data attributes. The integrating stylesheet consumes them. The sample React controls are in `apps/web/ui.tsx` in the project archive.
- `createSpeech` accepts a state callback and optional current-sentence callback, then returns play, pause, resume and stop methods. Pass language, rate, volume and an optional voice URI when playing.
- `pageText` reads the selection or main visible text. `matchShortcut` resolves configurable Alt+Shift actions outside editable inputs.
- `audit(document)` returns real axe-core rule results, including violations and incomplete checks. The host must provide any required isolation for user-supplied HTML.

OS voices and browser implementation determine speech availability. The CSS tokens are scoped preferences and need integration with your own layout and contrast system.

## Install locally and run the bilingual example

Extract the SDK ZIP and use a local HTTP server to open `sdk-example.html`. Use `sdk-example.html?lang=ar` for Arabic or the language button in the example. The package includes `baseera.js`, its declarations in `index.d.ts`, a private package manifest with an ES module export, and the original TypeScript under `src/`. For a Node-based project, install the extracted folder with `npm install ./path-to-extracted-sdk`. The module runs against a browser HTMLElement when applying settings.

The SDK snapshots the CSS variables and data attributes it controls on each target, including CSS property priority. Reapplying through the same module updates an existing session. Reset restores the prior values, retains unrelated classes and declarations, and keeps externally modified values if the SDK still has an older applied value recorded. A new apply after a host edit treats that edit as the value to restore. Keep a single copy of the SDK in control of a given element. Independent copies on the same element cannot coordinate ownership. Separate elements can have independent sessions.

To support the preference for paragraph spacing, consume `--ba-paragraph` as a paragraph margin or layout gap. The SDK does not define how a host consumes its tokens.
