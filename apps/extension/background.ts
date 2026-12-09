import { applyToTab, siteOrigin, siteSettings, withTabLock } from "./session";

chrome.tabs.onUpdated.addListener((tabId, change, tab) => {
  const origin = siteOrigin(tab.url);
  if (change.status !== "complete" || !origin) return;
  // activeTab survives same-origin navigation. Chromium rejects injection once that grant ends.
  void withTabLock(tabId, async () => {
    const saved = await siteSettings(origin);
    if (saved?.enabled) await applyToTab(tabId, origin, saved.settings);
  }).catch(() => {});
});
