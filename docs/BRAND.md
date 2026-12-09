# BASEERA visual identity

The symbol pairs two open brackets around a central point. The brackets suggest an approachable digital space from either direction, while the point gives the individual visual priority. The primary lockup keeps BASEERA and بصيرة together. The standalone wordmarks work independently for English and Arabic contexts.

- `public/assets/brand/` contains the outlined bilingual lockup, individual wordmarks, the symbol in light, dark and high-contrast variants, and the SVG favicon.
- `apps/extension/icons/` contains 16, 32, 48 and 128 pixel PNG exports for Chromium.
- `apps/web/tokens.css` owns the web interface typography, surfaces, text colors, control borders, focus colors, spacing, radii, shadows, hit area and transition duration.
- Layout changes at 72rem for navigation, 58rem for the lab, 48rem for the hero and workspace, and 35rem for the feature layout. The DOM order for the header remains the same across viewports. The mobile disclosure leaves focus on the trigger, so the next Tab reaches the first item.
- Interface controls and text should use the surface and contrast tokens. In forced-colors mode, the header and footer switch to the high-contrast symbol. Decorative focus styling does not replace native keyboard semantics.

Phase B retains the preference store and workspace lifecycle. Unsaved workspace preferences can still reset when the interface language changes. Shared draft state, additional demo controls and reader improvements are scheduled for Phase C.

See [asset licensing and credits](../THIRD_PARTY_NOTICES.md) for the Muttrah illustration and bundled Alexandria font.
