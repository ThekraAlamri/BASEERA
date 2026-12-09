# Manual accessibility verification

Playwright checks keyboard interaction, layout reflow, saved controls, direction changes, and the scanner. The browser audit evaluates automated rules only. Test the following on target devices before external submission.

1. On Windows, open the app in Chrome or Edge with NVDA. Use H and D to check headings and landmarks. Tab from the skip link to the main navigation and activate the workspace.
2. In Workspace, read form labels and slider values, change a profile, verify the size status, and test the article form confirmation. Open the shortcuts dialog and confirm Escape closes it and returns focus.
3. In Lab, navigate to the two independently named articles and try each article's own form. Change display settings and confirm only the customized article changes.
4. In Arabic, ensure the page direction and spoken UI language are correct. Switch the speech language and verify each installed voice with a matching article. Try selection, pause, resume and stop.
5. Repeat with VoiceOver and Safari using the rotor, and with TalkBack and Android Chrome using swipe navigation. Check focus at 200% text and 400% browser zoom.
6. Install the extension on Chrome or Edge, apply and reset preferences on a regular page, then verify the expected restricted-page error on a browser settings page.

Manual assistive-technology verification status is tracked separately from automated Playwright results.
