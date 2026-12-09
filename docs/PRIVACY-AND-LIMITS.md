# Privacy and known limitations

BASEERA stores preferences locally. The web app stores preferences and a custom profile in LocalStorage. The extension uses Chrome Storage by site origin and temporary active-tab access. The app has no account, analytics, or backend. If a user opens an external remediation link, that site applies its own privacy policy.

The scanner evaluates a constrained rendering of supplied HTML without its live scripts, remote stylesheets, or dynamic application state. Its results represent the rules and content that ran. The speech feature selects browser-advertised local voices. Playback and available languages depend on the device. Browser and operating-system services are outside BASEERA's control.

Extension access ends when the browser revokes the active-tab grant. Reopen the popup if needed. The managed test browser blocks unpacked installation. The owner reports extension functionality on their device; the browser version and detailed manual scenarios were not supplied. SDK users should assign a single module copy per controlled element.
