# BASEERA Adaptive Experience Engine

The optional personalization flow is available on the home page, in Workspace, and in the Lab. It runs locally with the current application preference session.

- Choose any explicit preferences. The recommendation starts from the current draft and adds settings in a fixed order. Stronger contrast takes priority over the monochrome choice. Focus mode takes priority over Reading mode. Larger text and spacing use minimum values that preserve higher existing settings.
- Review the reasons, then try or adjust the proposed configuration in the interactive Muttrah sample. When selected, the voice reader and current keyboard shortcuts are offered in that preview. Speech is user-initiated and still depends on installed local voices.
- Apply to update the session draft. Use the existing Save button to make it the default on this browser. Restore previous settings from the personalization flow to undo the most recent application, reset, or profile load in the current session.
- Save custom profile locally to keep a reusable configuration separate from the default. This slot stores the settings rather than the onboarding choices. It can be loaded, overwritten, or removed. Skip discards the preview without changing the draft. An explicitly saved profile remains until removed.
- The Guided Demo leads through ten steps. Its links open the existing tools, and its exit leaves your current page and preferences available.

In the SDK, `recommendExperience(choices, base)` returns the canonical choice order and normalized settings. The optional `paragraph` value is represented by the `--ba-paragraph` CSS token. Existing saved preferences normalize to zero paragraph spacing. The flow is rule-based and does not require an account or a network service.
