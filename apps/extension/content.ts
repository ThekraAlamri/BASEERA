import {
  applyPreferences,
  normalize,
  pageText,
  resetPreferences,
  type Preferences,
} from "../../packages/accessibility-core";
const session = globalThis as typeof globalThis & { baseeraListener?: boolean };
if (!session.baseeraListener) {
  session.baseeraListener = true;
  let settings: Preferences | undefined;
  chrome.runtime.onMessage.addListener((command: unknown, sender, reply) => {
    if (
      sender.id !== chrome.runtime.id ||
      !command ||
      typeof command !== "object" ||
      !("type" in command)
    )
      return;
    const origin = location.origin;
    switch (command.type) {
      case "apply":
        if (
          !("value" in command) ||
          !command.value ||
          typeof command.value !== "object"
        )
          return;
        settings = normalize(command.value as Partial<Preferences>);
        applyPreferences(document.documentElement, settings);
        break;
      case "reset":
        resetPreferences(document.documentElement);
        settings = undefined;
        break;
      case "read": {
        const text =
          "selection" in command && command.selection === true
            ? document.getSelection()?.toString().trim()
            : pageText(document, false);
        const lang =
          "language" in command && typeof command.language === "string"
            ? command.language
            : "";
        reply({
          ok: true,
          origin,
          text: text?.slice(0, 16000) ?? "",
          language: lang || document.documentElement.lang || "en",
        });
        return;
      }
      case "status":
        break;
      default:
        return;
    }
    reply({ ok: true, origin, settings });
  });
}
