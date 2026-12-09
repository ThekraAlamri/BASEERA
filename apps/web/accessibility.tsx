import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type RefObject,
} from "react";
import { SlidersHorizontal } from "lucide-react";
import {
  defaults,
  loadPreferences,
  matchShortcut,
  normalize,
  savePreferences,
  type Preferences,
  type Shortcut,
  type View,
} from "../../packages/accessibility-core";
import { Controls, Dialog, useWords } from "./ui";
import { readableText } from "./reading";

type PreferenceSession = {
  settings: Preferences;
  change: (value: Partial<Preferences>) => void;
  save: () => boolean;
  applyConfiguration: (value: Preferences) => void;
  restoreConfiguration: () => void;
  canRestore: boolean;
};

export const PreferenceContext = createContext<PreferenceSession | null>(null);
export function usePreferences() {
  const session = useContext(PreferenceContext);
  if (!session) throw Error("Accessibility preference provider is missing");
  return session;
}

export function usePreferenceSession(): PreferenceSession {
  const [settings, setSettings] = useState(() => {
    try {
      return loadPreferences(window.localStorage);
    } catch {
      return normalize();
    }
  });
  const [previous, setPrevious] = useState<Preferences>();
  return {
    settings,
    change: (value) =>
      setSettings((current) => normalize({ ...current, ...value })),
    save: () => {
      try {
        return savePreferences(window.localStorage, settings);
      } catch {
        return false;
      }
    },
    applyConfiguration: (value) => {
      setPrevious(settings);
      setSettings(normalize(value));
    },
    restoreConfiguration: () => {
      if (!previous) return;
      setSettings(previous);
      setPrevious(undefined);
    },
    canRestore: previous !== undefined,
  };
}

const views: View[] = ["standard", "reading", "focus"];
export function changeByShortcut(action: Shortcut, session: PreferenceSession) {
  const { change, settings } = session;
  switch (action) {
    case "Larger":
      change({ size: settings.size + 10 });
      break;
    case "Smaller":
      change({ size: settings.size - 10 });
      break;
    case "View":
      change({
        view: views[(views.indexOf(settings.view) + 1) % views.length],
      });
      break;
    case "Reset":
      change({ ...defaults, customColors: undefined, readingGuide: undefined });
      break;
  }
}

export function keyboardShortcut(code: string) {
  return code ? `Alt+Shift+${code.replace(/^(Key|Digit)/, "")}` : undefined;
}

export function AccessibilityWidget({
  main,
  workspace,
  route,
  ar,
  toggleLanguage,
}: {
  main: RefObject<HTMLElement | null>;
  workspace: boolean;
  route: string;
  ar: boolean;
  toggleLanguage: () => void;
}) {
  const t = useWords();
  const state = usePreferences();
  const { settings } = state;
  const [open, setOpen] = useState(false);
  const [startVoice, setStartVoice] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const voice = useRef<() => void>(() => {});
  const selection = useRef("");
  const returnFocus = useRef<HTMLElement | null>(null);
  const source = () =>
    main.current
      ?.querySelectorAll<HTMLElement>(".preview-article")
      .item(workspace && route === "lab" ? 1 : 0) ?? main.current;
  const show = () => {
    returnFocus.current =
      document.activeElement instanceof HTMLElement &&
      document.activeElement !== document.body
        ? document.activeElement
        : trigger.current;
    selection.current = window.getSelection()?.toString().trim() ?? "";
    setOpen(true);
  };
  function close() {
    setOpen(false);
    setStartVoice(false);
    requestAnimationFrame(() => {
      if (!document.querySelector("dialog[open]")) {
        const target = returnFocus.current;
        (target?.isConnected ? target : trigger.current)?.focus();
      }
    });
  }

  useEffect(() => {
    if (!open || !startVoice) return;
    voice.current();
    setStartVoice(false);
  }, [open, startVoice]);
  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      const dialog = [...document.querySelectorAll("dialog[open]")].at(-1);
      if (dialog && !dialog.classList.contains("access-dialog")) return;
      const action = matchShortcut(event, settings);
      if (!action || (workspace && !open && action !== "Panel")) return;
      event.preventDefault();
      if (action === "Panel") {
        if (open) close();
        else show();
      } else if (action === "Voice") {
        if (open) voice.current();
        else {
          show();
          setStartVoice(true);
        }
      } else changeByShortcut(action, state);
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  });
  useEffect(() => {
    setOpen(false);
    setStartVoice(false);
  }, [route]);

  return (
    <>
      <button
        ref={trigger}
        className="button icon primary access-launch"
        type="button"
        title={t("Accessibility options", "خيارات إمكانية الوصول")}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-keyshortcuts={keyboardShortcut(settings.shortcuts.Panel)}
        aria-label={t("Accessibility options", "خيارات إمكانية الوصول")}
        onPointerDown={(event) => {
          if (window.getSelection()?.toString().trim()) event.preventDefault();
        }}
        onClick={show}
      >
        <SlidersHorizontal size={22} aria-hidden="true" />
      </button>
      {open && (
        <Dialog
          className="access-dialog"
          title={t("Accessibility options", "خيارات إمكانية الوصول")}
          onClose={close}
        >
          <button
            className="button compact"
            type="button"
            onClick={toggleLanguage}
          >
            <span lang={ar ? "en" : "ar"}>{ar ? "English" : "العربية"}</span>
            <span className="sr-only">
              {" "}
              {t("Switch interface language", "بدّل لغة الواجهة")}
            </span>
          </button>
          <Controls
            {...state}
            onChange={state.change}
            onSave={state.save}
            pageReader
            content={() => readableText(source())}
            source={source}
            initialSelection={selection.current}
            register={(fn) => {
              voice.current = fn;
            }}
          />
        </Dialog>
      )}
    </>
  );
}
