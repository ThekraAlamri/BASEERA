export const palettes = {
  default: ["#ffffff", "#18213b", "#4f46c4", "#f1f0ff"],
  dark: ["#171e32", "#f5f6ff", "#c1bbff", "#262d46"],
  lightContrast: ["#ffffff", "#000000", "#003785", "#e9f0ff"],
  darkContrast: ["#000000", "#ffffff", "#ffe666", "#252525"],
  protan: ["#f7fbff", "#192940", "#174e87", "#e3effb"],
  deutan: ["#fff9ee", "#27233d", "#58418c", "#f2eafa"],
  tritan: ["#fff6f6", "#33212d", "#8b3155", "#f9e6ec"],
  mono: ["#ffffff", "#171717", "#282828", "#ededed"],
  calm: ["#f4f1e8", "#272c26", "#375548", "#e8ece3"],
} as const;
export type Palette = keyof typeof palettes;
export type PaletteColors = readonly [string, string, string, string];
export type View = "standard" | "reading" | "focus";
export type Shortcut =
  "Panel" | "Voice" | "Larger" | "Smaller" | "View" | "Reset";
export interface Preferences {
  size: number;
  line: number;
  letter: number;
  word: number;
  paragraph?: number;
  font: "system" | "serif" | "mono";
  palette: Palette;
  customColors?: PaletteColors;
  view: View;
  reduced: boolean;
  readingGuide?: boolean;
  shortcuts: Record<Shortcut, string>;
}
export const defaults: Preferences = {
  size: 100,
  line: 1.6,
  letter: 0,
  word: 0,
  paragraph: 0,
  font: "system",
  palette: "default",
  view: "standard",
  reduced: false,
  shortcuts: {
    Panel: "KeyA",
    Voice: "KeyR",
    Larger: "ArrowUp",
    Smaller: "ArrowDown",
    View: "KeyV",
    Reset: "KeyX",
  },
};
const limit = (n: unknown, low: number, high: number, fallback: number) =>
  typeof n === "number" && Number.isFinite(n)
    ? Math.max(low, Math.min(high, n))
    : fallback;
export function normalize(value: Partial<Preferences> = {}): Preferences {
  const shortcuts = { ...defaults.shortcuts };
  for (const key of Object.keys(shortcuts) as Shortcut[]) {
    const code = value.shortcuts?.[key];
    if (
      typeof code === "string" &&
      /^(Key[A-Z]|Digit[0-9]|Arrow(?:Up|Down|Left|Right)|)$/.test(code)
    )
      shortcuts[key] = code;
  }
  const customColors = validPalette(value.customColors)
    ? value.customColors
    : undefined;
  return {
    ...(customColors ? { customColors } : {}),
    size: limit(value.size, 100, 200, 100),
    line: limit(value.line, 1.2, 2.5, 1.6),
    letter: limit(value.letter, 0, 0.16, 0),
    word: limit(value.word, 0, 0.5, 0),
    paragraph: limit(value.paragraph, 0, 1.2, 0),
    font:
      value.font === "mono" || value.font === "serif" ? value.font : "system",
    view:
      value.view === "reading" || value.view === "focus"
        ? value.view
        : "standard",
    palette:
      typeof value.palette === "string" &&
      Object.hasOwn(palettes, value.palette)
        ? value.palette
        : "default",
    reduced: value.reduced === true,
    ...(value.readingGuide === true ? { readingGuide: true } : {}),
    shortcuts,
  };
}
export const profiles: Record<string, Partial<Preferences>> = {
  default: defaults,
  lowVision: { size: 145, line: 1.8, palette: "darkContrast" },
  reading: {
    size: 120,
    line: 1.9,
    word: 0.14,
    view: "reading",
    palette: "calm",
  },
  color: { palette: "deutan" },
  focus: { view: "focus", reduced: true, palette: "calm" },
};
export function loadPreferences(
  storage: Pick<Storage, "getItem">,
  key = "baseera.preferences",
) {
  try {
    return normalize(JSON.parse(storage.getItem(key) ?? "{}") ?? {});
  } catch {
    return normalize();
  }
}
export function savePreferences(
  storage: Pick<Storage, "setItem">,
  settings: Preferences,
  key = "baseera.preferences",
) {
  try {
    storage.setItem(key, JSON.stringify(normalize(settings)));
    return true;
  } catch {
    return false;
  }
}
export function contrastRatio(a: string, b: string) {
  const luminance = (hex: string) =>
    [1, 3, 5].reduce((sum, offset, index) => {
      const channel = parseInt(hex.slice(offset, offset + 2), 16) / 255;
      const linear =
        channel <= 0.04045
          ? channel / 12.92
          : ((channel + 0.055) / 1.055) ** 2.4;
      return sum + linear * [0.2126, 0.7152, 0.0722][index];
    }, 0);
  const x = luminance(a),
    y = luminance(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}
export function validPalette(colors: unknown): colors is PaletteColors {
  if (
    !Array.isArray(colors) ||
    colors.length !== 4 ||
    !colors.every(
      (color) => typeof color === "string" && /^#[\da-f]{6}$/i.test(color),
    )
  )
    return false;
  const [bg, ink, accent, soft] = colors;
  return [bg, soft].every((surface) =>
    [ink, accent].every((text) => contrastRatio(surface, text) >= 4.5),
  );
}

export function tokens(settings: Preferences) {
  const p = normalize(settings);
  const [bg, ink, accent, soft] = p.customColors ?? palettes[p.palette];
  return {
    "--ba-bg": bg,
    "--ba-ink": ink,
    "--ba-accent": accent,
    "--ba-soft": soft,
    "--ba-size": `${p.size}%`,
    "--ba-line": String(p.line),
    "--ba-letter": `${p.letter}em`,
    "--ba-word": `${p.word}em`,
    "--ba-paragraph": `${p.paragraph ?? 0}em`,
    "--ba-font":
      p.font === "mono"
        ? "ui-monospace, monospace"
        : p.font === "serif"
          ? "Georgia, serif"
          : "inherit",
  };
}
type HostValue = { value: string | null; priority: string };
type OwnedValue = { before: HostValue; last: HostValue };
const hostSnapshots = new WeakMap<
  HTMLElement,
  {
    styles: Map<string, OwnedValue>;
    attributes: Map<string, OwnedValue>;
    hadStyle: boolean;
  }
>();
const equalsHostValue = (a: HostValue, b: HostValue) =>
  a.value === b.value && a.priority === b.priority;
const readStyle = (target: HTMLElement, key: string): HostValue => ({
  value: target.style.getPropertyValue(key) || null,
  priority: target.style.getPropertyPriority(key),
});
const readAttribute = (target: HTMLElement, key: string): HostValue => ({
  value: target.getAttribute(key),
  priority: "",
});
function remember(
  values: Map<string, OwnedValue>,
  key: string,
  current: HostValue,
  applied: HostValue,
) {
  const prior = values.get(key);
  values.set(key, {
    before:
      prior && equalsHostValue(current, prior.last) ? prior.before : current,
    last: applied,
  });
}

export function applyPreferences(target: HTMLElement, settings: Preferences) {
  const p = normalize(settings);
  let snapshot = hostSnapshots.get(target);
  if (!snapshot) {
    snapshot = {
      styles: new Map(),
      attributes: new Map(),
      hadStyle: target.hasAttribute("style"),
    };
    hostSnapshots.set(target, snapshot);
  }
  for (const [key, value] of Object.entries(tokens(p))) {
    remember(snapshot.styles, key, readStyle(target, key), {
      value,
      priority: "",
    });
    target.style.setProperty(key, value);
  }
  for (const [key, value] of Object.entries({
    "data-baseera-view": p.view,
    "data-baseera-palette": p.palette,
    "data-baseera-reduced": String(p.reduced),
  })) {
    remember(snapshot.attributes, key, readAttribute(target, key), {
      value,
      priority: "",
    });
    target.setAttribute(key, value);
  }
}
export function resetPreferences(target: HTMLElement) {
  const snapshot = hostSnapshots.get(target);
  if (!snapshot) return;
  hostSnapshots.delete(target);
  for (const [key, { before, last }] of snapshot.styles) {
    if (!equalsHostValue(readStyle(target, key), last)) continue;
    if (before.value === null) target.style.removeProperty(key);
    else target.style.setProperty(key, before.value, before.priority);
  }
  for (const [key, { before, last }] of snapshot.attributes) {
    if (!equalsHostValue(readAttribute(target, key), last)) continue;
    if (before.value === null) target.removeAttribute(key);
    else target.setAttribute(key, before.value);
  }
  if (!snapshot.hadStyle && target.getAttribute("style") === "")
    target.removeAttribute("style");
}
export function matchShortcut(event: KeyboardEvent, settings: Preferences) {
  if (
    !event.altKey ||
    !event.shiftKey ||
    event.isComposing ||
    event.ctrlKey ||
    event.metaKey ||
    event.repeat ||
    event.defaultPrevented
  )
    return;
  if (
    event.target instanceof Element &&
    event.target.closest(
      "input, textarea, select, [contenteditable], [role='textbox']",
    )
  )
    return;
  return (Object.keys(settings.shortcuts) as Shortcut[]).find(
    (key) => settings.shortcuts[key] === event.code,
  );
}
export function pageText(document: Document, preferSelection = true) {
  return (
    (preferSelection ? document.getSelection()?.toString().trim() : "") ||
    (
      document.querySelector<HTMLElement>('main, [role="main"], article') ??
      document.body
    ).innerText.trim()
  );
}
export type SpeechState =
  | "idle"
  | "loading"
  | "playing"
  | "paused"
  | "ended"
  | "unsupported"
  | "missingVoice"
  | "error"
  | "empty";
export interface SpeechOptions {
  language: string;
  voice?: string;
  rate: number;
  volume: number;
}
export interface SpeechProgress {
  index: number;
  total: number;
}
const speechOwners = new WeakMap<SpeechSynthesis, () => void>();

export function speechLanguage(value: string) {
  return value.trim().toLowerCase().split(/[-_]/)[0];
}

export function createSpeech(
  onState: (value: SpeechState) => void,
  onSentence: (value: string, progress?: SpeechProgress) => void = () => {},
) {
  const engine = globalThis.speechSynthesis;
  let current: SpeechSynthesisUtterance | undefined;
  let startTimer: ReturnType<typeof setTimeout> | undefined;
  let state: SpeechState = "idle";
  const change = (value: SpeechState) => {
    state = value;
    onState(value);
  };
  const clear = () => {
    clearTimeout(startTimer);
    current = undefined;
    onSentence("");
  };
  const stop = () => {
    clear();
    if (engine && speechOwners.get(engine) === stop) {
      speechOwners.delete(engine);
      engine.cancel();
    }
    change("idle");
  };
  return {
    stop,
    play(text: string, options: SpeechOptions) {
      stop();
      if (!engine || typeof SpeechSynthesisUtterance === "undefined")
        return change("unsupported");
      if (!text.trim()) return change("empty");
      const language = speechLanguage(options.language);
      const available = engine
        .getVoices()
        .filter(
          (v) =>
            v.localService !== false && speechLanguage(v.lang) === language,
        );
      const voice =
        available.find((v) => v.voiceURI === options.voice) ??
        available.find(
          (v) => v.lang.toLowerCase() === options.language.toLowerCase(),
        ) ??
        available.find((v) => v.default) ??
        available[0];
      if (!voice) return change("missingVoice");

      const sentences = text
        .trim()
        .split(/(?<=[.!?؟؛…])\s+|\n+/gu)
        .flatMap((part) => part.match(/.{1,170}(?:\s|$)|\S{171,}/gu) ?? [part])
        .map((part) => part.trim())
        .filter(Boolean);
      speechOwners.get(engine)?.();
      speechOwners.set(engine, stop);
      let i = 0;
      const next = () => {
        const sentence = sentences[i++];
        if (!sentence) {
          speechOwners.delete(engine);
          clear();
          return change("ended");
        }
        const item = new SpeechSynthesisUtterance(sentence);
        current = item;
        item.lang = voice.lang;
        item.voice = voice;
        item.rate = options.rate;
        item.volume = options.volume;
        item.onstart = () => {
          if (current !== item) return;
          clearTimeout(startTimer);
          onSentence(sentence, { index: i, total: sentences.length });
          change("playing");
        };
        item.onend = () => {
          if (current !== item) return;
          clearTimeout(startTimer);
          next();
        };
        const fail = () => {
          if (current !== item) return;
          stop();
          change("error");
        };
        item.onerror = fail;
        startTimer = setTimeout(fail, 9000);
        try {
          engine.speak(item);
        } catch {
          fail();
        }
      };
      change("loading");
      next();
    },
    pause() {
      if (state === "playing") {
        engine.pause();
        change("paused");
      }
    },
    resume() {
      if (state === "paused") {
        engine.resume();
        change("playing");
      }
    },
  };
}

export const adaptiveChoices = [
  "largeText",
  "listen",
  "contrast",
  "distinguishableColors",
  "distractionFree",
  "keyboard",
  "lowMotion",
  "spacing",
  "simple",
] as const;
export type AdaptiveChoice = (typeof adaptiveChoices)[number];

/** Focus wins over reading layout; a high-contrast palette wins over color adaptation. */
export function recommendExperience(
  choices: readonly AdaptiveChoice[],
  base: Preferences = defaults,
) {
  const selected = adaptiveChoices.filter((choice) => choices.includes(choice));
  const has = (choice: AdaptiveChoice) => selected.includes(choice);
  const draft = normalize(base);
  return {
    choices: selected,
    settings: normalize({
      ...draft,
      ...(has("largeText") ? { size: Math.max(draft.size, 140) } : {}),
      ...(has("spacing")
        ? {
            line: Math.max(draft.line, 1.9),
            letter: Math.max(draft.letter, 0.03),
            word: Math.max(draft.word, 0.12),
            paragraph: Math.max(draft.paragraph ?? 0, 0.65),
          }
        : {}),
      ...(has("contrast") || has("distinguishableColors")
        ? {
            palette: has("contrast") ? "darkContrast" : "mono",
            customColors: undefined,
          }
        : {}),
      ...(has("distractionFree")
        ? { view: "focus", readingGuide: true }
        : has("simple")
          ? { view: "reading" }
          : {}),
      ...(has("lowMotion") ? { reduced: true } : {}),
    }),
  };
}
