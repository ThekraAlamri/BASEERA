import { useEffect, useRef } from "react";
import { useWords } from "./ui";

export const guidedSteps = [
  [
    "home",
    "Explore the challenge",
    "استكشف التحدي",
    "Try the current preview, then compare it with the original.",
    "جرّب المعاينة الحالية ثم قارنها بالأصل.",
  ],
  [
    "home",
    "Personalize the experience",
    "خصّص التجربة",
    "Choose preferences and preview the resulting configuration.",
    "اختر تفضيلاتك وعاين الإعدادات المقترحة.",
  ],
  [
    "workspace",
    "Increase text size",
    "كبّر النص",
    "Increase the text size and watch the article reflow.",
    "كبّر النص ولاحظ كيف يعاد ترتيب المقال.",
  ],
  [
    "workspace",
    "Listen to content",
    "استمع إلى المحتوى",
    "Start the voice reader. Playback requires an installed local voice.",
    "شغّل القارئ الصوتي. يتطلب النطق صوتًا محليًا مثبتًا.",
  ],
  [
    "workspace",
    "Try accessible colors",
    "جرّب ألوان الوصول",
    "Choose a palette and inspect its labels, shapes and contrast.",
    "اختر لوحة ألوان وراجع تسمياتها وأشكالها وتباينها.",
  ],
  [
    "workspace",
    "Navigate with the keyboard",
    "تنقّل بلوحة المفاتيح",
    "Use Tab to reach the controls and open the Shortcuts dialog.",
    "استخدم Tab للوصول إلى الأدوات وافتح حوار الاختصارات.",
  ],
  [
    "lab",
    "Compare two views",
    "قارن عرضين",
    "Adjust the customized article and compare it with the original.",
    "اضبط المقال المخصص وقارنه بالمقال الأصلي.",
  ],
  [
    "scanner",
    "Run an accessibility scan",
    "افحص إمكانية الوصول",
    "Run the built-in example to review detected issues.",
    "افحص المثال المدمج وراجع المشكلات المكتشفة.",
  ],
  [
    "extension",
    "Explore the browser extension",
    "استكشف إضافة المتصفح",
    "Review the permission and local installation instructions.",
    "راجع الصلاحيات وخطوات التثبيت المحلي.",
  ],
  [
    "developers",
    "Explore developer integration",
    "استكشف تكامل المطوّرين",
    "Open the SDK example and try applying and restoring preferences.",
    "افتح مثال حزمة التطوير وجرّب تطبيق التفضيلات واستعادتها.",
  ],
] as const;

export function GuidedDemo({
  step,
  onChange,
  onExit,
  onPersonalize,
}: {
  step: number;
  onChange: (step: number) => void;
  onExit: () => void;
  onPersonalize: () => void;
}) {
  const t = useWords();
  const heading = useRef<HTMLHeadingElement>(null);
  const [route, en, ar, hint, hintAr] = guidedSteps[step];
  useEffect(() => {
    heading.current?.focus();
  }, [step]);
  return (
    <section className="guided-demo info-card" aria-labelledby="guided-title">
      <div className="section-title">
        <div>
          <p className="eyebrow">
            {t(
              `Guided demo · ${step + 1} of ${guidedSteps.length}`,
              `عرض موجّه · ${step + 1} من ${guidedSteps.length}`,
            )}
          </p>
          <h2 id="guided-title" ref={heading} tabIndex={-1}>
            {t(en, ar)}
          </h2>
        </div>
        <button className="button" onClick={onExit}>
          {t("Exit guided demo", "اخرج من العرض الموجّه")}
        </button>
      </div>
      <p>{t(hint, hintAr)}</p>
      <div className="actions">
        {step > 0 && (
          <button className="button" onClick={() => onChange(step - 1)}>
            {t("Previous step", "الخطوة السابقة")}
          </button>
        )}
        {step === 1 ? (
          <button className="button" onClick={onPersonalize}>
            {t("Open personalization", "افتح التخصيص")}
          </button>
        ) : (
          <a
            className="button"
            href={`#${route}`}
            onClick={(event) => {
              if (location.hash !== event.currentTarget.hash) return;
              event.preventDefault();
              document.getElementById("guided-target")?.focus();
            }}
          >
            {t("Go to this tool", "انتقل إلى الأداة")}
          </a>
        )}
        <button
          className="button primary"
          onClick={() =>
            step + 1 === guidedSteps.length ? onExit() : onChange(step + 1)
          }
        >
          {step + 1 === guidedSteps.length
            ? t("Finish demo", "أنه العرض")
            : t("Next step", "الخطوة التالية")}
        </button>
      </div>
    </section>
  );
}
