import { normalize, type Preferences } from "../../packages/accessibility-core";

export function siteOrigin(url?: string) {
  try {
    const parsed = new URL(url ?? "");
    if (parsed.protocol === "http:" || parsed.protocol === "https:")
      return parsed.origin;
  } catch {
    /* The tab may have no inspectable URL. */
  }
  return undefined;
}
export function siteKey(origin: string) {
  return "baseeraSite:" + origin;
}
export async function siteSettings(origin: string) {
  const key = siteKey(origin);
  const { [key]: value } = await chrome.storage.local.get(key);
  if (!value || typeof value !== "object") return undefined;
  return {
    enabled: "enabled" in value && value.enabled === true,
    settings: normalize(
      "settings" in value &&
        value.settings &&
        typeof value.settings === "object"
        ? (value.settings as Partial<Preferences>)
        : {},
    ),
  };
}
export async function targetPage(tabId: number, origin?: string) {
  const [result] =
    (await chrome.scripting.executeScript({
      target: { tabId },
      files: ["content.js"],
    })) ?? [];
  const documentId = result?.documentId;
  const send = async (message: unknown) => {
    const response = await chrome.tabs.sendMessage(
      tabId,
      message,
      documentId ? { documentId } : undefined,
    );
    if (response?.ok !== true && !(typeof response?.text === "string"))
      throw Error("Could not reach the current document");
    if (origin && response.origin !== origin)
      throw Error("The tab navigated; reopen BASEERA");
    return response;
  };
  const css = {
    target: documentId ? { tabId, documentIds: [documentId] } : { tabId },
    files: ["page.css"],
    origin: "USER" as const,
  };
  return { send, css };
}
export async function applyToTab(
  tabId: number,
  origin: string | undefined,
  next?: Preferences,
) {
  const { send, css } = await targetPage(tabId, origin);
  const { settings: previous } = await send({ type: "status" });
  if (!next) {
    await chrome.scripting.removeCSS(css);
    try {
      await send({ type: "reset" });
    } catch (error) {
      if (previous) await chrome.scripting.insertCSS(css).catch(() => {});
      throw error;
    }
    return;
  }
  await chrome.scripting.removeCSS(css);
  try {
    await chrome.scripting.insertCSS(css);
    await send({ type: "apply", value: next });
  } catch (error) {
    await chrome.scripting.removeCSS(css).catch(() => {});
    if (previous) {
      await chrome.scripting.insertCSS(css).catch(() => {});
      await send({ type: "apply", value: previous }).catch(() => {});
    } else await send({ type: "reset" }).catch(() => {});
    throw error;
  }
}

export async function withTabLock<T>(
  tabId: number,
  action: () => Promise<T>,
): Promise<T> {
  // Popup and worker serialize CSS operations for the same tab.
  if (navigator.locks)
    return navigator.locks.request("baseera-tab:" + tabId, action);
  return action();
}
