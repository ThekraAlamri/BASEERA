import {
  createContext,
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
  type ReactNode,
  type CSSProperties,
} from "react";
import {
  AudioLines,
  RotateCcw,
  Play,
  Pause,
  Square,
  Eye,
  Type,
  Palette as PaletteIcon,
  Layout,
  Keyboard,
  Save,
  SlidersHorizontal,
} from "lucide-react";
import {
  createSpeech,
  defaults,
  normalize,
  palettes,
  profiles,
  type Preferences,
  type SpeechState,
  type SpeechProgress,
  type PaletteColors,
  validPalette,
  tokens,
  speechLanguage,
  type Shortcut,
} from "../../packages/accessibility-core";
import { useSentenceHighlight } from "./reading";
export const Language = createContext(false);
export const useWords = () => {
  const ar = useContext(Language);
  return (en: string, arabic: string) => (ar ? arabic : en);
};

export function Dialog({
  title,
  children,
  onClose,
  className,
}: {
  title: string;
  children: ReactNode;
  onClose: () => void;
  className?: string;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const node = dialog.current;
    node?.showModal();
    return () => {
      node?.close();
    };
  }, []);
  const t = useWords();
  return (
    <dialog
      ref={dialog}
      className={className}
      onClose={onClose}
      aria-label={title}
    >
      <div className="section-title">
        <h2>{title}</h2>
        <form method="dialog">
          <button className="button">{t("Close", "إغلاق")}</button>
        </form>
      </div>
      {children}
    </dialog>
  );
}

export function Voice({
  content,
  register,
  source,
  pageReader = false,
  initialSelection = "",
  anchor,
}: {
  source?: () => HTMLElement | null;
  pageReader?: boolean;
  initialSelection?: string;
  anchor?: string;
  content: () => string;
  register?: (fn: () => void) => void;
}) {
  const t = useWords();
  const ar = useContext(Language);
  const [choice, setChoice] = useState("auto");
  const language = choice === "auto" ? (ar ? "ar" : "en") : choice;
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [voice, setVoice] = useState("");
  const [rate, setRate] = useState(1);
  const [volume, setVolume] = useState(1);
  const [status, setStatus] = useState<SpeechState>("idle");
  const [sentence, setSentence] = useState("");
  const [progress, setProgress] = useState<SpeechProgress>();
  const [reader] = useState(() =>
    createSpeech(setStatus, (sentence, progress) => {
      setSentence(sentence);
      setProgress(progress);
    }),
  );
  const highlight = useRef(true);
  useSentenceHighlight(highlight.current ? sentence : "", source);
  const selection = useRef("");
  const openingSelection = useRef(initialSelection);
  useEffect(() => {
    const update = () => {
      const selected = window.getSelection()?.toString().trim();
      if (selected) selection.current = selected;
      else if (!document.activeElement?.closest(".voice-actions"))
        selection.current = "";
    };
    document.addEventListener("selectionchange", update);
    return () => document.removeEventListener("selectionchange", update);
  }, []);
  useEffect(() => {
    reader.stop();
  }, [reader, ar]);
  useEffect(() => {
    const synth = window.speechSynthesis;
    if (!synth) return;
    const update = () => setVoices(synth.getVoices());
    update();
    synth.addEventListener("voiceschanged", update);
    return () => {
      synth.removeEventListener("voiceschanged", update);
      reader.stop();
    };
  }, [reader]);
  const options = { language, voice, rate, volume };
  const playContent = () => {
    highlight.current = true;
    reader.play(content(), options);
  };
  const active =
    status === "playing" || status === "paused" || status === "loading";
  useEffect(() => {
    register?.(() => (active ? reader.stop() : playContent()));
  });
  const labels: Record<SpeechState, string> = {
    idle: t("Ready to read", "جاهز للقراءة"),
    loading: t("Starting speech…", "جارٍ تشغيل الصوت…"),
    playing: t("Reading aloud", "القراءة جارية"),
    paused: t("Paused", "متوقفة مؤقتًا"),
    ended: t("Reading complete", "اكتملت القراءة"),
    unsupported: t(
      "Speech synthesis is unavailable.",
      "القراءة الصوتية غير متاحة.",
    ),
    missingVoice: t(
      "No voice is available for this language. Install a local voice in your system settings, then retry.",
      "لا يوجد صوت متاح لهذه اللغة. ثبّت صوتًا محليًا من إعدادات النظام ثم أعد المحاولة.",
    ),
    error: t(
      "Playback failed. Check your system voices and try again.",
      "تعذّر التشغيل. تحقق من أصوات النظام وحاول مجددًا.",
    ),
    empty: t(
      "Select text before using Read selection.",
      "حدّد نصًا قبل اختيار قراءة التحديد.",
    ),
  };
  return (
    <section
      className="control-section"
      id={anchor}
      tabIndex={anchor ? -1 : undefined}
    >
      <h3>
        <AudioLines size={17} /> {t("Voice reader", "القارئ الصوتي")}
      </h3>
      <div className="voice-actions">
        <button className="button primary compact" onClick={playContent}>
          <Play size={14} />
          {pageReader
            ? t("Read page", "اقرأ الصفحة")
            : t("Read preview", "اقرأ المعاينة")}
        </button>
        <button
          className="button compact"
          onMouseDown={(e) => {
            if (window.getSelection()?.toString().trim()) e.preventDefault();
          }}
          onClick={() => {
            highlight.current = false;
            const selected =
              window.getSelection()?.toString().trim() ||
              selection.current ||
              openingSelection.current;
            selection.current = "";
            openingSelection.current = "";
            reader.play(selected, options);
          }}
        >
          {t("Read selection", "اقرأ التحديد")}
        </button>
        <button
          className="button icon"
          aria-label={
            status === "paused"
              ? t("Resume", "متابعة")
              : t("Pause", "إيقاف مؤقت")
          }
          disabled={status !== "playing" && status !== "paused"}
          onClick={() =>
            status === "paused" ? reader.resume() : reader.pause()
          }
        >
          {status === "paused" ? <Play size={16} /> : <Pause size={16} />}
        </button>
        <button
          className="button icon"
          aria-label={t("Stop", "إيقاف")}
          disabled={!active}
          onClick={reader.stop}
        >
          <Square size={15} />
        </button>
      </div>
      <div className="voice-options">
        <label>
          {t("Language", "اللغة")}
          <select
            value={choice}
            onChange={(e) => {
              setChoice(e.target.value);
              setVoice("");
            }}
          >
            <option value="auto">
              {t("Follow page language", "مطابقة لغة الصفحة")}
            </option>
            <option value="en" lang="en">
              English
            </option>
            <option value="ar" lang="ar">
              العربية
            </option>
          </select>
        </label>
        <label>
          {t("Voice", "الصوت")}
          <select value={voice} onChange={(e) => setVoice(e.target.value)}>
            <option value="">{t("System default", "افتراضي النظام")}</option>
            {voices
              .filter(
                (v) =>
                  v.localService !== false &&
                  speechLanguage(v.lang) === language,
              )
              .map((v) => (
                <option key={v.voiceURI} value={v.voiceURI}>
                  {v.name}
                </option>
              ))}
          </select>
        </label>
        <label>
          {t("Speed", "السرعة")}
          <select
            value={rate}
            onChange={(e) => setRate(Number(e.target.value))}
          >
            {[0.75, 1, 1.25, 1.5].map((v) => (
              <option key={v}>{v}</option>
            ))}
          </select>
        </label>
        <label>
          {t("Volume", "مستوى الصوت")}
          <input
            type="range"
            min="0"
            max="1"
            step=".05"
            value={volume}
            onChange={(e) => setVolume(Number(e.target.value))}
          />
        </label>
      </div>
      <p className="small" role="status">
        {labels[status]}
      </p>
      {progress && (
        <progress
          aria-label={t("Reading sentence progress", "تقدّم قراءة الجمل")}
          value={progress.index}
          max={progress.total}
        />
      )}
      {sentence && (
        <p className="spoken" lang={language}>
          <mark>{sentence}</mark>
        </p>
      )}
    </section>
  );
}
const paletteNames: Record<keyof typeof palettes, [string, string]> = {
  default: ["Default", "افتراضي"],
  dark: ["Dark", "داكن"],
  lightContrast: ["High contrast light", "تباين عالٍ فاتح"],
  darkContrast: ["High contrast dark", "تباين عالٍ داكن"],
  protan: ["Protanopia-friendly", "ملائم لصعوبة تمييز الأحمر"],
  deutan: ["Deuteranopia-friendly", "ملائم لصعوبة تمييز الأخضر"],
  tritan: ["Tritanopia-friendly", "ملائم لصعوبة تمييز الأزرق"],
  mono: ["Monochrome", "أحادي اللون"],
  calm: ["Low stimulation", "تحفيز بصري منخفض"],
};
export function Controls({
  settings,
  onChange,
  onSave,
  content,
  register,
  source,
  pageReader,
  initialSelection,
}: {
  settings: Preferences;
  onChange: (v: Partial<Preferences>) => void;
  onSave: () => boolean;
  content: () => string;
  register: (fn: () => void) => void;
  source?: () => HTMLElement | null;
  pageReader?: boolean;
  initialSelection?: string;
}) {
  const t = useWords();
  const panelId = useId();
  const groups = [
    ["text", t("Text", "النص")],
    ["voice", t("Voice", "الصوت")],
    ["colors", t("Colors", "الألوان")],
    ["reading", t("Reading", "القراءة")],
  ];
  const [help, setHelp] = useState(false);
  const [feedback, setFeedback] = useState("");
  const profile =
    Object.entries(profiles).find(([, preset]) => {
      const expected = normalize({
        ...defaults,
        ...preset,
        shortcuts: settings.shortcuts,
      });
      return JSON.stringify(expected) === JSON.stringify(settings);
    })?.[0] ?? "";
  const change = (v: Partial<Preferences>) => {
    onChange(v);
  };
  const slider = (
    name: string,
    key: "line" | "letter" | "word" | "paragraph",
    min: number,
    max: number,
    step: number,
  ) => (
    <label className="slider-label">
      <span>
        {name}
        <output>{settings[key] ?? 0}</output>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={settings[key] ?? 0}
        onChange={(e) => change({ [key]: Number(e.target.value) })}
      />
    </label>
  );
  const actionNames: Record<Shortcut, string> = {
    Panel: t(
      "Open or close accessibility options",
      "فتح أو إغلاق خيارات الوصول",
    ),
    Voice: t("Start or stop reading", "بدء القراءة أو إيقافها"),
    Larger: t("Increase text", "تكبير النص"),
    Smaller: t("Decrease text", "تصغير النص"),
    View: t("Change reading layout", "تغيير نمط القراءة"),
    Reset: t("Reset settings", "استعادة الإعدادات"),
  };
  const codes = [..."ABCDEFGHIJKLMNOPQRSTUVWXYZ"]
    .map((c) => "Key" + c)
    .concat(
      [..."0123456789"].map((digit) => "Digit" + digit),
      ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"],
    );
  return (
    <div className="control-card">
      <div className="control-head">
        <span className="icon-tile">
          <SlidersHorizontal size={19} />
        </span>
        <div>
          <h2>{t("Accessibility controls", "التحكم بإمكانية الوصول")}</h2>
          <p className="small">
            {t(
              "Changes apply to the preview as you go.",
              "تظهر التغييرات في المعاينة فورًا.",
            )}
          </p>
        </div>
      </div>
      <nav
        className="control-jumps"
        aria-label={t("Jump to settings", "انتقل إلى الإعدادات")}
      >
        {groups.map(([key, label]) => (
          <a
            href={`#${panelId}-${key}`}
            key={key}
            onClick={(event) => {
              event.preventDefault();
              document.getElementById(`${panelId}-${key}`)?.focus();
            }}
          >
            {label}
          </a>
        ))}
      </nav>
      <section className="control-section">
        <h3>
          <Eye size={17} /> {t("Accessibility profile", "ملف إمكانية الوصول")}
        </h3>
        <select
          aria-label={t("Accessibility profile", "ملف إمكانية الوصول")}
          value={profile}
          onChange={(e) => {
            const key = e.target.value;
            if (key)
              onChange({
                readingGuide: undefined,
                ...normalize({
                  ...defaults,
                  ...profiles[key],
                  shortcuts: settings.shortcuts,
                  customColors: undefined,
                }),
                customColors: undefined,
              });
          }}
        >
          <option value="">{t("Custom settings", "إعدادات مخصصة")}</option>
          <option value="default">{t("Default", "افتراضي")}</option>
          <option value="lowVision">{t("Low vision", "ضعف البصر")}</option>
          <option value="reading">
            {t("Reading assistance", "مساعدة القراءة")}
          </option>
          <option value="color">
            {t("Color sensitivity", "صعوبة تمييز الألوان")}
          </option>
          <option value="focus">{t("Focus", "تركيز")}</option>
        </select>
      </section>
      <Voice
        anchor={`${panelId}-voice`}
        content={content}
        register={register}
        source={source}
        pageReader={pageReader}
        initialSelection={initialSelection}
      />
      <section className="control-section" id={`${panelId}-text`} tabIndex={-1}>
        <h3>
          <Type size={17} /> {t("Text and spacing", "النص والمسافات")}
        </h3>
        <div className="stepper">
          <button
            aria-label={t("Decrease text", "تصغير النص")}
            disabled={settings.size <= 100}
            onClick={() => change({ size: settings.size - 10 })}
          >
            −
          </button>
          <output aria-live="polite">{settings.size}%</output>
          <button
            aria-label={t("Increase text", "تكبير النص")}
            disabled={settings.size >= 200}
            onClick={() => change({ size: settings.size + 10 })}
          >
            +
          </button>
          <button onClick={() => change({ size: 100 })}>
            {t("100% default", "الافتراضي 100%")}
          </button>
        </div>
        {slider(t("Line height", "ارتفاع السطر"), "line", 1.2, 2.5, 0.05)}
        {slider(t("Letter spacing", "تباعد الحروف"), "letter", 0, 0.16, 0.01)}
        {slider(t("Word spacing", "تباعد الكلمات"), "word", 0, 0.5, 0.05)}
        {slider(
          t("Paragraph spacing", "تباعد الفقرات"),
          "paragraph",
          0,
          1.2,
          0.05,
        )}
        <label>
          {t("Font", "الخط")}
          <select
            value={settings.font}
            onChange={(e) =>
              change({ font: e.target.value as Preferences["font"] })
            }
          >
            <option value="system">
              {t("System sans-serif", "خط النظام")}
            </option>
            <option value="serif">{t("Serif", "خط بحواف")}</option>
            <option value="mono">{t("Monospace", "خط ثابت العرض")}</option>
          </select>
        </label>
      </section>
      <section
        className="control-section"
        id={`${panelId}-colors`}
        tabIndex={-1}
      >
        <h3>
          <PaletteIcon size={17} />{" "}
          {t("Colors and contrast", "الألوان والتباين")}
        </h3>
        <select
          aria-label={t("Colors and contrast", "الألوان والتباين")}
          value={settings.palette}
          onChange={(e) =>
            change({
              palette: e.target.value as Preferences["palette"],
              customColors: undefined,
            })
          }
        >
          {Object.entries(paletteNames).map(([key, [en, ar]]) => (
            <option key={key} value={key}>
              {t(en, ar)}
            </option>
          ))}
        </select>
        <PaletteTools settings={settings} onChange={change} />
      </section>
      <section
        className="control-section"
        id={`${panelId}-reading`}
        tabIndex={-1}
      >
        <h3>
          <Layout size={17} /> {t("Reading layout", "نمط القراءة")}
        </h3>
        <select
          aria-label={t("Reading layout", "نمط القراءة")}
          value={settings.view}
          onChange={(e) =>
            change({ view: e.target.value as Preferences["view"] })
          }
        >
          <option value="standard">{t("Standard", "قياسي")}</option>
          <option value="reading">{t("Reading", "قراءة")}</option>
          <option value="focus">{t("Focus", "تركيز")}</option>
        </select>
        <label className="check">
          <input
            type="checkbox"
            checked={settings.readingGuide === true}
            onChange={(event) => change({ readingGuide: event.target.checked })}
          />
          {t("Paragraph guide in articles", "دليل الفقرات في المقالات")}
        </label>
        <label className="check">
          <input
            type="checkbox"
            checked={settings.reduced}
            onChange={(e) => change({ reduced: e.target.checked })}
          />
          {t("Reduce motion", "تقليل الحركة")}
        </label>
      </section>
      <div className="control-section control-actions">
        <button
          className="button primary compact"
          onClick={() =>
            setFeedback(
              onSave()
                ? t("Preferences saved locally.", "حُفظت التفضيلات محليًا.")
                : t(
                    "Local storage is unavailable.",
                    "التخزين المحلي غير متاح.",
                  ),
            )
          }
        >
          <Save size={15} />
          {t("Save", "حفظ")}
        </button>
        <button
          className="button compact"
          onClick={() => {
            change({
              ...defaults,
              customColors: undefined,
              readingGuide: undefined,
            });
            setFeedback(t("Settings reset.", "استُعيدت الإعدادات."));
          }}
        >
          <RotateCcw size={15} />
          {t("Reset all", "إعادة الضبط")}
        </button>
        <button className="button compact" onClick={() => setHelp(true)}>
          <Keyboard size={15} />
          {t("Shortcuts", "الاختصارات")}
        </button>
        <p role="status" className="small">
          {feedback}
        </p>
      </div>
      {help && (
        <Dialog
          title={t("Keyboard shortcuts", "اختصارات لوحة المفاتيح")}
          onClose={() => setHelp(false)}
        >
          <p>
            {t(
              "Press Alt + Shift with the assigned key. Select Off to leave a combination to your browser or assistive technology.",
              "اضغط Alt + Shift مع المفتاح المحدد. اختر إيقاف لترك الاختصار للمتصفح أو للتقنيات المساعدة.",
            )}
          </p>
          {(Object.keys(actionNames) as Shortcut[]).map((key) => (
            <label className="shortcut-row" key={key}>
              {actionNames[key]}
              <select
                value={settings.shortcuts[key]}
                onChange={(e) =>
                  change({
                    shortcuts: { ...settings.shortcuts, [key]: e.target.value },
                  })
                }
              >
                <option value="">{t("Off", "إيقاف")}</option>
                {codes.map((code) => (
                  <option
                    disabled={Object.entries(settings.shortcuts).some(
                      ([name, value]) => name !== key && value === code,
                    )}
                    key={code}
                    value={code}
                  >
                    {code.replace(/^(Key|Digit)/, "")}
                  </option>
                ))}
              </select>
            </label>
          ))}
        </Dialog>
      )}
    </div>
  );
}

function PaletteTools({
  settings,
  onChange,
}: {
  settings: Preferences;
  onChange: (change: Partial<Preferences>) => void;
}) {
  const t = useWords();
  const [colors, setColors] = useState<PaletteColors>(
    settings.customColors ?? palettes[settings.palette],
  );
  useEffect(() => {
    setColors(settings.customColors ?? palettes[settings.palette]);
  }, [settings.customColors, settings.palette]);
  const acceptable = validPalette(colors);
  const labels = [
    t("Background", "الخلفية"),
    t("Text", "النص"),
    t("Links and borders", "الروابط والحدود"),
    t("Secondary surface", "السطح الثانوي"),
  ];
  return (
    <details className="palette-tools">
      <summary>
        {t("Palette preview and custom colors", "معاينة اللوحة وتخصيص الألوان")}
      </summary>
      <p className="small">
        {t(
          "These palettes adapt the presentation. They do not simulate how someone sees color.",
          "تكيّف هذه اللوحات ألوان العرض ولا تحاكي طريقة رؤية الآخرين للألوان.",
        )}
      </p>
      <div className="palette-sample" style={tokens(settings) as CSSProperties}>
        <span>
          <span aria-hidden="true">●</span> {t("Open", "مفتوح")}
        </span>
        <span>
          <span aria-hidden="true">◆</span> {t("Limited", "محدود")}
        </span>
        <span>
          <span aria-hidden="true">■</span> {t("Closed", "مغلق")}
        </span>
      </div>
      <figure
        className="palette-chart"
        style={tokens(settings) as CSSProperties}
      >
        <figcaption>
          {t("Sample chart · Stops by time", "مخطط تجريبي · المحطات حسب الوقت")}
        </figcaption>
        <ul role="list">
          <li>
            <span>{t("Morning", "صباحًا")} · 3</span>
            <i aria-hidden="true" />
          </li>
          <li>
            <span>{t("Evening", "مساءً")} · 2</span>
            <i aria-hidden="true" />
          </li>
        </ul>
      </figure>
      <div className="color-fields">
        {labels.map((label, index) => (
          <label key={index}>
            {label}
            <input
              type="color"
              value={colors[index]}
              onChange={(e) =>
                setColors(
                  colors.map((color, i) =>
                    i === index ? e.target.value : color,
                  ) as unknown as PaletteColors,
                )
              }
            />
          </label>
        ))}
      </div>
      <p className="small" role="status">
        {acceptable
          ? t(
              "Text and links meet 4.5:1 on both surfaces.",
              "تباين النص والروابط يحقق ‎4.5:1‎ على السطحين.",
            )
          : t(
              "Increase contrast between the chosen text or links and both surfaces to 4.5:1.",
              "ارفع تباين النص أو الروابط المختارة مع السطحين إلى ‎4.5:1‎.",
            )}
      </p>
      <button
        type="button"
        className="button compact"
        disabled={!acceptable}
        onClick={() => onChange({ customColors: colors })}
      >
        {t("Apply custom colors", "طبّق الألوان المخصصة")}
      </button>
      {settings.customColors && (
        <button
          type="button"
          className="button compact"
          onClick={() => onChange({ customColors: undefined })}
        >
          {t("Restore palette", "استعد اللوحة")}
        </button>
      )}
    </details>
  );
}
