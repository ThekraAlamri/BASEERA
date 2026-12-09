import { useRef, useState, type CSSProperties } from "react";
import { Focus, Palette, SlidersHorizontal, Type } from "lucide-react";
import {
  defaults,
  tokens,
  type Preferences,
} from "../../packages/accessibility-core";
import { usePreferences } from "./accessibility";
import { Voice, useWords } from "./ui";
import { readableText } from "./reading";

export function Showcase() {
  const t = useWords();
  const { settings, change } = usePreferences();
  const [compare, setCompare] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const preview = useRef<HTMLElement | null>(null);
  const mode =
    settings.view === "focus"
      ? "focus"
      : settings.view === "reading"
        ? "reading"
        : settings.palette === "darkContrast" && !settings.customColors
          ? "contrast"
          : "text";
  const entries = [
    [
      "text",
      Type,
      t("Larger text", "نص أكبر"),
      {
        size: Math.max(settings.size, 120),
        view: "standard",
        palette: "default",
        customColors: undefined,
      },
    ],
    [
      "contrast",
      Palette,
      t("Contrast", "التباين"),
      { view: "standard", palette: "darkContrast", customColors: undefined },
    ],
    ["focus", Focus, t("Focus view", "وضع التركيز"), { view: "focus" }],
  ] as const;
  const sample = (p: Preferences, original = false) => (
    <article
      aria-label={
        original
          ? t("Original preview", "المعاينة الأصلية")
          : t("Customized preview", "المعاينة المخصصة")
      }
      className={`demo-content ${original ? "demo-original" : `demo-${mode}`}`}
      data-palette={p.palette}
      style={tokens(p) as CSSProperties}
      ref={original ? undefined : preview}
    >
      <img
        src={`${import.meta.env.BASE_URL}assets/muttrah.svg`}
        width="680"
        height="688"
        fetchPriority={original ? "auto" : "high"}
        alt={t(
          "Illustration of a dhow and mountains along the Muttrah waterfront in Oman",
          "رسم لمركب شراعي وجبال على واجهة مطرح البحرية في عُمان",
        )}
      />
      <div>
        {compare && (
          <p className="demo-comparison-label">
            {original ? t("Original", "الأصلية") : t("Customized", "المخصصة")}
          </p>
        )}
        <span className="badge">{t("Travel journal", "دليل السفر")}</span>
        <h2>{t("A morning in Muttrah", "صباح في مطرح")}</h2>
        <p>
          {t(
            "A walk along Oman’s waterfront, from the harbor to the market.",
            "جولة على الواجهة البحرية العُمانية، من الميناء إلى السوق.",
          )}
        </p>
      </div>
    </article>
  );
  return (
    <section className="demo-window" aria-labelledby="demo-title">
      <div className="window-bar">
        <span id="demo-title">
          <SlidersHorizontal size={15} />
          {t("Live accessibility preview", "معاينة وصول مباشرة")}
        </span>
        <span className="live">
          <i />
          {t("LIVE", "مباشر")}
        </span>
      </div>
      <div className="demo-inner">
        <div className={`demo-panels${compare ? " demo-compare" : ""}`}>
          {compare && sample(defaults, true)}
          {sample(settings)}
        </div>
        <div
          className="demo-controls"
          role="group"
          aria-label={t("Preview modes", "أوضاع المعاينة")}
        >
          {entries.map(([value, Icon, label, patch]) => (
            <button
              key={value}
              aria-pressed={
                mode === value && (value !== "text" || settings.size > 100)
              }
              onClick={() => change(patch)}
            >
              <Icon size={17} aria-hidden="true" />
              {label}
            </button>
          ))}
        </div>
        <details
          className="demo-more"
          onToggle={(event) => setExpanded(event.currentTarget.open)}
        >
          <summary>
            {t("More preview tools", "المزيد من أدوات المعاينة")}
          </summary>
          <div className="demo-tools">
            <div
              className="demo-adjust"
              role="group"
              aria-label={t("Preview text size", "حجم نص المعاينة")}
            >
              <button
                className="button compact"
                type="button"
                aria-label={t("Decrease preview text", "تصغير نص المعاينة")}
                disabled={settings.size <= 100}
                onClick={() => change({ size: settings.size - 10 })}
              >
                −
              </button>
              <output aria-live="polite">{settings.size}%</output>
              <button
                className="button compact"
                type="button"
                aria-label={t("Increase preview text", "تكبير نص المعاينة")}
                disabled={settings.size >= 200}
                onClick={() => change({ size: settings.size + 10 })}
              >
                +
              </button>
            </div>
            <button
              className="button compact"
              type="button"
              aria-pressed={settings.view === "reading"}
              onClick={() =>
                change({
                  view: settings.view === "reading" ? "standard" : "reading",
                })
              }
            >
              {t("Reading layout", "نمط القراءة")}
            </button>
            <button
              className="button compact"
              type="button"
              aria-pressed={compare}
              onClick={() => setCompare(!compare)}
            >
              {t("Compare original", "قارن بالأصل")}
            </button>
            <button
              className="button compact"
              type="button"
              onClick={() => {
                change({
                  ...defaults,
                  shortcuts: settings.shortcuts,
                  customColors: undefined,
                  readingGuide: undefined,
                });
                setCompare(false);
              }}
            >
              {t("Reset preview", "أعد ضبط المعاينة")}
            </button>
            {expanded && (
              <Voice
                content={() => readableText(preview.current)}
                source={() => preview.current}
              />
            )}
          </div>
        </details>
      </div>
    </section>
  );
}
