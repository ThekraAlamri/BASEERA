import {
  defaults,
  normalize,
  profiles,
  type Preferences,
} from "../../packages/accessibility-core";

import {
  applyToTab,
  siteKey,
  siteOrigin,
  siteSettings,
  targetPage,
  withTabLock,
} from "./session";

const get = <T extends HTMLElement = HTMLElement>(id: string) =>
  document.getElementById(id) as T;
const field = (id: string) => get<HTMLInputElement | HTMLSelectElement>(id);
const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
const saved = await chrome.storage.local
  .get<{
    baseeraSettings?: Partial<Preferences>;
    baseeraArabic?: boolean;
  }>(["baseeraSettings", "baseeraArabic"])
  .catch(
    () =>
      ({}) as {
        baseeraSettings?: Partial<Preferences>;
        baseeraArabic?: boolean;
      },
  );
const origin = siteOrigin(tab?.url);
const site = origin
  ? await siteSettings(origin).catch(() => undefined)
  : undefined;
let enabled = false;
let ar = saved.baseeraArabic === true;
let settings = site?.settings ?? normalize(saved.baseeraSettings);
let busy = false;
const copy: Record<string, [string, string]> = {
  intro: ["Customize the current tab.", "خصّص علامة التبويب الحالية."],
  profileLabel: ["Profile", "الملف"],
  sizeLabel: ["Text size (%)", "حجم النص (%)"],
  lineLabel: ["Line height", "ارتفاع السطر"],
  letterLabel: ["Letter spacing", "تباعد الحروف"],
  wordLabel: ["Word spacing", "تباعد الكلمات"],
  fontLabel: ["Font", "الخط"],
  paletteLabel: ["Palette", "لوحة الألوان"],
  viewLabel: ["Reading layout", "نمط القراءة"],
  reducedLabel: ["Reduce motion", "تقليل الحركة"],
  apply: ["Apply", "تطبيق"],
  reset: ["Reset", "إعادة الضبط"],
  disable: ["Disable for this site", "أوقفها لهذا الموقع"],
  voiceHeading: ["Voice reader", "القارئ الصوتي"],
  languageLabel: ["Speech language", "لغة القراءة"],
  voiceLabel: ["Voice", "الصوت"],
  rateLabel: ["Speed", "السرعة"],
  volumeLabel: ["Volume", "مستوى الصوت"],
  read: ["Read main content", "اقرأ المحتوى"],
  readSelection: ["Read selection", "اقرأ التحديد"],
  pause: ["Pause", "إيقاف مؤقت"],
  resume: ["Resume", "متابعة"],
  stop: ["Stop", "إيقاف"],
};
const options: Record<string, Record<string, [string, string]>> = {
  profile: {
    custom: ["Custom", "مخصص"],
    default: ["Default", "افتراضي"],
    lowVision: ["Low vision", "ضعف البصر"],
    reading: ["Reading assistance", "مساعدة القراءة"],
    color: ["Color sensitivity", "صعوبة تمييز الألوان"],
    focus: ["Focus", "تركيز"],
  },
  font: {
    system: ["System", "النظام"],
    serif: ["Serif", "خط بحواف"],
    mono: ["Monospace", "ثابت العرض"],
  },
  palette: {
    default: ["Default", "افتراضي"],
    dark: ["Dark", "داكن"],
    lightContrast: ["High contrast light", "تباين عالٍ فاتح"],
    darkContrast: ["High contrast dark", "تباين عالٍ داكن"],
    protan: ["Protanopia-friendly", "ملائم لتمييز الأحمر"],
    deutan: ["Deuteranopia-friendly", "ملائم لتمييز الأخضر"],
    tritan: ["Tritanopia-friendly", "ملائم لتمييز الأزرق"],
    mono: ["Monochrome", "أحادي اللون"],
    calm: ["Low stimulation", "تحفيز منخفض"],
  },
  view: {
    standard: ["Standard", "قياسي"],
    reading: ["Reading", "قراءة"],
    focus: ["Focus", "تركيز"],
  },
  language: {
    auto: ["Page language", "لغة الصفحة"],
    en: ["English", "الإنجليزية"],
    ar: ["Arabic", "العربية"],
  },
};
const t = (en: string, arabic: string) => (ar ? arabic : en);
const status = (text: string) => {
  get("status").textContent = text;
};
const fields = [
  "size",
  "line",
  "letter",
  "word",
  "font",
  "palette",
  "view",
] as const;
function render(value: Preferences) {
  for (const key of fields) field(key).value = String(value[key]);
  get<HTMLInputElement>("reduced").checked = value.reduced;
}
function current() {
  return normalize({
    ...settings,
    size: Number(field("size").value),
    line: Number(field("line").value),
    letter: Number(field("letter").value),
    word: Number(field("word").value),
    font: field("font").value as Preferences["font"],
    palette: field("palette").value as Preferences["palette"],
    view: field("view").value as Preferences["view"],
    reduced: get<HTMLInputElement>("reduced").checked,
  });
}
function localize() {
  document.documentElement.lang = ar ? "ar" : "en";
  document.documentElement.dir = ar ? "rtl" : "ltr";
  const locale = get("locale");
  locale.lang = ar ? "en" : "ar";
  locale.textContent = t("العربية", "English");
  for (const [key, values] of Object.entries(copy))
    get(key).textContent = t(...values);
  for (const [key, list] of Object.entries(options)) {
    const node = get<HTMLSelectElement>(key);
    const prev = node.value;
    node.replaceChildren(
      ...Object.entries(list).map(([id, name]) => new Option(t(...name), id)),
    );
    if (prev) node.value = prev;
  }
}
async function loadVoices() {
  const list = get<HTMLSelectElement>("voice");
  const language = field("language").value;
  const voices = await chrome.tts.getVoices();
  list.replaceChildren(new Option(t("System default", "افتراضي النظام"), ""));
  for (const voice of voices) {
    if (
      !voice.remote &&
      voice.voiceName &&
      (language === "auto" || voice.lang?.split("-")[0] === language)
    )
      list.add(new Option(voice.voiceName, voice.voiceName));
  }
}
function run(task: () => Promise<void>) {
  return async () => {
    if (busy) return;
    busy = true;
    try {
      await task();
    } catch {
      status(
        t(
          "Could not access this page. Try a regular website.",
          "تعذّر الوصول إلى الصفحة. جرّب موقع ويب عاديًا.",
        ),
      );
    } finally {
      busy = false;
    }
  };
}
function tabId() {
  if (tab?.id === undefined || (tab.url && !origin))
    throw Error("Unsupported tab");
  return tab.id;
}
function updateEnabled(value: boolean) {
  enabled = value;
  get<HTMLButtonElement>("disable").disabled = !value;
  get("siteState").textContent = value
    ? t("Enabled on this page", "مفعّلة على هذه الصفحة")
    : t("Inactive on this page", "غير مفعّلة على هذه الصفحة");
}
async function apply(action: "apply" | "reset" | "disable" = "apply") {
  const id = tabId();
  const next = action === "reset" ? normalize() : current();
  const enable = action === "apply";
  await withTabLock(id, async () => {
    await applyToTab(id, origin, enable ? next : undefined);
    updateEnabled(enable);
    settings = next;
    render(settings);
    if (action === "reset") field("profile").value = "default";
    try {
      if (origin)
        await chrome.storage.local.set({
          [siteKey(origin)]: { enabled: enable, settings: next },
        });
      else await chrome.storage.local.set({ baseeraSettings: next });
    } catch {
      status(
        t(
          "Page updated. Local preferences could not be saved.",
          "حُدّثت الصفحة وتعذّر حفظ التفضيلات محليًا.",
        ),
      );
      return;
    }
    status(
      action === "reset"
        ? t("Defaults restored.", "استُعيدت الإعدادات الافتراضية.")
        : enable
          ? t("Applied to this tab.", "طُبّقت على علامة التبويب.")
          : t("Disabled for this site.", "أُوقفت لهذا الموقع."),
    );
  });
}
function read(selection: boolean) {
  return run(async () => {
    const language = field("language").value;
    const { send } = await targetPage(tabId(), origin);
    const { text, language: lang } = await send({
      type: "read",
      selection,
      language: language === "auto" ? "" : language,
    });
    if (!text) return status(t("No text to read.", "لا يوجد نص للقراءة."));
    const voices = await chrome.tts.getVoices();
    const requested = field("voice").value;
    const languageVoices = voices.filter(
      (v) =>
        !v.remote &&
        Boolean(v.voiceName?.trim()) &&
        v.lang?.split("-")[0].toLowerCase() ===
          String(lang).split("-")[0].toLowerCase(),
    );
    const voice =
      languageVoices.find((v) => v.voiceName === requested) ??
      languageVoices[0];
    if (!voice)
      return status(
        t(
          "No local voice is available for this language.",
          "لا يوجد صوت محلي متاح لهذه اللغة.",
        ),
      );
    const request = ++speechRequest;
    speechState("starting");
    try {
      await chrome.tts.speak(text, {
        lang: voice?.lang ?? lang,
        voiceName: voice.voiceName,
        extensionId: voice.extensionId,
        rate: Math.max(0.5, Math.min(2, Number(field("rate").value) || 1)),
        volume: Number(field("volume").value),
        onEvent: (event) => {
          if (request !== speechRequest) return;
          if (event.type === "start" || event.type === "resume")
            speechState("playing");
          if (event.type === "pause") speechState("paused");
          if (event.type === "end") speechState("ended");
          if (event.type === "interrupted" || event.type === "cancelled")
            speechState("stopped");
          if (event.type === "error") speechState("error");
        },
      });
    } catch {
      if (request === speechRequest) speechState("error");
    }
  });
}
get("locale").onclick = () => {
  ar = !ar;
  localize();
  updateEnabled(enabled);
  void loadVoices().catch(() => speechState("error"));
  void chrome.storage.local.set({ baseeraArabic: ar });
};
get("profile").onchange = () => {
  const profile = profiles[field("profile").value];
  if (profile) render(normalize({ ...defaults, ...profile }));
};
for (const key of [...fields, "reduced"])
  get(key).addEventListener("input", () => {
    field("profile").value = "custom";
  });
get("language").onchange = () => {
  void loadVoices();
};
get("apply").onclick = run(() => apply());
get("reset").onclick = run(() => apply("reset"));
get("disable").onclick = run(() => apply("disable"));
get("read").onclick = read(false);
get("readSelection").onclick = read(true);
let speechRequest = 0;
const speechCopy = {
  starting: ["Starting speech…", "جارٍ بدء النطق…"],
  playing: ["Reading aloud.", "القراءة جارية."],
  paused: ["Paused.", "توقفت القراءة مؤقتًا."],
  stopped: ["Stopped.", "توقفت القراءة."],
  ended: ["Reading complete.", "اكتملت القراءة."],
  error: [
    "Speech failed. Check system voices.",
    "تعذّرت القراءة. تحقّق من أصوات النظام.",
  ],
} as const;
function speechState(state?: keyof typeof speechCopy) {
  get<HTMLButtonElement>("pause").disabled = state !== "playing";
  get<HTMLButtonElement>("resume").disabled = state !== "paused";
  get<HTMLButtonElement>("stop").disabled =
    state !== "playing" && state !== "paused" && state !== "starting";
  if (state) status(t(speechCopy[state][0], speechCopy[state][1]));
}
get("pause").onclick = () => chrome.tts.pause();
get("resume").onclick = () => chrome.tts.resume();
get("stop").onclick = () => {
  speechRequest++;
  chrome.tts.stop();
  speechState("stopped");
};
localize();
render(settings);
speechState();
updateEnabled(false);
void loadVoices().catch(() => speechState("error"));
if (site && origin)
  void run(async () => {
    const id = tabId();
    await withTabLock(id, async () => {
      const latest = await siteSettings(origin);
      if (!latest) return;
      await applyToTab(
        id,
        origin,
        latest.enabled ? latest.settings : undefined,
      );
      settings = latest.settings;
      render(settings);
      updateEnabled(latest.enabled);
    });
  })();
else if (tab?.url && !origin)
  status(
    t(
      "This browser page cannot be changed.",
      "لا يمكن تعديل صفحة المتصفح هذه.",
    ),
  );
