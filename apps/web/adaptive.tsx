import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import {
  adaptiveChoices,
  defaults,
  normalize,
  recommendExperience,
  savePreferences,
  type AdaptiveChoice,
  type Preferences,
} from "../../packages/accessibility-core";
import { keyboardShortcut, usePreferences } from "./accessibility";
import { readableText } from "./reading";
import { Dialog, Voice, useWords } from "./ui";

type RenderSample = (
  settings: Preferences,
  ref: (node: HTMLElement | null) => void,
) => ReactNode;
const profileKey = "baseera.adaptive.profile";

function readProfile(): Preferences | undefined {
  try {
    const raw: unknown = JSON.parse(
      window.localStorage.getItem(profileKey) ?? "null",
    );
    if (
      raw &&
      typeof raw === "object" &&
      "size" in raw &&
      typeof raw.size === "number"
    )
      return normalize(raw as Partial<Preferences>);
  } catch {
    /* The profile is optional. */
  }
}

export function Personalization({
  onClose,
  renderSample,
}: {
  onClose: () => void;
  renderSample: RenderSample;
}) {
  const t = useWords();
  const session = usePreferences();
  const [base] = useState(session.settings);
  const [selection, setSelection] = useState<AdaptiveChoice[]>([]);
  const [step, setStep] = useState(0);
  const [edits, setEdits] = useState<Partial<Preferences>>({});
  const [saved, setSaved] = useState(readProfile);
  const [feedback, setFeedback] = useState("");
  const stepTitle = useRef<HTMLHeadingElement>(null);
  const sample = useRef<HTMLElement | null>(null);
  const editedSize = useId();
  const result = recommendExperience(selection, base);
  const candidate = normalize({ ...result.settings, ...edits });
  const names: Record<AdaptiveChoice, string> = {
    largeText: t("I prefer larger text.", "أفضّل نصًا أكبر."),
    listen: t("I prefer listening to content.", "أفضّل الاستماع إلى المحتوى."),
    contrast: t("I prefer stronger contrast.", "أفضّل تباينًا أقوى."),
    distinguishableColors: t(
      "I prefer colors that are easier to distinguish.",
      "أفضّل ألوانًا يسهل تمييزها.",
    ),
    distractionFree: t(
      "I prefer reading with fewer distractions.",
      "أفضّل القراءة مع مشتّتات أقل.",
    ),
    keyboard: t("I prefer keyboard navigation.", "أفضّل التنقّل بلوحة المفاتيح."),
    lowMotion: t("I prefer reduced motion.", "أفضّل تقليل الحركة."),
    spacing: t(
      "I prefer more space between text and paragraphs.",
      "أفضّل مسافات أوسع بين النص والفقرات.",
    ),
    simple: t("I prefer a simpler presentation.", "أفضّل عرضًا أبسط."),
  };
  const reasons: Record<AdaptiveChoice, string> = {
    largeText: t(
      `Text is set to ${result.settings.size}% to make it easier to read.`,
      `حُدّد حجم النص عند ${result.settings.size}% لتسهيل قراءته.`,
    ),
    listen: t(
      "The preview includes the voice reader so you can try listening.",
      "تتضمن المعاينة القارئ الصوتي لتجربة الاستماع.",
    ),
    contrast: t(
      "High-contrast dark mode strengthens the separation between text and surfaces.",
      "يزيد التباين العالي الداكن وضوح النص مقابل الخلفيات.",
    ),
    distinguishableColors: selection.includes("contrast")
      ? t(
          "High contrast takes priority when both color preferences are selected.",
          "للـتباين العالي الأولوية عند اختيار تفضيلَي الألوان معًا.",
        )
      : t(
          "The monochrome palette uses differences in lightness to distinguish elements.",
          "تعتمد اللوحة أحادية اللون على اختلاف درجات السطوع لتمييز العناصر.",
        ),
    distractionFree: t(
      "Focus mode hides the decorative photo and enables the paragraph guide.",
      "يخفي نمط التركيز الصورة الزخرفية ويُفعّل دليل الفقرات.",
    ),
    keyboard: t(
      "The preview lists your current keyboard shortcuts.",
      "تعرض المعاينة اختصارات لوحة المفاتيح الحالية.",
    ),
    lowMotion: t(
      "Reduced motion disables transitions in the adapted content.",
      "يوقف تقليل الحركة الانتقالات في المحتوى المكيّف.",
    ),
    spacing: t(
      "Wider line, letter, word and paragraph spacing separates adjacent text.",
      "تُوسَّع المسافات بين الأسطر والحروف والكلمات والفقرات لتمييز النص المتجاور.",
    ),
    simple: selection.includes("distractionFree")
      ? t(
          "Focus mode takes priority over the narrower reading layout.",
          "لنمط التركيز الأولوية على تخطيط القراءة الأضيق.",
        )
      : t(
          "Reading mode narrows the line length for easier scanning.",
          "يقلّل نمط القراءة طول السطر لتسهيل تتبّع النص.",
        ),
  };
  const headings = [
    t("Choose your preferences", "اختر تفضيلاتك"),
    t("Review your recommendation", "راجع التوصية"),
    t("Preview and customize", "عاين وخصّص"),
  ];
  useEffect(() => {
    stepTitle.current?.focus();
  }, [step]);
  const message = (en: string, ar: string) => setFeedback(t(en, ar));
  function toggle(choice: AdaptiveChoice) {
    setSelection((current) =>
      current.includes(choice)
        ? current.filter((item) => item !== choice)
        : [...current, choice],
    );
    setEdits({});
  }
  function saveProfile() {
    try {
      if (savePreferences(window.localStorage, candidate, profileKey)) {
        setSaved(candidate);
        message(
          "Custom profile saved on this browser.",
          "حُفظ الملف المخصص في هذا المتصفح.",
        );
        return;
      }
    } catch {
      /* Storage may be denied. */
    }
    message("Local storage is unavailable.", "التخزين المحلي غير متاح.");
  }
  function deleteProfile() {
    try {
      window.localStorage.removeItem(profileKey);
      setSaved(undefined);
      message("Custom profile removed.", "أُزيل الملف المخصص.");
    } catch {
      message("Local storage is unavailable.", "التخزين المحلي غير متاح.");
    }
  }
  return (
    <Dialog
      className="adaptive-dialog"
      title={t(
        "BASEERA Adaptive Experience Engine",
        "محرك بصيرة للتجربة الرقمية التكيفية",
      )}
      onClose={onClose}
    >
      <ol
        className="adaptive-steps"
        aria-label={t("Personalization steps", "خطوات التخصيص")}
      >
        {headings.map((title, i) => (
          <li key={i} aria-current={i === step ? "step" : undefined}>
            {title}
          </li>
        ))}
      </ol>
      <h3 ref={stepTitle} tabIndex={-1}>
        {headings[step]}
      </h3>
      {step === 0 && (
        <>
          <p>
            {t(
              "Select any preferences that suit you. The recommendations use rules and run on this device.",
              "اختر ما يلائمك من التفضيلات. تستند التوصيات إلى قواعد تعمل على هذا الجهاز.",
            )}
          </p>
          <fieldset className="adaptive-choices">
            <legend>
              {t(
                "How do you prefer to use digital content?",
                "كيف تفضّل استخدام المحتوى الرقمي؟",
              )}
            </legend>
            {adaptiveChoices.map((choice) => (
              <label key={choice}>
                <input
                  type="checkbox"
                  checked={selection.includes(choice)}
                  onChange={() => toggle(choice)}
                />
                {names[choice]}
              </label>
            ))}
          </fieldset>
        </>
      )}
      {step === 1 && (
        <>
          {result.choices.length ? (
            <ul className="adaptive-reasons">
              {result.choices.map((choice) => (
                <li key={choice}>
                  <strong>{names[choice]}</strong>
                  <p>{reasons[choice]}</p>
                </li>
              ))}
            </ul>
          ) : (
            <p>
              {t(
                "The preview will use your current settings.",
                "ستستخدم المعاينة إعداداتك الحالية.",
              )}
            </p>
          )}
        </>
      )}
      {step === 2 && (
        <>
          <div className="adaptive-edit">
            <label htmlFor={editedSize}>
              {t("Preview text size", "حجم نص المعاينة")}{" "}
              <output>{candidate.size}%</output>
            </label>
            <input
              id={editedSize}
              type="range"
              min={100}
              max={200}
              value={candidate.size}
              onChange={(e) =>
                setEdits({ ...edits, size: Number(e.target.value) })
              }
            />
            <label>
              {t("Preview layout", "تخطيط المعاينة")}
              <select
                value={candidate.view}
                onChange={(e) =>
                  setEdits({
                    ...edits,
                    view: e.target.value as Preferences["view"],
                  })
                }
              >
                <option value="standard">{t("Standard", "قياسي")}</option>
                <option value="reading">{t("Reading", "قراءة")}</option>
                <option value="focus">{t("Focus", "تركيز")}</option>
              </select>
            </label>
            <label>
              {t("Preview colors", "ألوان المعاينة")}
              <select
                value={candidate.customColors ? "custom" : candidate.palette}
                onChange={(e) =>
                  setEdits({
                    ...edits,
                    palette:
                      e.target.value === "custom"
                        ? result.settings.palette
                        : (e.target.value as Preferences["palette"]),
                    customColors:
                      e.target.value === "custom"
                        ? result.settings.customColors
                        : undefined,
                  })
                }
              >
                {result.settings.customColors && (
                  <option value="custom">
                    {t("Current custom colors", "الألوان المخصصة الحالية")}
                  </option>
                )}
                <option value={result.settings.palette}>
                  {t("Recommended palette", "اللوحة المقترحة")}
                </option>
                {(["default", "darkContrast", "mono"] as const)
                  .filter((p) => p !== result.settings.palette)
                  .map((p) => (
                    <option key={p} value={p}>
                      {p === "default"
                        ? t("Default", "افتراضي")
                        : p === "mono"
                          ? t("Monochrome", "أحادي اللون")
                          : t("High contrast", "تباين عالٍ")}
                    </option>
                  ))}
              </select>
            </label>
          </div>
          {selection.includes("keyboard") && (
            <p>
              {t("Open accessibility options", "افتح خيارات إمكانية الوصول")}{" "}
              <kbd dir="ltr">
                {keyboardShortcut(candidate.shortcuts.Panel) ??
                  t("Off", "متوقف")}
              </kbd>{" "}
              · {t("Increase text", "كبّر النص")}{" "}
              <kbd dir="ltr">
                {keyboardShortcut(candidate.shortcuts.Larger) ??
                  t("Off", "متوقف")}
              </kbd>
            </p>
          )}
          {selection.includes("listen") && (
            <Voice
              content={() => readableText(sample.current)}
              source={() => sample.current}
            />
          )}
          <p className="adaptive-preview-status" role="status">
            {t(
              `Preview only · ${candidate.size}% text`,
              `معاينة فقط · حجم النص ${candidate.size}%`,
            )}
          </p>
          <div
            className={`adaptive-sample${selection.includes("spacing") ? " adaptive-spaced" : ""}`}
            data-spaced={selection.includes("spacing")}
          >
            {renderSample(candidate, (node) => {
              sample.current = node;
            })}
          </div>
          <p className="small">
            {t(
              "Applying updates the current draft. Save in accessibility options to keep it across reloads.",
              "يحدّث التطبيق المسودة الحالية. استخدم الحفظ من خيارات الوصول للاحتفاظ بها بعد إعادة التحميل.",
            )}
          </p>
          <div className="actions">
            <button
              className="button primary"
              onClick={() => {
                session.applyConfiguration(candidate);
                onClose();
              }}
            >
              {t("Apply to my experience", "طبّق على تجربتي")}
            </button>
            <button className="button" onClick={saveProfile}>
              {t("Save custom profile", "احفظ الملف المخصص")}
            </button>
          </div>
        </>
      )}
      <div className="actions adaptive-actions">
        {step > 0 && (
          <button className="button" onClick={() => setStep(step - 1)}>
            {t("Back", "رجوع")}
          </button>
        )}
        {step < 2 && (
          <button className="button primary" onClick={() => setStep(step + 1)}>
            {step === 0
              ? t("Review recommendation", "راجع التوصية")
              : t("Open live preview", "افتح المعاينة الحية")}
          </button>
        )}
        <button className="button" onClick={onClose}>
          {t("Skip personalization", "تخطَّ التخصيص")}
        </button>
      </div>
      {step === 0 && (
        <div className="actions adaptive-actions">
          {saved && (
            <button
              className="button"
              onClick={() => {
                session.applyConfiguration(saved);
                onClose();
              }}
            >
              {t("Load saved profile", "حمّل الملف المحفوظ")}
            </button>
          )}
          {saved && (
            <button className="button" onClick={deleteProfile}>
              {t("Remove saved profile", "احذف الملف المحفوظ")}
            </button>
          )}
          {session.canRestore && (
            <button
              className="button"
              onClick={() => {
                session.restoreConfiguration();
                onClose();
              }}
            >
              {t("Restore previous settings", "استعد الإعدادات السابقة")}
            </button>
          )}
          <button
            className="button"
            onClick={() => {
              session.applyConfiguration(defaults);
              onClose();
            }}
          >
            {t("Reset current settings", "أعد ضبط الإعدادات الحالية")}
          </button>
        </div>
      )}
      <p className="small" role="status">
        {feedback}
      </p>
    </Dialog>
  );
}
