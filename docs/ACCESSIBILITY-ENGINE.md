# Phase C accessibility controls

## Preferences and navigation

Web controls share one session draft. Changing the interface language or moving between routes keeps the draft. **Save** is the explicit persistence action and uses the existing `baseera.preferences` local storage key. Existing saved preferences still load through `normalize`. Reset changes the draft. Save the reset explicitly to persist it across reloads.

The accessibility control appears in the header on narrow viewports and floats in the outer page gutter on wide viewports. Open it by keyboard or pointer, or with the configurable Alt+Shift+A shortcut. Escape and Close restore focus to the invoking control when it is still available. The modal includes jumps to text, voice, color, and reading settings. Shortcuts do not intercept typing in editable elements. A browser or OS may reserve certain combinations.

The Muttrah showcase and workspace apply the shared draft to their customized content. The original comparison stays independent. Scanner, extension, developers, and about pages adapt their main content. Navigation, app branding, and the settings interface retain a stable presentation. At narrow widths, a wide article table becomes a keyboard-focusable scroll region with named rows, columns and a caption. Reading layout narrows the measure, focus layout removes decorative imagery from the sample, and the optional paragraph guide marks one passage at a time.

## Colors and speech

Preset palettes adapt the interface for color vision needs. The status and chart samples also encode meaning using labels, shapes and patterns. Custom colors are only applied if text and links clear 4.5:1 on both background surfaces. This check validates the selected colors, alongside the UI's layout and semantics checks.

The web reader can follow the page language or use an explicit Arabic or English local device voice. It does not send text to a separate service. Available voices normally load asynchronously from the browser. No available voice produces a localized help message. For supported engines, the reader shows current sentence progress and highlights a matching text range when CSS Custom Highlight is available. The panel displays the current sentence as a fallback. The reader never announces playback until the synthesis engine emits its start event.

## Verification boundaries

Playwright exercises layout, native dialog focus, palette checks, language and settings state, and speech event handling through an engine double. Manual audio, installed browser extension behavior, and assistive-technology checks remain separate. Follow [manual accessibility verification](ACCESSIBILITY.md).
